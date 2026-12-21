import type {
  ReviewableTimetableRow,
  Weekday as ScanWeekday,
} from "../services/timetableParser";
import type { IsoDate, IsoTimestamp } from "./commerce";

export type Weekday = ScanWeekday;
export type TimetableSource = "ocr" | "manual";
/** Times are local campus time in 24-hour HH:mm format; intervals are same-day. */
export interface TimetableEntry { id: string; day: Weekday; startTime: string; endTime: string; subject: string }
export interface TimetableReviewGrid {
  days: Weekday[];
  rows: ReviewableTimetableRow[];
}
export interface Timetable {
  id: string;
  version: number;
  source: TimetableSource;
  confirmedAt: IsoTimestamp;
  entries: TimetableEntry[];
  reviewGrid?: TimetableReviewGrid;
}
export interface FreeTimeSlot { day: Weekday; startTime: string; endTime: string; durationMinutes: number }
export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus = "pending" | "completed";
export type DeadlineType = "Assignment" | "Test" | "Submission";
export interface StudyTask {
  id: string; title: string; subject: string; dueDate: IsoDate; priority: TaskPriority;
  status: TaskStatus; deadlineType: DeadlineType; studyHours: number;
}
