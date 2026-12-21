import type { GeminiTimetableResult, OcrWord } from "./timetableOcr";

export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Imported schedules may use any unique subset of the existing campus week. */
export const supportedWeekdays = weekdays;

export type Weekday = (typeof supportedWeekdays)[number];

export type ParsedTimetableRow = {
  time: string;
} & Record<Weekday, string>;
export type TimetableCellSource = "ocr" | "manual" | "demo";
export type TimetableCellKind = "class" | "break" | "extra_class" | "unknown" | "manual" | "demo";
export type ReviewableTimetableRow = ParsedTimetableRow & {
  confidence?: Partial<Record<Weekday, number>>;
  needsReview?: Partial<Record<Weekday, boolean>>;
  source?: Partial<Record<Weekday, TimetableCellSource>>;
  kind?: Partial<Record<Weekday, TimetableCellKind>>;
  /** A shared ID marks cells that came from one Gemini merged region. */
  mergedGroup?: Partial<Record<Weekday, string>>;
};

export interface ParsedPeriod {
  id: number;
  startTime: string;
  endTime: string;
  confidence: number;
  needsReview: boolean;
}

export interface ParsedEntry {
  day: Weekday;
  period: number;
  subject: string;
  abbreviation: string;
  confidence: number;
  needsReview: boolean;
  kind?: TimetableCellKind;
  mergedGroup?: string;
}

export interface MergedTimetableEntry {
  id: string;
  days: Weekday[];
  periodIds: string[];
  subject: string;
  kind: "class" | "break" | "extra_class" | "unknown";
}

export interface StructuredTimetable {
  days: Weekday[];
  periods: ParsedPeriod[];
  entries: ParsedEntry[];
  rows: ReviewableTimetableRow[];
  mergedEntries: MergedTimetableEntry[];
  unmappedWeekdayLabels?: string[];
  engine?: "gemini" | "tesseract";
}

const dayPattern = /\b(mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thur?s?(?:day)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi;
const timePattern = /\b\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\s*(?:-|–|—|to)\s*\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\b/i;

const dayFromToken = (token: string): Weekday | null => {
  switch (token.slice(0, 3).toLowerCase()) {
    case "mon":
      return "Monday";
    case "tue":
      return "Tuesday";
    case "wed":
      return "Wednesday";
    case "thu":
      return "Thursday";
    case "fri":
      return "Friday";
    case "sat":
      return "Saturday";
    default:
      return null;
  }
};

function daysInLine(line: string) {
  return [...line.matchAll(dayPattern)]
    .map((match) => ({
      day: dayFromToken(match[0]),
      index: match.index ?? 0,
    }))
    .filter((match): match is { day: Weekday; index: number } => match.day !== null)
    .sort((left, right) => left.index - right.index);
}

function emptyRow(time: string): ParsedTimetableRow {
  return {
    time,
    Monday: "",
    Tuesday: "",
    Wednesday: "",
    Thursday: "",
    Friday: "",
    Saturday: "",
  };
}

function cleanSubject(value: string) {
  return value
    .replace(dayPattern, " ")
    .replace(timePattern, " ")
    .replace(/[|,:;]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.\-–—]+|[\s.\-–—]+$/g, "")
    .trim();
}

function isUsefulSubject(value: string) {
  return value.length > 1 && !/^(?:time|subject|course|class|day)$/i.test(value);
}

export function parseTimetableText(text: string): ParsedTimetableRow[] {
  const rowsByTime = new Map<string, ParsedTimetableRow>();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  let columnDays: Weekday[] = [];

  for (const line of lines) {
    const foundDays = daysInLine(line);
    if (foundDays.length >= 3) {
      columnDays = foundDays.map(({ day }) => day);
      continue;
    }

    const timeMatch = line.match(timePattern);
    if (!timeMatch) continue;

    const time = timeMatch[0].replace(/\s+/g, " ").trim();
    const key = time.toLowerCase();
    const row = rowsByTime.get(key) ?? emptyRow(time);

    if (foundDays.length > 0) {
      const day = foundDays[0].day;
      const subject = cleanSubject(line);
      if (isUsefulSubject(subject)) row[day] = subject;
      rowsByTime.set(key, row);
      continue;
    }

    const rowText = line
      .replace(timeMatch[0], " ")
      .trim()
      .replace(/^\|+|\|+$/g, "");
    const cells = rowText
      .split(/\t+|\s{2,}|\s*\|\s*/)
      .map(cleanSubject);

    if (
      columnDays.length >= 3 &&
      cells.length === columnDays.length &&
      cells.every((cell) => isUsefulSubject(cell) || cell.length === 0)
    ) {
      columnDays.forEach((day, index) => {
        if (isUsefulSubject(cells[index])) row[day] = cells[index];
      });
      rowsByTime.set(key, row);
    }
  }

  return [...rowsByTime.values()].filter((row) =>
    supportedWeekdays.some((day) => row[day].length > 0),
  );
}

