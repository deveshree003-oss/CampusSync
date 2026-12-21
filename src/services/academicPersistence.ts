import { validateEntries } from "../context/academicReducer";
import { supportedWeekdays } from "./timetableParser";
import type {
  Timetable,
  TimetableEntry,
  TimetableReviewGrid,
  Weekday,
} from "../types/academic";

export const ACADEMIC_TIMETABLE_STORAGE_KEY = "campussync.confirmed-timetable.v1";

type TimetableStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface TimetableLoadResult {
  timetable: Timetable | null;
  error: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isWeekday(value: unknown): value is Weekday {
  return supportedWeekdays.some((day) => day === value);
}

function isTimetableEntry(value: unknown): value is TimetableEntry {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isWeekday(value.day) &&
    typeof value.startTime === "string" &&
    typeof value.endTime === "string" &&
    typeof value.subject === "string"
  );
}

function isOptionalDayRecord(
  value: unknown,
  isValue: (item: unknown) => boolean,
): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return Object.entries(value).every(
    ([day, item]) => isWeekday(day) && isValue(item),
  );
}

function isReviewRow(value: unknown): boolean {
  if (
    !isRecord(value) ||
    typeof value.time !== "string" ||
    !supportedWeekdays.every((day) => typeof value[day] === "string")
  ) {
    return false;
  }

  const validSource = (item: unknown) =>
    item === "ocr" || item === "manual" || item === "demo";
  const validKind = (item: unknown) =>
    item === "class" ||
    item === "break" ||
    item === "extra_class" ||
    item === "unknown" ||
    item === "manual" ||
    item === "demo";
  return (
    isOptionalDayRecord(value.confidence, (item) => typeof item === "number") &&
    isOptionalDayRecord(value.needsReview, (item) => typeof item === "boolean") &&
    isOptionalDayRecord(value.source, validSource) &&
    isOptionalDayRecord(value.kind, validKind) &&
    isOptionalDayRecord(value.mergedGroup, (item) => typeof item === "string")
  );
}

function isReviewGrid(value: unknown): value is TimetableReviewGrid {
  return (
    isRecord(value) &&
    Array.isArray(value.days) &&
    value.days.length > 0 &&
    value.days.every(isWeekday) &&
    new Set(value.days).size === value.days.length &&
    Array.isArray(value.rows) &&
    value.rows.length > 0 &&
    value.rows.every(isReviewRow)
  );
}

function isStoredTimetable(value: unknown): value is Timetable {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.version !== "number" ||
    !Number.isInteger(value.version) ||
    value.version < 1 ||
    (value.source !== "ocr" && value.source !== "manual") ||
    typeof value.confirmedAt !== "string" ||
    Number.isNaN(Date.parse(value.confirmedAt)) ||
    !Array.isArray(value.entries) ||
    !value.entries.every(isTimetableEntry) ||
    validateEntries(value.entries) !== null ||
    (value.reviewGrid !== undefined && !isReviewGrid(value.reviewGrid))
  ) {
    return false;
  }
  return true;
}

export function loadConfirmedTimetable(storage: TimetableStorage): TimetableLoadResult {
  try {
    const serialized = storage.getItem(ACADEMIC_TIMETABLE_STORAGE_KEY);
    if (!serialized) return { timetable: null, error: null };
    const value: unknown = JSON.parse(serialized);
    if (!isStoredTimetable(value)) {
      return {
        timetable: null,
        error: "A saved timetable is invalid and could not be restored.",
      };
    }
    return { timetable: value, error: null };
  } catch {
    return {
      timetable: null,
      error: "A saved timetable could not be read from this browser.",
    };
  }
}

export function persistConfirmedTimetable(
  storage: TimetableStorage,
  timetable: Timetable | null,
): void {
  if (!timetable) {
    storage.removeItem(ACADEMIC_TIMETABLE_STORAGE_KEY);
    return;
  }
  storage.setItem(ACADEMIC_TIMETABLE_STORAGE_KEY, JSON.stringify(timetable));
}
