
import api from "./api";

import {
  weekdays,
  type ReviewableTimetableRow,
} from "./timetableParser";

export interface TimetableEntry {
  day_of_week: number;
  subject: string;
  start_time: string;
  end_time: string;
  slot_type: string;
}

interface TimetableUploadRequest {
  student_id: number;
  entries: TimetableEntry[];
}

// Convert reviewed time into backend HH:mm:ss format.
function normalizeTime(value: string): string {
  const match = value.trim().match(
    /^(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i
  );

  if (!match) {
    throw new Error(`Invalid time: ${value}`);
  }

  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const suffix = match[3]?.toUpperCase();

  if (minute > 59) {
    throw new Error(`Invalid minutes: ${value}`);
  }

  if (suffix) {
    if (hour < 1 || hour > 12) {
      throw new Error(`Invalid time: ${value}`);
    }

    hour = hour % 12;

    if (suffix === "PM") {
      hour += 12;
    }
  }

  if (hour < 0 || hour > 23) {
    throw new Error(`Invalid hour: ${value}`);
  }

  return (
    `${String(hour).padStart(2, "0")}:` +
    `${String(minute).padStart(2, "0")}:00`
  );
}

function parseTimeRange(value: string) {
  const parts = value.trim().split(
    /\s*(?:-|–|—|\bto\b)\s*/i
  );

  if (parts.length !== 2) {
    throw new Error(
      `Correct "${value}" using 24-hour time, e.g. 13:00 - 14:00`
    );
  }

  const start = normalizeTime(parts[0]);
  const end = normalizeTime(parts[1]);

  if (start >= end) {
    throw new Error(
      `Invalid time range "${value}". Use explicit 24-hour times.`
    );
  }

  return {
    start_time: start,
    end_time: end,
  };
}

// Identify explicit breaks and practical sessions.
function classifySlot(subject: string): string {
  const text = subject.trim().toLowerCase();

  if (/\blunch\b/.test(text)) {
    return "lunch";
  }

  if (/\b(break|recess)\b/.test(text)) {
    return "break";
  }

  if (/^(free|free period|off)$/.test(text)) {
    return "free";
  }

  if (/\b(lab|practical)\b/.test(text)) {
    return "lab";
  }

  return "class";
}

export function buildTimetableEntries(
  rows: ReviewableTimetableRow[]
): TimetableEntry[] {
  const entries: TimetableEntry[] = [];

  for (const row of rows) {
    const hasSubjects = weekdays.some(
      (day) => row[day]?.trim()
    );

    if (!hasSubjects) {
      continue;
    }

    const times = parseTimeRange(row.time);

    weekdays.forEach((day, dayIndex) => {
      const subject = row[day]?.trim();

      if (!subject) {
        return;
      }

      if (subject.length > 100) {
        throw new Error(
       `${day}, ${row.time}: Subject exceeds 100 characters. Please correct this OCR cell before saving.`
      );
    }

      entries.push({
        day_of_week: dayIndex,
        subject,
        ...times,
        slot_type: classifySlot(subject),
      });
    });
  }

  if (entries.length === 0) {
    throw new Error(
      "Add at least one timetable entry before saving."
    );
  }

  return entries;
}

export async function saveTimetable(
  studentId: number,
  rows: ReviewableTimetableRow[]
) {
  const payload: TimetableUploadRequest = {
    student_id: studentId,
    entries: buildTimetableEntries(rows),
  };

  return api.post<unknown>(
    "/api/sync-scan/timetable",
    payload
  );
}

export async function getTimetable(
  studentId: number
) {
  return api.get<unknown>(
    `/api/sync-scan/timetable/${studentId}`
  );
}


export interface ExtractionResponse {
  module: string;
  engine: string;
  model: string;
  format: string;
  schedule_mode?: string;
  validation_status: string;
  extraction_attempts: number;
  total_entries: number;
  entries: TimetableEntry[];
}

export interface TimetableSaveResponse {
  module: string;
  student_id: number;
  message: string;
  total_entries: number;
}

export async function extractTimetable(
  file: File
): Promise<ExtractionResponse> {
  return api.upload<ExtractionResponse>(
    "/api/sync-scan/extract",
    file
  );
}

export async function saveNormalizedTimetable(
  studentId: number,
  entries: TimetableEntry[]
): Promise<TimetableSaveResponse> {
  return api.post<TimetableSaveResponse>(
    "/api/sync-scan/timetable",
    {
      student_id: studentId,
      entries,
    }
  );
}
