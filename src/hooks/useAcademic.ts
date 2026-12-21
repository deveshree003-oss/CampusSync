import { useContext } from "react";
import { AcademicContext } from "../context/academicContextValue";

export function useAcademic() {
  const academic = useContext(AcademicContext);
  if (!academic) throw new Error("useAcademic must be used within AcademicProvider.");
  return academic;
}
