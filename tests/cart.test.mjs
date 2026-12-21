import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server;
let cartReducer;
let cartTotals;

before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  ({ cartReducer, cartTotals } = await server.ssrLoadModule("/src/context/cartReducer.ts"));
});
after(async () => { await server?.close(); });

const smartCoffee = { type: "add", productId: "product-grounds-coffee-cold-coffee", listingId: "listing-smart-cold-coffee", quantity: 1 };
const marketCoffee = { type: "add", productId: "product-grounds-coffee-cold-coffee", listingId: "listing-market-cold-coffee", quantity: 1 };

test("different listings retain their own prices and quantities", () => {
  let cart = cartReducer([], smartCoffee);
  cart = cartReducer(cart, marketCoffee);
  assert.equal(cart.length, 2);
  assert.deepEqual(cartTotals(cart), { quantity: 2, pricePaise: 18000 });
  cart = cartReducer(cart, { type: "increase", listingId: smartCoffee.listingId });
  assert.deepEqual(cartTotals(cart), { quantity: 3, pricePaise: 27500 });
  cart = cartReducer(cart, { type: "decrease", listingId: marketCoffee.listingId });
  assert.deepEqual(cartTotals(cart), { quantity: 2, pricePaise: 19000 });
  cart = cartReducer(cart, { type: "remove", listingId: smartCoffee.listingId });
  assert.deepEqual(cart, []);
});

test("invalid quantities, mismatched IDs and unavailable listings are rejected", () => {
  const empty = [];
  for (const quantity of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.strictEqual(cartReducer(empty, { ...smartCoffee, quantity }), empty);
  }
  assert.strictEqual(cartReducer(empty, { ...smartCoffee, productId: "product-campus-cafe-samosa-snack-box" }), empty);
  assert.strictEqual(cartReducer(empty, { type: "add", productId: "product-study-shelf-highlighters", listingId: "listing-market-highlighters", quantity: 1 }), empty);
  assert.strictEqual(cartReducer(empty, { type: "increase", listingId: smartCoffee.listingId }), empty);
  assert.deepEqual(cartReducer(empty, { type: "decrease", listingId: smartCoffee.listingId }), []);
});

test("repeated adds combine per listing and clear removes all lines", () => {
  let cart = cartReducer([], { ...smartCoffee, quantity: 2 });
  cart = cartReducer(cart, smartCoffee);
  assert.deepEqual(cartTotals(cart), { quantity: 3, pricePaise: 28500 });
  assert.deepEqual(cartReducer(cart, { type: "clear" }), []);
});

test("consuming a completed checkout preserves other cart additions", () => {
  let cart = cartReducer([], { ...smartCoffee, quantity: 2 });
  cart = cartReducer(cart, marketCoffee);
  cart = cartReducer(cart, { type: "consume", lines: [{ productId: smartCoffee.productId, listingId: smartCoffee.listingId, quantity: 1 }] });
  assert.deepEqual(cartTotals(cart), { quantity: 2, pricePaise: 18000 });
});
