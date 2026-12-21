import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, rewardsReducer, rewardTotals, createRewardsState, commerceReducer;
const at = "2026-12-16T10:00:00.000Z";
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ rewardsReducer, rewardTotals, createRewardsState } = await server.ssrLoadModule("/src/context/rewardsReducer.ts"));
  ({ commerceReducer } = await server.ssrLoadModule("/src/context/commerceReducer.ts"));
});
after(async () => { await server?.close(); });
const initial = () => createRewardsState(new Date(at));
const checkout = (id, lines) => commerceReducer({ orders: [], expenses: [], budgets: [], checkoutResult: null }, { type: "checkout", orderId: id, requestId: `request-${id}`, occurredAt: at, lines }).orders[0];
const coffee = { productId: "product-grounds-coffee-cold-coffee", listingId: "listing-smart-cold-coffee", quantity: 1 };
const stationery = { productId: "product-study-shelf-notebook", listingId: "listing-market-notebook", quantity: 1 };

test("completed food and mixed orders earn 10 credits once per order", () => {
  const food = checkout("food", [coffee]);
  const mixed = checkout("mixed", [coffee, stationery]);
  let state = rewardsReducer(initial(), { type: "processOrders", orders: [food, mixed, food] });
  assert.equal(rewardTotals(state).availableCredits, 370);
  assert.equal(rewardTotals(state).lifetimeEarned, 1260);
  assert.equal(state.ledger.filter((entry) => entry.orderId === "food").length, 1);
  const again = rewardsReducer(state, { type: "processOrders", orders: [mixed, food] });
  assert.strictEqual(again, state);
});

test("stationery-only, unfinished and other students' orders are ineligible", () => {
  const notebook = checkout("notebook", [stationery]);
  const food = checkout("food", [coffee]);
  const state = initial();
  assert.strictEqual(rewardsReducer(state, { type: "processOrders", orders: [notebook, { ...food, status: "pending" }, { ...food, studentId: "someone-else" }] }), state);
  assert.equal(rewardTotals(state).availableCredits, 350);
});

test("redemption creates entitlement and ledger debit without realized savings", () => {
  const state = rewardsReducer(initial(), { type: "redeem", rewardId: "discount-25", id: "e1", at });
  assert.equal(rewardTotals(state).availableCredits, 100);
  assert.equal(rewardTotals(state).creditsRedeemed, 1140);
  assert.equal(rewardTotals(state).realizedSavingsPaise, 0);
  assert.equal(state.entitlements[0].status, "available");
  assert.equal(state.entitlements[0].realizedSavingsPaise, null);
  assert.equal(state.ledger[0].rewardEntitlementId, "e1");
  const repeatedId = rewardsReducer(state, { type: "redeem", rewardId: "discount-10", id: "e1", at });
  assert.equal(rewardTotals(repeatedId).availableCredits, 100);
  assert.equal(repeatedId.entitlements.length, 1);
  const again = rewardsReducer(state, { type: "redeem", rewardId: "discount-25", id: "e2", at });
  assert.equal(rewardTotals(again).availableCredits, 100);
  assert.equal(again.entitlements.length, 1);
  assert.equal(again.notice.kind, "error");
  const applied = { ...state, entitlements: [{ ...state.entitlements[0], status: "applied", appliedOrderId: "order-1", appliedAt: at, realizedSavingsPaise: 2500 }] };
  assert.equal(rewardTotals(applied).realizedSavingsPaise, 2500);
});

test("simulated claims cannot be duplicated and food-order claims are rejected", () => {
  let state = rewardsReducer(initial(), { type: "claim", opportunityId: "refer-friend", id: "c1", at });
  state = rewardsReducer(state, { type: "claim", opportunityId: "refer-friend", id: "c2", at });
  assert.equal(rewardTotals(state).availableCredits, 400);
  assert.equal(state.claims.length, 1);
  state = rewardsReducer(state, { type: "claim", opportunityId: "food-order", id: "c3", at });
  assert.equal(rewardTotals(state).availableCredits, 400);
  assert.equal(state.notice.kind, "error");
});

test("daily and weekly simulated claims use local calendar periods", () => {
  const monday = new Date(2026, 11, 14, 12);
  const tuesday = new Date(2026, 11, 15, 12);
  const nextMonday = new Date(2026, 11, 21, 12);
  const claim = (state, opportunityId, id, date) => rewardsReducer(state, { type: "claim", opportunityId, id, at: date.toISOString() });
  let state = claim(initial(), "daily-check-in", "day-1", monday);
  state = claim(state, "daily-check-in", "day-duplicate", monday);
  state = claim(state, "daily-check-in", "day-2", tuesday);
  state = claim(state, "weekly-challenge", "week-1", monday);
  state = claim(state, "weekly-challenge", "week-duplicate", tuesday);
  state = claim(state, "weekly-challenge", "week-2", nextMonday);
  assert.equal(state.claims.length, 4);
  assert.equal(rewardTotals(state).availableCredits, 420);
});

test("membership selections and offer claims update shared state once", () => {
  let state = rewardsReducer(initial(), { type: "selectPlan", planId: "premium", id: "m1", at });
  state = rewardsReducer(state, { type: "claimOffer", offerId: "1", id: "m2", at });
  state = rewardsReducer(state, { type: "claimOffer", offerId: "1", id: "m3", at });
  state = rewardsReducer(state, { type: "selectPlan", planId: "unknown", id: "m4", at });
  assert.equal(state.membership.planId, "premium");
  assert.deepEqual(state.claimedOffers, ["1"]);
  assert.equal(state.membershipActivity.length, 2);
});
