import { useState } from "react";
import type { ReactNode } from "react";
import { validateStudent } from "../data/student";
import { StudentContext } from "./studentContextValue";
import type { StudentProfile } from "../types/student";

export function StudentProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  function saveProfile(value: StudentProfile) {
    if (validateStudent(value)) return false;
    setProfile({ ...value, displayName: value.displayName.trim(), email: value.email?.trim() || null, foodPreferences: [...value.foodPreferences] });
    return true;
  }
  return <StudentContext.Provider value={{ profile, saveProfile }}>{children}</StudentContext.Provider>;
}
