import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
} from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createWorker, PSM } from "tesseract.js";
import { preprocessCanvas, type NormalizedRegion } from "./timetableImage";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface OcrProgress {
  progress: number;
  status: string;
}

export interface OcrTiming {
  stage: "image_preparation" | "browser_fetch" | "response_json" | "browser_request";
  durationMs: number;
  status?: number;
  inputBytes?: number;
  outputBytes?: number;
  cropped?: boolean;
}

export interface OcrWord {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  page: number;
}

export interface TimetableOcrResult {
  rawText: string;
  words: OcrWord[];
  width: number;
  height: number;
}

export type GeminiEntryKind = "class" | "break" | "extra_class" | "unknown";

export interface GeminiWeekday {
  id: string;
  label: string;
  position: number;
}

export interface GeminiPeriod {
  id: string;
  label: string;
  position: number;
  start_time: string | null;
  end_time: string | null;
}

export interface GeminiTimetableEntry {
  id: string;
  kind: GeminiEntryKind;
  subject: string;
  weekday_ids: string[];
  period_ids: string[];
}

export interface GeminiTimetableResult {
  weekdays: GeminiWeekday[];
  periods: GeminiPeriod[];
  entries: GeminiTimetableEntry[];
}

export const MAX_GEMINI_UPLOAD_BYTES = 10 * 1024 * 1024;
export const GEMINI_SCAN_TIMEOUT_MS = 260_000;

export type TimetableScanErrorCode =
  | "invalid_file"
  | "invalid_response"
  | "network"
  | "timeout"
  | "cancelled"
  | "service";

export class TimetableScanError extends Error {
  readonly code: TimetableScanErrorCode;
  readonly status: number | null;

  constructor(
    message: string,
    code: TimetableScanErrorCode,
    status: number | null = null,
  ) {
    super(message);
    this.name = "TimetableScanError";
    this.code = code;
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isGeminiTimetableResult(value: unknown): value is GeminiTimetableResult {
  if (!isRecord(value)) return false;
  const { weekdays, periods, entries } = value;
  if (
    !Array.isArray(weekdays) ||
    !weekdays.length ||
    !Array.isArray(periods) ||
    !periods.length ||
    !Array.isArray(entries)
  ) {
    return false;
  }

  const weekdayIds = new Set<string>();
  const weekdayPositions = new Set<number>();
  for (const weekday of weekdays) {
    if (
      !isRecord(weekday) ||
      !isNonEmptyString(weekday.id) ||
      !isNonEmptyString(weekday.label) ||
      typeof weekday.position !== "number" ||
      !Number.isInteger(weekday.position) ||
      weekday.position < 0 ||
      weekdayIds.has(weekday.id) ||
      weekdayPositions.has(weekday.position)
    ) {
      return false;
    }
    weekdayIds.add(weekday.id);
    weekdayPositions.add(weekday.position);
  }

  const periodIds = new Set<string>();
  const periodPositions = new Set<number>();
  for (const period of periods) {
    if (
      !isRecord(period) ||
      !isNonEmptyString(period.id) ||
      !isNonEmptyString(period.label) ||
      typeof period.position !== "number" ||
      !Number.isInteger(period.position) ||
      period.position < 0 ||
      !(typeof period.start_time === "string" || period.start_time === null) ||
      !(typeof period.end_time === "string" || period.end_time === null) ||
      periodIds.has(period.id) ||
      periodPositions.has(period.position)
    ) {
      return false;
    }
    periodIds.add(period.id);
    periodPositions.add(period.position);
  }

  const entryKinds: ReadonlySet<string> = new Set([
    "class",
    "break",
    "extra_class",
    "unknown",
  ]);
  const entryIds = new Set<string>();
  for (const entry of entries) {
    if (
      !isRecord(entry) ||
      !isNonEmptyString(entry.id) ||
      typeof entry.kind !== "string" ||
      !entryKinds.has(entry.kind) ||
      !isNonEmptyString(entry.subject) ||
      entryIds.has(entry.id) ||
      !Array.isArray(entry.weekday_ids) ||
      !entry.weekday_ids.length ||
      !entry.weekday_ids.every((id) => typeof id === "string" && weekdayIds.has(id)) ||
      new Set(entry.weekday_ids).size !== entry.weekday_ids.length ||
      !Array.isArray(entry.period_ids) ||
      !entry.period_ids.length ||
      !entry.period_ids.every((id) => typeof id === "string" && periodIds.has(id)) ||
      new Set(entry.period_ids).size !== entry.period_ids.length
    ) {
      return false;
    }
    entryIds.add(entry.id);
  }
  return true;
}

const isPdfFile = (file: File) =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

const isImageFile = (file: File) =>
  file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name);

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Unknown OCR error.";
}

