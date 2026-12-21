import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, validateStudent, campuses, foodPreferences, fixtures;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ validateStudent, campuses, foodPreferences } = await server.ssrLoadModule("/src/data/student.ts"));
  fixtures = await server.ssrLoadModule("/src/data/prototype.ts");
});
after(async () => { await server?.close(); });

test("student profile requires a known campus, name and compatible food preferences", () => {
  const valid = { id: "student-demo", displayName: "Asha", campusId: campuses[0].id, email: null, foodPreferences: [foodPreferences[0]] };
  assert.equal(validateStudent(valid), null);
  assert.ok(validateStudent({ ...valid, displayName: "  " }));
  assert.ok(validateStudent({ ...valid, campusId: "unknown" }));
  assert.ok(validateStudent({ ...valid, email: "invalid" }));
  assert.ok(validateStudent({ ...valid, foodPreferences: [] }));
  assert.ok(validateStudent({ ...valid, foodPreferences: ["No preference", "Vegan"] }));
  assert.equal(validateStudent({ ...valid, email: "student@example.com", foodPreferences: ["No preference"] }), null);
});

test("sample pricing, slots and analytics have consistent usable values", () => {
  assert.ok(fixtures.collectiveSamples.every((entry) => Number.isSafeInteger(entry.currentPricePaise) && Number.isSafeInteger(entry.groupPricePaise) && entry.groupPricePaise <= entry.currentPricePaise && entry.participants >= 0 && entry.threshold > 0));
  assert.ok(fixtures.deliverySlots.some((slot) => slot.available));
  assert.ok(fixtures.deliverySlots.some((slot) => !slot.available));
  assert.ok(fixtures.forecastSamples.some((item) => item.demand.includes("peak")));
  assert.ok(fixtures.forecastSamples.every((item) => item.recommendation.length > 0));
  assert.ok(fixtures.sampleOrderVolumes.every((item) => item.orders >= 0));
  assert.ok(fixtures.samplePopularProducts.length && fixtures.sampleVendorPerformance.length);
});
