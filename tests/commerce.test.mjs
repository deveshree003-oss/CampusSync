import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, commerceReducer, monthlySummary, catalogue;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ commerceReducer, monthlySummary } = await server.ssrLoadModule("/src/context/commerceReducer.ts"));
  catalogue = await server.ssrLoadModule("/src/data/catalogue.ts");
});
after(async () => { await server?.close(); });

const empty = () => ({ orders: [], budgets: [], expenses: [], checkoutResult: null });
const coffee = { productId: "product-grounds-coffee-cold-coffee", listingId: "listing-smart-cold-coffee", quantity: 2 };
const marketCoffee = { productId: coffee.productId, listingId: "listing-market-cold-coffee", quantity: 1 };
const action = (lines, orderId = "order-1") => ({ type: "checkout", requestId: `request-${orderId}`, orderId, occurredAt: "2026-12-16T10:00:00.000Z", lines });

test("checkout creates one completed order and one linked paid expense in paise", () => {
  const state = commerceReducer(empty(), action([coffee, marketCoffee]));
  assert.equal(state.checkoutResult.status, "success");
  assert.equal(state.orders.length, 1);
  assert.equal(state.expenses.length, 1);
  const [order] = state.orders;
  const [expense] = state.expenses;
  assert.equal(order.status, "completed");
  assert.equal(order.totalPaise, 27500);
  assert.deepEqual(order.lines.map((line) => [line.listingId, line.quantity, line.unitPricePaise]), [[coffee.listingId, 2, 9500], [marketCoffee.listingId, 1, 8500]]);
  assert.equal(order.lines[0].productName, "Cold Coffee");
  assert.equal(order.lines[0].vendorName, "Grounds Coffee");
  assert.equal(expense.orderId, order.id);
  assert.equal(expense.amountPaise, order.totalPaise);
  assert.equal(expense.status, "paid");
  const duplicate = commerceReducer(state, action([coffee]));
  assert.equal(duplicate.checkoutResult.status, "error");
  assert.equal(duplicate.orders.length, 1);
  assert.equal(duplicate.expenses.length, 1);
  const orphanedExpense = { ...empty(), expenses: [expense] };
  const alreadyLinked = commerceReducer(orphanedExpense, action([coffee]));
  assert.equal(alreadyLinked.checkoutResult.status, "error");
  assert.equal(alreadyLinked.orders.length, 0);
  assert.equal(alreadyLinked.expenses.length, 1);
});

test("empty, malformed, duplicate or unavailable cart lines cannot produce partial records", () => {
  const unavailable = { productId: "product-study-shelf-highlighters", listingId: "listing-market-highlighters", quantity: 1 };
  const invalidCarts = [[], [{ ...coffee, quantity: 0 }], [{ ...coffee, quantity: -1 }], [{ ...coffee, quantity: 1.5 }], [{ ...coffee, quantity: Number.MAX_SAFE_INTEGER }], [{ ...coffee, productId: "bad" }], [unavailable], [coffee, coffee]];
  for (const lines of invalidCarts) {
    const state = commerceReducer(empty(), action(lines));
    assert.equal(state.checkoutResult.status, "error");
    assert.equal(state.orders.length, 0);
    assert.equal(state.expenses.length, 0);
  }
});

test("monthly summary separates paid spending and pending commitments", () => {
  const date = new Date(2026, 11, 16, 12);
  const expense = (id, status, amountPaise, when, category = "meals") => ({ id, studentId: "student-demo", description: id, status, amountPaise, occurredAt: when.toISOString(), category, orderId: null, currency: "INR" });
  const state = { ...empty(), budgets: [{ id: "b", studentId: "student-demo", periodStart: "2026-12-01", periodEnd: "2026-12-31", limitPaise: 300000, currency: "INR" }], expenses: [expense("paid", "paid", 10000, date), expense("pending", "pending", 20000, date), expense("old", "paid", 50000, new Date(2026, 10, 30, 12)), expense("snack", "paid", 15000, date, "snacks")] };
  const result = monthlySummary(state, date);
  assert.equal(result.paidPaise, 25000);
  assert.equal(result.pendingPaise, 20000);
  assert.equal(result.remainingPaise, 275000);
  assert.equal(result.byCategory.snacks, 15000);
  assert.equal(result.expenses.length, 3);
});

test("order snapshots survive later catalogue changes", () => {
  const state = commerceReducer(empty(), action([coffee]));
  const listing = catalogue.products.find((product) => product.id === coffee.productId).listings.find((item) => item.id === coffee.listingId);
  const original = listing.pricePaise;
  try {
    listing.pricePaise = 1;
    assert.equal(state.orders[0].lines[0].unitPricePaise, 9500);
    assert.equal(state.orders[0].totalPaise, 19000);
    assert.equal(state.expenses[0].amountPaise, 19000);
  } finally { listing.pricePaise = original; }
});

test("manual expenses and budget edits update the shared monthly summary", () => {
  const date = new Date(2026, 11, 16, 12);
  const budget = { id: "budget-dec", studentId: "student-demo", periodStart: "2026-12-01", periodEnd: "2026-12-31", limitPaise: 200000, currency: "INR" };
  const expense = { id: "manual-1", studentId: "student-demo", description: "Lunch", category: "meals", status: "paid", amountPaise: 15000, currency: "INR", occurredAt: date.toISOString(), orderId: null };
  let state = commerceReducer(empty(), { type: "setBudget", budget });
  state = commerceReducer(state, { type: "addExpense", expense });
  state = commerceReducer(state, { type: "addExpense", expense });
  assert.equal(state.expenses.length, 1);
  assert.equal(monthlySummary(state, date).remainingPaise, 185000);
  state = commerceReducer(state, { type: "setBudget", budget: { ...budget, limitPaise: 250000 } });
  assert.equal(state.budgets.length, 1);
  assert.equal(monthlySummary(state, date).remainingPaise, 235000);
});
