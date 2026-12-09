import type { OcrWord } from "./timetableOcr";

export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type Weekday = (typeof weekdays)[number];

export type ParsedTimetableRow = {
  time: string;
} & Record<Weekday, string>;
export type TimetableCellSource = "ocr" | "manual" | "demo";
export type ReviewableTimetableRow = ParsedTimetableRow & {
  confidence?: Partial<Record<Weekday, number>>;
  needsReview?: Partial<Record<Weekday, boolean>>;
  source?: Partial<Record<Weekday, TimetableCellSource>>;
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
}

export interface StructuredTimetable {
  days: Weekday[];
  periods: ParsedPeriod[];
  entries: ParsedEntry[];
  rows: ReviewableTimetableRow[];
}

const dayPattern = /\b(mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thur?s?(?:day)?|fri(?:day)?|sat(?:urday)?)\b/gi;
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
    weekdays.some((day) => row[day].length > 0),
  );
}

function normalizeDay(value: string): Weekday | null {
  const normalized = value.toLowerCase().replace(/[^a-z]/g, "");
  if (normalized.length < 3) return null;
  return weekdays.find((day) => day.toLowerCase().startsWith(normalized.slice(0, 3))) ?? null;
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
    time:
      period.startTime && period.endTime
        ? `${period.startTime} - ${period.endTime}`
        : `Period ${period.id}`,
    Monday: "",
    Tuesday: "",
    Wednesday: "",
    Thursday: "",
    Friday: "",
    Saturday: "",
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

  return { days: [...weekdays], periods, entries, rows };
}