import { useEffect, useMemo, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { createDemoId } from "../data/finance";
import { createDemoTasks } from "../data/academic";
import {
  loadConfirmedTimetable,
  persistConfirmedTimetable,
} from "../services/academicPersistence";
import { AcademicContext, type AcademicContextValue } from "./academicContextValue";
import { academicReducer } from "./academicReducer";

export function AcademicProvider({ children }: { children: ReactNode }) {
  const [storedTimetable] = useState(() => {
    if (typeof window === "undefined") {
      return { timetable: null, error: null };
    }
    try {
      return loadConfirmedTimetable(window.localStorage);
    } catch (error) {
      console.error("CampusSync could not access browser timetable storage.", error);
      return {
        timetable: null,
        error: "A saved timetable could not be read from this browser.",
      };
    }
  });
  const [state, dispatch] = useReducer(
    academicReducer,
    storedTimetable.timetable,
    (timetable) => ({ timetable, tasks: createDemoTasks(new Date()) }),
  );
  const [persistenceError, setPersistenceError] = useState(storedTimetable.error);

  useEffect(() => {
    if (!storedTimetable.error || typeof window === "undefined") return;
    try {
      persistConfirmedTimetable(window.localStorage, null);
    } catch (error) {
      console.error("CampusSync could not remove the invalid saved timetable.", error);
    }
  }, [storedTimetable.error]);

  const value = useMemo<AcademicContextValue>(() => ({
    ...state,
    confirmTimetable: (entries, source, reviewGrid) => {
      const action = {
        type: "confirmTimetable",
        id: createDemoId("timetable"),
        source,
        confirmedAt: new Date().toISOString(),
        entries,
        reviewGrid,
      } as const;
      const nextState = academicReducer(state, action);
      if (nextState === state) return;

      dispatch(action);
      try {
        if (typeof window !== "undefined") {
          persistConfirmedTimetable(window.localStorage, nextState.timetable);
        }
        if (persistenceError !== null) setPersistenceError(null);
      } catch (error) {
        console.error("CampusSync could not persist the confirmed timetable.", error);
        setPersistenceError("Your confirmed timetable could not be saved in this browser.");
      }
    },
    addTask: (task) => dispatch({ type: "addTask", task }),
    toggleTask: (taskId) => dispatch({ type: "toggleTask", taskId }),
    persistenceError,
  }), [persistenceError, state]);
  return <AcademicContext.Provider value={value}>{children}</AcademicContext.Provider>;
}
