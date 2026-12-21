import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, academicReducer, timetableFromRows, classGaps, classesByWeekday, createScanRequestGuard;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ academicReducer, timetableFromRows } = await server.ssrLoadModule("/src/context/academicReducer.ts"));
  ({ classGaps, classesByWeekday } = await server.ssrLoadModule("/src/selectors/academic.ts"));
  ({ createScanRequestGuard } = await server.ssrLoadModule("/src/services/scanRequestGuard.ts"));
});
after(async () => { await server?.close(); });
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const row = (time, subject) => ({ time, Monday: subject, Tuesday: "", Wednesday: "", Thursday: "", Friday: "", Saturday: "" });
const action = (entries) => ({ type: "confirmTimetable", id: "timetable-1", source: "manual", confirmedAt: "2026-12-16T10:00:00Z", entries });

test("manual rows convert to normalized times and confirm without OCR", () => {
  const result = timetableFromRows([row("9:00 AM - 10:00 AM", "Math"), row("13:00 - 14:30", "Physics")], days);
  assert.equal(result.error, null);
  assert.deepEqual(result.entries.map((entry) => [entry.startTime, entry.endTime]), [["09:00", "10:00"], ["13:00", "14:30"]]);
  const state = academicReducer({ timetable: null, tasks: [] }, action(result.entries));
  assert.equal(state.timetable.version, 1);
  assert.equal(state.timetable.source, "manual");
  assert.equal(academicReducer(state, action(result.entries)).timetable.version, 2);
});

test("invalid dates, day lists, times and overlap cannot replace the confirmed timetable", () => {
  const first = timetableFromRows([row("09:00 - 10:00", "Math")], days);
  const state = academicReducer({ timetable: null, tasks: [] }, action(first.entries));
  assert.ok(timetableFromRows([row("25:00 - 26:00", "Math")], days).error);
  assert.ok(timetableFromRows([row("10:00 - 09:00", "Math")], days).error);
  assert.ok(timetableFromRows([row("09:00 - 10:00", "Math")], [...days.slice(0, 5), "Monday"]).error);
  assert.ok(timetableFromRows([row("09:00 - 10:00", "Math"), row("09:30 - 10:30", "Physics")], days).error);
  assert.equal(timetableFromRows([row("09:00 - 10:00", "Math"), row("10:00 - 11:00", "Physics")], days).error, null);
  assert.strictEqual(academicReducer(state, action([{ ...first.entries[0], day: "Sunday" }])), state);
  assert.strictEqual(academicReducer(state, action([{ ...first.entries[0], startTime: "25:00" }])), state);
  assert.strictEqual(academicReducer(state, { ...action(first.entries), confirmedAt: "invalid" }), state);
});

test("study tasks use stable IDs, validated dates and shared completion state", () => {
  const initial = { timetable: null, tasks: [] };
  const task = { id: "task-1", title: "Read", subject: "Math", dueDate: "2026-12-17", priority: "High", status: "pending", deadlineType: "Assignment", studyHours: 1 };
  const added = academicReducer(initial, { type: "addTask", task });
  assert.equal(added.tasks.length, 1);
  assert.strictEqual(academicReducer(added, { type: "addTask", task }), added);
  assert.strictEqual(academicReducer(added, { type: "addTask", task: { ...task, id: "task-2", dueDate: "2026-02-30" } }), added);
  assert.equal(academicReducer(added, { type: "toggleTask", taskId: task.id }).tasks[0].status, "completed");
});

test("free time includes only gaps between confirmed classes on the same day", () => {
  const entries = [
    { id: "c", day: "Monday", startTime: "13:30", endTime: "14:30", subject: "Chemistry" },
    { id: "a", day: "Monday", startTime: "09:00", endTime: "10:00", subject: "Math" },
    { id: "b", day: "Monday", startTime: "10:00", endTime: "11:00", subject: "Physics" },
    { id: "d", day: "Tuesday", startTime: "09:00", endTime: "10:00", subject: "History" },
  ];
  const timetable = { id: "confirmed", version: 1, source: "manual", confirmedAt: "2026-12-16T10:00:00Z", entries };
  assert.deepEqual(classGaps(timetable), [{ day: "Monday", startTime: "11:00", endTime: "13:30", durationMinutes: 150 }]);
  assert.deepEqual(classesByWeekday(timetable).map((group) => [group.day, group.classes.map((entry) => entry.id)]), [["Monday", ["a", "b", "c"]], ["Tuesday", ["d"]]]);
  assert.deepEqual(classGaps(null), []);
  assert.deepEqual(classGaps({ ...timetable, entries: [entries[0]] }), []);
  assert.deepEqual(timetable.entries, entries);
});

test("older OCR results and progress are ignored after edits or a newer scan", async () => {
  const guard = createScanRequestGuard();
  let resolveOld;
  const oldScan = new Promise((resolve) => { resolveOld = resolve; });
  let draft = "original";
  const oldId = guard.start();
  const oldResult = oldScan.then((value) => { if (guard.isCurrent(oldId)) draft = value; });
  guard.invalidate();
  draft = "manual edit";
  const newId = guard.start();
  resolveOld("stale OCR");
  await oldResult;
  assert.equal(draft, "manual edit");
  assert.equal(guard.isCurrent(oldId), false);
  assert.equal(guard.isCurrent(newId), true);
  guard.invalidate();
  assert.equal(guard.isCurrent(newId), false);
});
