import type { ReviewableTimetableRow } from "../services/timetableParser";
import { supportedWeekdays } from "../services/timetableParser";
import type {
  StudyTask,
  Timetable,
  TimetableEntry,
  TimetableReviewGrid,
  TimetableSource,
  Weekday,
} from "../types/academic";

export type AcademicState = { timetable: Timetable | null; tasks: StudyTask[] };
export type AcademicAction =
  | { type: "confirmTimetable"; id: string; source: TimetableSource; confirmedAt: string; entries: TimetableEntry[]; reviewGrid?: TimetableReviewGrid }
  | { type: "addTask"; task: StudyTask }
  | { type: "toggleTask"; taskId: string };

function minutes(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hour, minute] = value.split(":").map(Number);
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

/** Accept 24-hour HH:mm or explicit AM/PM; return canonical 24-hour time. */
function normalizeTime(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const suffix = match[3]?.toUpperCase();
  if (minute > 59 || (suffix ? hour < 1 || hour > 12 : hour > 23)) return null;
  if (suffix) hour = (hour % 12) + (suffix === "PM" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function validateEntries(entries: TimetableEntry[]): string | null {
  if (!entries.length) return "Add at least one class before confirming.";
  const ids = new Set<string>();
  for (const entry of entries) {
    const start = minutes(entry.startTime); const end = minutes(entry.endTime);
    if (!entry.id || ids.has(entry.id) || !supportedWeekdays.includes(entry.day) || !entry.subject.trim() || start === null || end === null || start >= end) return "Each class needs a valid weekday, subject, and same-day start and end time.";
    ids.add(entry.id);
  }
  for (const day of supportedWeekdays) {
    const ordered = entries.filter((entry) => entry.day === day).slice().sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (let index = 1; index < ordered.length; index += 1) {
      if (ordered[index].startTime < ordered[index - 1].endTime) return `Classes overlap on ${day}.`;
    }
  }
  return null;
}

export function timetableFromRows(rows: ReviewableTimetableRow[], days: Weekday[]): { entries: TimetableEntry[]; error: string | null } {
  if (!days.length || new Set(days).size !== days.length || days.some((day) => !supportedWeekdays.includes(day))) return { entries: [], error: "Choose each displayed weekday only once." };
  const entries: TimetableEntry[] = [];
  const merged = new Map<string, { day: Weekday; firstRow: number; lastRow: number; subject: string }>();

  const timeRange = (row: ReviewableTimetableRow, index: number): { error: string } | { startTime: string; endTime: string } => {
    const match = row.time.trim().match(/^(.+?)\s*(?:-|–|—|\bto\b)\s*(.+)$/i);
    const startTime = match ? normalizeTime(match[1]) : null;
    const endTime = match ? normalizeTime(match[2]) : null;
    if (!startTime || !endTime || startTime >= endTime) {
      return { error: `Time slot ${index + 1} needs a valid start and end (e.g. 09:00 - 10:00 or 9:00 AM - 10:00 AM).` };
    }
    return { startTime, endTime };
  };

  for (const [index, row] of rows.entries()) {
    for (const day of days) {
      const subject = row[day].trim();
      const kind = row.kind?.[day];
      if (kind === "unknown" || subject.toUpperCase() === "UNKNOWN") {
        return { entries: [], error: `Review the unreadable cell for ${day} in time slot ${index + 1}; UNKNOWN is not treated as free time.` };
      }
      if (!subject || kind === "break") continue;

      const group = row.mergedGroup?.[day];
      if (group) {
        const key = `${day}:${group}`;
        const current = merged.get(key);
        if (current && current.subject !== subject) {
          return { entries: [], error: `Merged class ${group} has inconsistent subject text. Review its cells before confirming.` };
        }
        merged.set(key, current
          ? { ...current, lastRow: index }
          : { day, firstRow: index, lastRow: index, subject });
        continue;
      }

      const timing = timeRange(row, index);
      if ("error" in timing) return { entries: [], error: timing.error };
      entries.push({ id: `${day.toLowerCase()}-${index}-${timing.startTime}`, day, startTime: timing.startTime, endTime: timing.endTime, subject });
    }
  }

  for (const [key, group] of merged) {
    const firstTiming = timeRange(rows[group.firstRow], group.firstRow);
    const lastTiming = timeRange(rows[group.lastRow], group.lastRow);
    if ("error" in firstTiming) return { entries: [], error: firstTiming.error };
    if ("error" in lastTiming) return { entries: [], error: lastTiming.error };
    entries.push({
      id: `${group.day.toLowerCase()}-merged-${group.firstRow}-${key}`,
      day: group.day,
      startTime: firstTiming.startTime,
      endTime: lastTiming.endTime,
      subject: group.subject,
    });
  }
  return { entries, error: validateEntries(entries) };
}

function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function academicReducer(state: AcademicState, action: AcademicAction): AcademicState {
  if (action.type === "confirmTimetable") {
    if (!action.id || !["manual", "ocr"].includes(action.source) || Number.isNaN(Date.parse(action.confirmedAt)) || validateEntries(action.entries)) return state;
    return {
      ...state,
      timetable: {
        id: action.id,
        version: (state.timetable?.version ?? 0) + 1,
        source: action.source,
        confirmedAt: action.confirmedAt,
        entries: action.entries.map((entry) => ({ ...entry })),
        ...(action.reviewGrid
          ? {
              reviewGrid: {
                days: [...action.reviewGrid.days],
                rows: action.reviewGrid.rows.map((row) => ({
                  ...row,
                  confidence: row.confidence ? { ...row.confidence } : undefined,
                  needsReview: row.needsReview ? { ...row.needsReview } : undefined,
                  source: row.source ? { ...row.source } : undefined,
                  kind: row.kind ? { ...row.kind } : undefined,
                  mergedGroup: row.mergedGroup ? { ...row.mergedGroup } : undefined,
                })),
              },
            }
          : {}),
      },
    };
  }
  if (action.type === "toggleTask") return { ...state, tasks: state.tasks.map((task) => task.id === action.taskId ? { ...task, status: task.status === "pending" ? "completed" : "pending" } : task) };
  const task = action.task;
  if (!task.id || !task.title.trim() || !task.subject.trim() || !validDate(task.dueDate) || !["High", "Medium", "Low"].includes(task.priority) || !["pending", "completed"].includes(task.status) || !["Assignment", "Test", "Submission"].includes(task.deadlineType) || !Number.isFinite(task.studyHours) || task.studyHours < 0 || state.tasks.some((item) => item.id === task.id)) return state;
  return { ...state, tasks: [...state.tasks, { ...task }] };
}
