import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

let server, parseGeminiTimetable, timetableFromRows, isGeminiTimetableResult;
let scanTimetableWithGemini, TimetableScanError, loadConfirmedTimetable, persistConfirmedTimetable;
let productionFixture;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ parseGeminiTimetable } = await server.ssrLoadModule("/src/services/timetableParser.ts"));
  ({ timetableFromRows } = await server.ssrLoadModule("/src/context/academicReducer.ts"));
  ({ isGeminiTimetableResult, scanTimetableWithGemini, TimetableScanError } =
    await server.ssrLoadModule("/src/services/timetableOcr.ts"));
  ({ loadConfirmedTimetable, persistConfirmedTimetable } =
    await server.ssrLoadModule("/src/services/academicPersistence.ts"));
  productionFixture = JSON.parse(
    await readFile(new URL("./fixtures/syncscan-college-timetable-gemini.json", import.meta.url), "utf8"),
  );
});
after(async () => { await server?.close(); });
afterEach(() => { globalThis.fetch = originalFetch; });
const originalFetch = globalThis.fetch;

const extraction = {
  weekdays: [
    { id: "mon", label: "Monday", position: 0 },
    { id: "wed", label: "Wednesday", position: 1 },
    { id: "fri", label: "Friday", position: 2 },
  ],
  periods: [
    { id: "p1", label: "09:00 - 10:00", position: 0, start_time: "09:00", end_time: "10:00" },
    { id: "p2", label: "Period 2", position: 1, start_time: null, end_time: null },
  ],
  entries: [
    { id: "lab", kind: "class", subject: "Physics Lab", weekday_ids: ["mon"], period_ids: ["p1", "p2"] },
    { id: "lunch", kind: "break", subject: "Lunch", weekday_ids: ["wed"], period_ids: ["p2"] },
    { id: "unreadable", kind: "unknown", subject: "UNKNOWN", weekday_ids: ["fri"], period_ids: ["p2"] },
  ],
};

test("Gemini results retain variable day counts, merged sessions, breaks and unknown cells", () => {
  const parsed = parseGeminiTimetable(extraction);
  assert.deepEqual(parsed.days, ["Monday", "Wednesday", "Friday"]);
  assert.equal(parsed.mergedEntries.length, 1);
  assert.equal(parsed.rows[0].mergedGroup.Monday, "lab");
  assert.equal(parsed.rows[1].kind.Wednesday, "break");
  assert.equal(parsed.rows[1].kind.Friday, "unknown");
  assert.match(timetableFromRows(parsed.rows, parsed.days).error, /UNKNOWN/);

  parsed.rows[1].time = "10:00 - 11:00";
  parsed.rows[1].Friday = "English";
  parsed.rows[1].kind.Friday = "manual";
  const confirmed = timetableFromRows(parsed.rows, parsed.days);
  assert.equal(confirmed.error, null);
  assert.deepEqual(
    confirmed.entries.map((entry) => [entry.day, entry.startTime, entry.endTime, entry.subject]),
    [["Friday", "10:00", "11:00", "English"], ["Monday", "09:00", "11:00", "Physics Lab"]],
  );
});

