import { useContext } from "react";
import { StudentContext } from "../context/studentContextValue";
export function useStudent() {
  const student = useContext(StudentContext);
  if (!student) throw new Error("useStudent must be used within StudentProvider.");
  return student;
}
