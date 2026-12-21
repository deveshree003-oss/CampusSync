import { supportedWeekdays } from "../services/timetableParser";
import type { FreeTimeSlot, Timetable, TimetableEntry } from "../types/academic";

/** Only intervals between consecutive confirmed classes are known to be free. */
export function classGaps(timetable: Timetable | null): FreeTimeSlot[] {
  if (!timetable) return [];
  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };
  return supportedWeekdays.flatMap((day) => {
    const classes = timetable.entries.filter((entry) => entry.day === day)
      .slice().sort((a, b) => a.startTime.localeCompare(b.startTime));
    return classes.slice(1).flatMap((entry, index) => {
      const startTime = classes[index].endTime;
      const durationMinutes = toMinutes(entry.startTime) - toMinutes(startTime);
      return durationMinutes > 0 ? [{ day, startTime, endTime: entry.startTime, durationMinutes }] : [];
    });
  });
}

export function classesByWeekday(timetable: Timetable | null): { day: (typeof supportedWeekdays)[number]; classes: TimetableEntry[] }[] {
  if (!timetable) return [];
  return supportedWeekdays.map((day) => ({
    day,
    classes: timetable.entries.filter((entry) => entry.day === day).slice().sort((a, b) => a.startTime.localeCompare(b.startTime)),
  })).filter((group) => group.classes.length > 0);
}

export function formatDuration(durationMinutes: number) {
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  return [hours ? `${hours}h` : "", minutes ? `${minutes}m` : ""].filter(Boolean).join(" ") || "0m";
}
