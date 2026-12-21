import { createContext } from "react";
import type {
  StudyTask,
  TimetableEntry,
  TimetableReviewGrid,
  TimetableSource,
} from "../types/academic";
import type { AcademicState } from "./academicReducer";

export interface AcademicContextValue extends AcademicState {
  confirmTimetable: (
    entries: TimetableEntry[],
    source: TimetableSource,
    reviewGrid?: TimetableReviewGrid,
  ) => void;
  addTask: (task: StudyTask) => void;
  toggleTask: (taskId: string) => void;
  persistenceError: string | null;
}
export const AcademicContext = createContext<AcademicContextValue | null>(null);