async function loadImage(file: File) {
  const url = URL.createObjectURL(file);
  const image = new window.Image();
  image.src = url;

  try {
    await image.decode();
    return image;
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("The image could not be opened. Try another PNG or JPEG file.");
  }
}

async function renderPdfPage(document: PDFDocumentProxy, pageNumber: number) {
  const page = await document.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({
    scale: Math.min(2, 2200 / baseViewport.width),
  });
  const canvas = window.document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("This browser could not create a canvas for PDF rendering.");
  }

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, canvasContext: context, viewport }).promise;
  page.cleanup();

  return canvas;
}

async function renderImageFile(file: File) {
  const image = await loadImage(file);
  const url = image.src;

  try {
    const canvas = window.document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("This browser could not read the selected image.");
    }

    context.drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function isFullRegion(region?: NormalizedRegion) {
  return !region || (
    region.x === 0 &&
    region.y === 0 &&
    region.width === 1 &&
    region.height === 1
  );
}

async function cropImageForGemini(file: File, region?: NormalizedRegion): Promise<Blob> {
  if (isFullRegion(region)) return file;

  const source = await renderImageFile(file);
  const x = Math.max(0, Math.min(1, region?.x ?? 0));
  const y = Math.max(0, Math.min(1, region?.y ?? 0));
  const width = Math.min(1 - x, Math.max(0.05, region?.width ?? 1));
  const height = Math.min(1 - y, Math.max(0.05, region?.height ?? 1));
  const crop = window.document.createElement("canvas");
  crop.width = Math.max(1, Math.floor(source.width * width));
  crop.height = Math.max(1, Math.floor(source.height * height));
  const context = crop.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the selected timetable area.");

  context.drawImage(
    source,
    Math.floor(source.width * x),
    Math.floor(source.height * y),
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height,
  );
  source.width = 0;
  source.height = 0;

  try {
    return await new Promise<Blob>((resolve, reject) => {
      crop.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("This browser could not prepare the selected timetable area."));
      }, "image/png");
    });
  } finally {
    crop.width = 0;
    crop.height = 0;
  }
}

function geminiErrorDetail(payload: unknown) {
  if (
    payload &&
    typeof payload === "object" &&
    "detail" in payload &&
    typeof payload.detail === "string"
  ) {
    return payload.detail;
  }
  return "The timetable service could not extract this image.";
}

function getTimetableScanEndpoint() {
  const configuredBaseUrl = import.meta.env.VITE_OCR_API_BASE_URL?.trim();
  if (import.meta.env.DEV || !configuredBaseUrl) return "/api/timetable/scan";

  try {
    return new URL("/api/timetable/scan", configuredBaseUrl).toString();
  } catch {
    throw new TimetableScanError(
      "The configured timetable service URL is invalid.",
      "service",
    );
  }
}

function statusErrorMessage(status: number, payload: unknown) {
  const detail = geminiErrorDetail(payload);
  if (status === 400) return detail;
  if (status === 429) return "The timetable service is rate limited. Wait a moment, then retry.";
  if (status === 502) {
    return "The timetable service could not extract this image. Retry the scan or select a clearer grid area.";
  }
  if (status === 503) {
    return "The timetable service is not currently configured or available. Try again later.";
  }
  if (status === 504) {
    return "The timetable service timed out. You can retry the scan.";
  }
  return detail;
}

