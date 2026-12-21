import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, budgetInsight, recentActivity, monthlySummary, commerceReducer, createRewardsState, rewardsReducer, rewardTotals;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ budgetInsight, recentActivity } = await server.ssrLoadModule("/src/selectors/dashboard.ts"));
  ({ monthlySummary, commerceReducer } = await server.ssrLoadModule("/src/context/commerceReducer.ts"));
  ({ createRewardsState, rewardsReducer, rewardTotals } = await server.ssrLoadModule("/src/context/rewardsReducer.ts"));
});
after(async () => { await server?.close(); });

test("budget insight matches warning thresholds and handles zero limits", () => {
  assert.equal(budgetInsight(8000, 10000).status, "on_track");
  assert.equal(budgetInsight(8001, 10000).status, "near");
  assert.equal(budgetInsight(10000, 10000).status, "at_limit");
  assert.equal(budgetInsight(12000, 10000).status, "over");
  assert.equal(budgetInsight(12000, 10000).progressPercent, 100);
  assert.deepEqual(budgetInsight(0, 0), { status: "no_budget", utilizationPercent: null, progressPercent: 0 });
  assert.deepEqual(budgetInsight(100, 0), { status: "over", utilizationPercent: null, progressPercent: 100 });
});

test("activity shows distinct events once, excludes linked paid expense and sorts by timestamp", () => {
  const date = new Date(2026, 11, 16, 12);
  const timestamp = date.toISOString();
  const line = { productId: "product-grounds-coffee-cold-coffee", listingId: "listing-market-cold-coffee", quantity: 1 };
  const commerce = commerceReducer({ orders: [], expenses: [], budgets: [], checkoutResult: null }, { type: "checkout", orderId: "order-1", requestId: "request-1", occurredAt: timestamp, lines: [line] });
  const manual = { id: "manual", studentId: "student-demo", description: "Lunch", category: "meals", status: "paid", amountPaise: 1000, currency: "INR", occurredAt: new Date(date.getTime() + 3000).toISOString(), orderId: null };
  let rewards = createRewardsState(date);
  rewards = rewardsReducer(rewards, { type: "processOrders", orders: commerce.orders });
  rewards = rewardsReducer(rewards, { type: "redeem", rewardId: "discount-10", id: "entitlement-1", at: new Date(date.getTime() + 2000).toISOString() });
  const entries = recentActivity(commerce.orders, [...commerce.expenses, manual, { ...manual, id: "pending", status: "pending" }], rewards.ledger, 20);
  assert.equal(entries[0].id, "expense:manual");
  assert.equal(entries[1].id, "credit:redemption-entitlement-1");
  assert.equal(entries.filter((entry) => entry.kind === "order").length, 1);
  assert.equal(entries.some((entry) => entry.id === "expense:expense-order-1"), false);
  assert.equal(entries.some((entry) => entry.kind === "earned" && entry.id === "credit:order-credit-order-1"), true);
  assert.equal(entries.some((entry) => entry.id === "expense:pending"), false);
  assert.equal(recentActivity([], [], []).length, 0);
  assert.equal(recentActivity(commerce.orders, [manual], rewards.ledger, 2).length, 2);
});

test("shared monthly and rewards totals exclude pending and un-applied savings", () => {
  const date = new Date(2026, 11, 16, 12);
  const expense = (id, status, amountPaise, when) => ({ id, studentId: "student-demo", description: id, category: "meals", status, amountPaise, currency: "INR", occurredAt: when.toISOString(), orderId: null });
  const state = { orders: [], budgets: [{ id: "b", studentId: "student-demo", periodStart: "2026-12-01", periodEnd: "2026-12-31", limitPaise: 300000, currency: "INR" }], expenses: [expense("paid", "paid", 5000, date), expense("pending", "pending", 8000, date), expense("last-month", "paid", 9000, new Date(2026, 10, 16, 12))], checkoutResult: null };
  const budget = monthlySummary(state, date);
  assert.deepEqual([budget.paidPaise, budget.pendingPaise, budget.remainingPaise], [5000, 8000, 295000]);
  const redeemed = rewardsReducer(createRewardsState(date), { type: "redeem", rewardId: "discount-10", id: "e1", at: date.toISOString() });
  assert.equal(rewardTotals(redeemed).realizedSavingsPaise, 0);
});