function normalizeDay(value: string): Weekday | null {
  const normalized = value.toLowerCase().replace(/[^a-z]/g, "");
  if (normalized.length < 3) return null;
  return supportedWeekdays.find((day) => day.toLowerCase().startsWith(normalized.slice(0, 3))) ?? null;
}

function parseTimeRange(value: string) {
  const match = value.match(
    /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i,
  );
  if (!match) return { startTime: "", endTime: "" };

  const formatTime = (hourValue: string, minuteValue: string, suffixValue: string) => {
    const hour = Number(hourValue);
    const minute = minuteValue || "00";
    const suffix = suffixValue.toUpperCase();
    return `${String(hour).padStart(2, "0")}:${minute}${suffix ? ` ${suffix}` : ""}`;
  };

  return {
    startTime: formatTime(match[1], match[2], match[3] ?? ""),
    endTime: formatTime(match[4], match[5], match[6] ?? match[3] ?? ""),
  };
}

function isAbbreviation(value: string) {
  return /^[A-Z0-9][A-Z0-9&/-]{1,11}$/.test(value);
}

export function parseTimetableGrid(
  words: OcrWord[],
  imageWidth: number,
  imageHeight: number,
  periodCount = 7,
): StructuredTimetable {
  const dayCount = weekdays.length;
  const rowCount = dayCount + 1;
  const columnCount = periodCount + 1;
  const cells = Array.from({ length: rowCount }, () =>
    Array.from({ length: columnCount }, () => [] as OcrWord[]),
  );
  const mergedCells = new Set<string>();

  for (const word of words.filter((item) => item.page === 1)) {
    const centerY = (word.bbox.y0 + word.bbox.y1) / 2;
    const row = Math.min(rowCount - 1, Math.floor((centerY / imageHeight) * rowCount));
    const firstColumn = Math.min(
      columnCount - 1,
      Math.floor((word.bbox.x0 / imageWidth) * columnCount),
    );
    const lastColumn = Math.min(
      columnCount - 1,
      Math.floor((Math.max(word.bbox.x0, word.bbox.x1 - 1) / imageWidth) * columnCount),
    );
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      cells[row][column].push(word);
      if (row > 0 && firstColumn > 0 && lastColumn > firstColumn) {
        mergedCells.add(`${row}:${column}`);
      }
    }
  }

  const getCellText = (row: number, column: number) =>
    cells[row][column]
      .sort((left, right) => left.bbox.x0 - right.bbox.x0)
      .map((word) => word.text)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  const getCellConfidence = (row: number, column: number) => {
    const cellWords = cells[row][column];
    if (cellWords.length === 0) return 0;
    return (
      cellWords.reduce((sum, word) => sum + word.confidence, 0) /
      cellWords.length /
      100
    );
  };

  const periods: ParsedPeriod[] = Array.from({ length: periodCount }, (_, index) => {
    const headerText = getCellText(0, index + 1);
    const parsedTime = parseTimeRange(headerText);
    const confidence = getCellConfidence(0, index + 1);
    return {
      id: index + 1,
      ...parsedTime,
      confidence,
      needsReview: !parsedTime.startTime || !parsedTime.endTime || confidence < 0.65,
    };
  });

  const entries: ParsedEntry[] = [];
  const rows: ReviewableTimetableRow[] = periods.map((period) => ({
    ...emptyRow(
      period.startTime && period.endTime
        ? `${period.startTime} - ${period.endTime}`
        : `Period ${period.id}`,
    ),
    confidence: {},
    needsReview: {},
    source: {},
  }));

  for (let rowIndex = 0; rowIndex < dayCount; rowIndex += 1) {
    const rowNumber = rowIndex + 1;
    const dayLabel = getCellText(rowNumber, 0);
    const detectedDay = normalizeDay(dayLabel);
    const day = detectedDay ?? weekdays[rowIndex];
    const dayConfidence = getCellConfidence(rowNumber, 0);

    for (let periodIndex = 0; periodIndex < periodCount; periodIndex += 1) {
      const cellColumn = periodIndex + 1;
      const subject = getCellText(rowNumber, cellColumn);
      const confidence = getCellConfidence(rowNumber, cellColumn);
      const needsReview =
        !detectedDay ||
        !subject ||
        confidence < 0.65 ||
        periods[periodIndex].needsReview ||
        mergedCells.has(`${rowNumber}:${cellColumn}`);
      const abbreviation = isAbbreviation(subject) ? subject : "";

      entries.push({
        day,
        period: periodIndex + 1,
        subject,
        abbreviation,
        confidence: Math.min(confidence, dayConfidence || confidence),
        needsReview,
      });

      rows[periodIndex][day] = subject;
      rows[periodIndex].confidence![day] = confidence;
      rows[periodIndex].needsReview![day] = needsReview;
      rows[periodIndex].source![day] = "ocr";
    }
  }

  return {
    days: [...weekdays],
    periods,
    entries,
    rows,
    mergedEntries: [],
    engine: "tesseract",
  };
}