/** Send an image to the local Gemini service. PDFs stay on the browser OCR path. */
export async function scanTimetableWithGemini(
  file: File,
  onProgress: (progress: OcrProgress) => void = () => undefined,
  region?: NormalizedRegion,
  signal?: AbortSignal,
  onTiming?: (timing: OcrTiming) => void,
): Promise<GeminiTimetableResult> {
  if (
    !isImageFile(file) ||
    !(/\.(png|jpe?g)$/i.test(file.name) || file.type === "image/png" || file.type === "image/jpeg")
  ) {
    throw new TimetableScanError(
      "Gemini scanning accepts PNG, JPG, and JPEG timetable images. PDFs use browser OCR.",
      "invalid_file",
    );
  }
  if (file.size > MAX_GEMINI_UPLOAD_BYTES) {
    throw new TimetableScanError(
      "This image exceeds the 10 MB limit. Choose a smaller PNG or JPEG image.",
      "invalid_file",
    );
  }
  if (signal?.aborted) {
    throw new TimetableScanError("The scan was cancelled.", "cancelled");
  }

  onProgress({ progress: 5, status: "Preparing selected timetable area" });
  const preparationStarted = performance.now();
  const image = await cropImageForGemini(file, region);
  onTiming?.({
    stage: "image_preparation",
    durationMs: performance.now() - preparationStarted,
    inputBytes: file.size,
    outputBytes: image.size,
    cropped: !isFullRegion(region),
  });
  if (signal?.aborted) {
    throw new TimetableScanError("The scan was cancelled.", "cancelled");
  }
  const form = new FormData();
  form.append("file", image, image instanceof File ? image.name : "timetable-grid.png");
  onProgress({ progress: 30, status: "Gemini is extracting the timetable; temporary outages may be retried automatically" });

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener("abort", abortFromCaller, { once: true });
  if (signal?.aborted) controller.abort();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, GEMINI_SCAN_TIMEOUT_MS);
  let requestStarted: number | null = null;
  try {
    requestStarted = performance.now();
    const response = await fetch(getTimetableScanEndpoint(), {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    onTiming?.({
      stage: "browser_fetch",
      durationMs: performance.now() - requestStarted,
      status: response.status,
    });
    let payload: unknown;
    const responseJsonStarted = performance.now();
    try {
      payload = await response.json();
    } catch {
      if (timedOut || signal?.aborted) throw new Error("Scan request was aborted.");
      if (response.ok) {
        throw new TimetableScanError(
          "The timetable service returned malformed JSON. Retry the scan.",
          "invalid_response",
          response.status,
        );
      }
      payload = null;
    } finally {
      onTiming?.({
        stage: "response_json",
        durationMs: performance.now() - responseJsonStarted,
      });
    }
    if (timedOut || signal?.aborted) throw new Error("Scan request was aborted.");
    if (!response.ok) {
      throw new TimetableScanError(
        statusErrorMessage(response.status, payload),
        response.status === 400 ? "invalid_file" : "service",
        response.status,
      );
    }
    if (!isGeminiTimetableResult(payload)) {
      throw new TimetableScanError(
        "The timetable service returned malformed extraction data. Retry the scan.",
        "invalid_response",
        response.status,
      );
    }
    onProgress({ progress: 100, status: "Structured timetable extraction complete" });
    return payload;
  } catch (error) {
    if (error instanceof TimetableScanError) throw error;
    if (timedOut) {
      throw new TimetableScanError(
        "Timetable extraction timed out after allowing time for the backend's automatic retry. You can retry the scan.",
        "timeout",
      );
    }
    if (signal?.aborted) {
      throw new TimetableScanError("The scan was cancelled.", "cancelled");
    }
    throw new TimetableScanError(
      "Could not reach the timetable service. Check the backend connection and retry.",
      "network",
    );
  } finally {
    if (requestStarted !== null) {
      onTiming?.({
        stage: "browser_request",
        durationMs: performance.now() - requestStarted,
      });
    }
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}

export async function scanTimetable(
  file: File,
  onProgress: (progress: OcrProgress) => void = () => undefined,
  region?: NormalizedRegion,
): Promise<TimetableOcrResult> {
  if (!file) {
    throw new Error("Choose a timetable file before scanning.");
  }

  const isPdf = isPdfFile(file);
  if (!isPdf && !isImageFile(file)) {
    throw new Error("Choose a PNG, JPG, JPEG, or PDF file to scan.");
  }

  let pdfDocument: PDFDocumentProxy | null = null;
  let pdfLoadingTask: PDFDocumentLoadingTask | null = null;
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  let currentPage = 1;
  let pageCount = 1;

  try {
    onProgress({ progress: 0, status: isPdf ? "Opening PDF" : "Preparing image" });

    if (isPdf) {
      const data = new Uint8Array(await file.arrayBuffer());
      pdfLoadingTask = getDocument({ data });
      pdfDocument = await pdfLoadingTask.promise;
      pageCount = pdfDocument.numPages;

      if (pageCount < 1) {
        throw new Error("The PDF does not contain any pages.");
      }
    }

    worker = await createWorker("eng", 1, {
      logger: ({ status, progress }) => {
        const fraction = Math.max(0, Math.min(1, progress ?? 0));
        const overallProgress = isPdf
          ? 8 + (((currentPage - 1 + fraction) / pageCount) * 90)
          : fraction * 98;

        onProgress({
          progress: Math.round(overallProgress),
          status: isPdf ? `Page ${currentPage} of ${pageCount}: ${status}` : status,
        });
      },
    });
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });

    const extractedPages: string[] = [];
    const words: OcrWord[] = [];
    let resultWidth = 0;
    let resultHeight = 0;

    const pageIterator = pdfDocument
      ? Array.from({ length: pageCount }, (_, index) => index + 1)
      : [1];

    for (currentPage of pageIterator) {
      let sourceCanvas: HTMLCanvasElement;
      if (pdfDocument) {
        onProgress({
          progress: Math.round(5 + ((currentPage - 1) / pageCount) * 5),
          status: `Rendering PDF page ${currentPage} of ${pageCount}`,
        });
        sourceCanvas = await renderPdfPage(pdfDocument, currentPage);
      } else {
        sourceCanvas = await renderImageFile(file);
      }

      const processedCanvas = preprocessCanvas(sourceCanvas, region);
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;

      try {
        const result = await worker.recognize(processedCanvas, {}, { blocks: true });
        const pageText = result.data.text.trim();
        if (pageText) {
          extractedPages.push(pdfDocument ? `Page ${currentPage}\n${pageText}` : pageText);
        }

        resultWidth = processedCanvas.width;
        resultHeight = processedCanvas.height;
        const recognizedWords = (result.data.blocks ?? []).flatMap((block) =>
          block.paragraphs.flatMap((paragraph) =>
            paragraph.lines.flatMap((line) => line.words),
          ),
        );
        for (const word of recognizedWords) {
          if (word.text.trim()) {
            words.push({
              text: word.text.trim(),
              confidence: word.confidence,
              bbox: word.bbox,
              page: currentPage,
            });
          }
        }
      } finally {
        processedCanvas.width = 0;
        processedCanvas.height = 0;
      }
    }

    const rawText = extractedPages.filter(Boolean).join("\n\n").trim();
    if (!rawText) {
      throw new Error(
        "No readable text was found. Try a sharper, well-lit image with the full timetable visible.",
      );
    }

    onProgress({ progress: 100, status: "Text extraction complete" });
    return { rawText, words, width: resultWidth, height: resultHeight };
  } catch (error) {
    const message = errorText(error);
    if (message.startsWith("No readable text was found.")) {
      throw error;
    }
    throw new Error(`OCR processing failed: ${message}`);
  } finally {
    if (worker) await worker.terminate().catch(() => undefined);
    if (pdfLoadingTask) await pdfLoadingTask.destroy().catch(() => undefined);
  }
}
