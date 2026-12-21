const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(
    message: string,
    status: number,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

interface ValidationError {
  loc?: (string | number)[];
  msg?: string;
  type?: string;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const path = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...options,
        headers,
      }
    );
  } catch {
    throw new ApiError(
      "Cannot connect to CampusSync backend. Check the backend terminal for errors.",
      0
    );
  }

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;

    let message: string;

    if (typeof detail === "string") {
      message = detail;
    } else if (Array.isArray(detail)) {
      message = detail
        .map((entry: ValidationError) => {
          const field =
            entry.loc?.join(".") ?? "Input";

          return `${field}: ${
            entry.msg ?? "Invalid value"
          }`;
        })
        .join("; ");

      if (!message) {
        message = `Validation failed (${response.status})`;
      }
    } else if (response.status === 500) {
      message =
        "Internal server error. Check the backend terminal.";
    } else {
      message = `Request failed (${response.status})`;
    }

    throw new ApiError(
      message,
      response.status,
      detail ?? data
    );
  }

  return data as T;
}

export const api = {
  get<T>(endpoint: string): Promise<T> {
    return request<T>(endpoint);
  },

  post<T>(
    endpoint: string,
    body: unknown
  ): Promise<T> {
    return request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  put<T>(
    endpoint: string,
    body: unknown
  ): Promise<T> {
    return request<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  delete<T>(endpoint: string): Promise<T> {
    return request<T>(endpoint, {
      method: "DELETE",
    });
  },

  upload<T>(
    endpoint: string,
    file: File
  ): Promise<T> {
    const formData = new FormData();

    formData.append("file", file);

    return request<T>(endpoint, {
      method: "POST",
      body: formData,
    });
  },
};

export default api;