/**
 * Convert Gemini's explicit grid relationships into the existing editable
 * period-by-weekday view. Unknown cells remain visible and reviewable; breaks
 * remain distinct from classes; merged regions keep a shared group ID.
 */
export function parseGeminiTimetable(
  extraction: GeminiTimetableResult,
): StructuredTimetable {
  const weekdayColumns = [...extraction.weekdays].sort((left, right) => left.position - right.position);
  const selectedDays: Weekday[] = [];
  const dayById = new Map<string, Weekday>();
  const unmappedWeekdayLabels: string[] = [];

  for (const column of weekdayColumns) {
    const day = normalizeDay(column.label);
    if (day && !selectedDays.includes(day)) {
      selectedDays.push(day);
      dayById.set(column.id, day);
    } else if (!day) {
      unmappedWeekdayLabels.push(column.label);
    }
  }

  const sourcePeriods = [...extraction.periods].sort((left, right) => left.position - right.position);
  const periodIndexById = new Map<string, number>();
  const periods: ParsedPeriod[] = sourcePeriods.map((period, index) => {
    periodIndexById.set(period.id, index);
    return {
      id: index + 1,
      startTime: period.start_time ?? "",
      endTime: period.end_time ?? "",
      confidence: 0,
      needsReview: !period.start_time || !period.end_time,
    };
  });
  const rows: ReviewableTimetableRow[] = periods.map((period, index) => ({
    ...emptyRow(
      period.startTime && period.endTime
        ? `${period.startTime} - ${period.endTime}`
        : sourcePeriods[index]?.label || `Period ${period.id}`,
    ),
    confidence: {},
    needsReview: {},
    source: {},
    kind: {},
    mergedGroup: {},
  }));

  const entries: ParsedEntry[] = [];
  const mergedEntries: MergedTimetableEntry[] = [];
  for (const entry of extraction.entries) {
    const days = entry.weekday_ids
      .map((weekdayId) => dayById.get(weekdayId))
      .filter((day): day is Weekday => Boolean(day));
    const periodIndexes = entry.period_ids
      .map((periodId) => periodIndexById.get(periodId))
      .filter((index): index is number => index !== undefined)
      .sort((left, right) => left - right);
    if (!days.length || !periodIndexes.length) continue;

    const isMerged = days.length > 1 || periodIndexes.length > 1;
    if (isMerged) {
      mergedEntries.push({
        id: entry.id,
        days,
        periodIds: [...entry.period_ids],
        subject: entry.subject,
        kind: entry.kind,
      });
    }

    for (const day of days) {
      for (const periodIndex of periodIndexes) {
        const row = rows[periodIndex];
        const hasMissingTime = periods[periodIndex].needsReview;
        const needsReview = entry.kind === "unknown" || hasMissingTime;
        row[day] = entry.subject;
        row.confidence![day] = 0;
        row.needsReview![day] = needsReview;
        row.source![day] = "ocr";
        row.kind![day] = entry.kind;
        if (isMerged) row.mergedGroup![day] = entry.id;
        entries.push({
          day,
          period: periodIndex + 1,
          subject: entry.subject,
          abbreviation: isAbbreviation(entry.subject) ? entry.subject : "",
          confidence: 0,
          needsReview,
          kind: entry.kind,
          mergedGroup: isMerged ? entry.id : undefined,
        });
      }
    }
  }

  return {
    days: selectedDays,
    periods,
    entries,
    rows,
    mergedEntries,
    unmappedWeekdayLabels,
    engine: "gemini",
  };
}