test("the saved production extraction parses and retains timetable structure", () => {
  assert.equal(isGeminiTimetableResult(productionFixture), true);
  const parsed = parseGeminiTimetable(productionFixture);
  assert.deepEqual(parsed.days, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
  assert.equal(parsed.periods.length, 7);
  assert.equal(parsed.mergedEntries.filter((entry) => entry.kind === "class").length, 5);
  assert.ok(parsed.mergedEntries.some((entry) => entry.kind === "break"));
  assert.equal(parsed.rows[1].Monday, "CHEM Lab/VLab [SB + SK]");
  assert.equal(parsed.rows[1].mergedGroup.Monday, parsed.rows[2].mergedGroup.Monday);
  assert.equal(parsed.rows[3].kind.Monday, "break");
  assert.equal(timetableFromRows(parsed.rows, parsed.days).error, null);
});

test("the production extraction can be confirmed and restored with its review grid", () => {
  const parsed = parseGeminiTimetable(productionFixture);
  const { entries, error } = timetableFromRows(parsed.rows, parsed.days);
  assert.equal(error, null);
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const timetable = {
    id: "fixture",
    version: 1,
    source: "ocr",
    confirmedAt: "2026-12-16T10:00:00.000Z",
    entries,
    reviewGrid: { days: parsed.days, rows: parsed.rows },
  };

  persistConfirmedTimetable(storage, timetable);
  const restored = loadConfirmedTimetable(storage);
  assert.equal(restored.error, null);
  assert.deepEqual(restored.timetable, timetable);
  assert.equal(restored.timetable.reviewGrid.rows[3].kind.Monday, "break");
  assert.equal(
    restored.timetable.reviewGrid.rows[1].mergedGroup.Monday,
    restored.timetable.reviewGrid.rows[2].mergedGroup.Monday,
  );
});

test("Gemini scan posts the image to the endpoint and validates a successful response", async () => {
  let requestUrl;
  let requestInit;
  const timings = [];
  globalThis.fetch = async (url, init) => {
    requestUrl = url;
    requestInit = init;
    return {
      ok: true,
      status: 200,
      json: async () => productionFixture,
    };
  };
  const file = new File(["sample image"], "timetable.png", { type: "image/png" });

  const result = await scanTimetableWithGemini(
    file,
    undefined,
    undefined,
    undefined,
    (timing) => timings.push(timing),
  );

  assert.equal(requestUrl, "/api/timetable/scan");
  assert.equal(requestInit.method, "POST");
  assert.equal(requestInit.body.get("file").name, "timetable.png");
  assert.deepEqual(result, productionFixture);
  assert.deepEqual(
    timings.map(({ stage }) => stage),
    ["image_preparation", "browser_fetch", "response_json", "browser_request"],
  );
  assert.ok(timings.every(({ durationMs }) => durationMs >= 0));
  assert.equal(timings[0].inputBytes, file.size);
  assert.equal(timings[0].outputBytes, file.size);
  assert.equal(timings[0].cropped, false);
  assert.equal(timings[1].status, 200);
});

test("Gemini scan exposes service and malformed-response errors without retrying in the browser", async () => {
  const file = new File(["sample image"], "timetable.png", { type: "image/png" });
  globalThis.fetch = async () => ({
    ok: false,
    status: 502,
    json: async () => ({ detail: "Backend extraction failed." }),
  });
  await assert.rejects(
    scanTimetableWithGemini(file),
    (error) => error instanceof TimetableScanError && error.code === "service" && error.status === 502,
  );

  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ weekdays: [], periods: [], entries: [] }),
  });
  await assert.rejects(
    scanTimetableWithGemini(file),
    (error) => error instanceof TimetableScanError && error.code === "invalid_response",
  );
});

test("Gemini scan rejects unsupported and oversized images and reports network failures", async () => {
  const unsupported = new File(["sample"], "timetable.gif", { type: "image/gif" });
  await assert.rejects(
    scanTimetableWithGemini(unsupported),
    (error) => error instanceof TimetableScanError && error.code === "invalid_file",
  );
  const oversized = new File(
    [new Uint8Array(10 * 1024 * 1024 + 1)],
    "timetable.png",
    { type: "image/png" },
  );
  await assert.rejects(
    scanTimetableWithGemini(oversized),
    (error) => error instanceof TimetableScanError && error.code === "invalid_file",
  );

  globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
  const validFile = new File(["sample image"], "timetable.png", { type: "image/png" });
  await assert.rejects(
    scanTimetableWithGemini(validFile),
    (error) => error instanceof TimetableScanError && error.code === "network",
  );
});

test("Gemini scan honors cancellation while reading the response body", async () => {
  const controller = new AbortController();
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => {
      controller.abort();
      return productionFixture;
    },
  });
  const file = new File(["sample image"], "timetable.png", { type: "image/png" });
  await assert.rejects(
    scanTimetableWithGemini(file, () => undefined, undefined, controller.signal),
    (error) => error instanceof TimetableScanError && error.code === "cancelled",
  );
});
