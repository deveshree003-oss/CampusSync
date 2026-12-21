import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

let server, providers, pages;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  providers = await Promise.all(["Cart", "Commerce", "Rewards", "Academic", "Student"].map(async (name) => (await server.ssrLoadModule(`/src/context/${name}Context.tsx`))[`${name}Provider`]));
  pages = Object.fromEntries(await Promise.all(["Dashboard", "Onboarding", "SyncCircles", "SyncPulse", "MicroMarkets", "SyncFocus"].map(async (name) => [name, (await server.ssrLoadModule(`/src/pages/${name}.tsx`)).default])));
});
after(async () => { await server?.close(); });
function render(name) {
  let tree = React.createElement(pages[name]);
  for (const Provider of [...providers].reverse()) tree = React.createElement(Provider, null, tree);
  return renderToStaticMarkup(React.createElement(MemoryRouter, null, tree));
}

test("onboarding and dashboard expose the demo profile workflow", () => {
  assert.match(render("Dashboard"), /Set up profile/);
  const page = render("Onboarding");
  assert.match(page, /Choose a sample campus/);
  assert.match(page, /Food preferences/);
  assert.match(page, /Save and view Dashboard/);
});

test("prototype pages render labelled sample features and preserve core controls", () => {
  assert.match(render("SyncCircles"), /Sample pricing/);
  const pulse = render("SyncPulse");
  assert.match(pulse, /SyncPredict/);
  assert.match(pulse, /Delivery slots/);
  assert.match(pulse, /Campus announcements/);
  const market = render("MicroMarkets");
  assert.match(market, /Illustrative data/);
  assert.match(market, /Vendor performance/);
  assert.match(market, /Become a Seller/);
  const focus = render("SyncFocus");
  assert.match(focus, /Exam Survival Mode/);
  assert.match(focus, /Focus timer/);
  assert.match(focus, /Task manager/);
});
