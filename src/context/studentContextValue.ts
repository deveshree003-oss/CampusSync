import { createContext } from "react";
import type { StudentProfile } from "../types/student";
export type StudentContextValue = { profile: StudentProfile | null; saveProfile: (profile: StudentProfile) => boolean };
export const StudentContext = createContext<StudentContextValue | null>(null);
