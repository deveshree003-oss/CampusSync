import { products, vendors } from "../data/catalogue";
import type { CartLine } from "../types/commerce";

export type CartAction =
  | { type: "add"; productId: string; listingId: string; quantity: number }
  | { type: "increase" | "decrease" | "remove"; listingId: string }
  | { type: "consume"; lines: CartLine[] }
  | { type: "clear" };

export function resolveListing(productId: string, listingId: string) {
  const product = products.find((item) => item.id === productId);
  const listing = product?.listings.find((item) => item.id === listingId);
  const vendor = vendors.find((item) => item.id === product?.vendorId);
  return product && listing && vendor ? { product, listing, vendor } : null;
}

export function cartTotals(lines: CartLine[]) {
  return lines.reduce((totals, line) => {
    const entry = resolveListing(line.productId, line.listingId);
    if (!entry) throw new Error(`Cart listing ${line.listingId} is missing from the catalogue.`);
    return {
      quantity: totals.quantity + line.quantity,
      pricePaise: totals.pricePaise + entry.listing.pricePaise * line.quantity,
    };
  }, { quantity: 0, pricePaise: 0 });
}

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  if (action.type === "clear") return [];
  if (action.type === "consume") {
    return lines.flatMap((line) => {
      const purchased = action.lines.find((item) => item.listingId === line.listingId && item.productId === line.productId);
      if (!purchased || !Number.isSafeInteger(purchased.quantity) || purchased.quantity <= 0) return [line];
      const remaining = line.quantity - purchased.quantity;
      return remaining > 0 ? [{ ...line, quantity: remaining }] : [];
    });
  }
  if (action.type === "remove") return lines.filter((line) => line.listingId !== action.listingId);
  if (action.type === "decrease") {
    return lines.flatMap((line) => line.listingId !== action.listingId
      ? [line]
      : line.quantity === 1 ? [] : [{ ...line, quantity: line.quantity - 1 }]);
  }

  const existing = lines.find((line) => line.listingId === action.listingId);
  if (action.type === "increase" && !existing) return lines;
  const productId = action.type === "add" ? action.productId : existing!.productId;
  const quantity = action.type === "add" ? action.quantity : 1;
  const entry = resolveListing(productId, action.listingId);
  if (!entry || entry.listing.availability === "unavailable" ||
      !Number.isSafeInteger(quantity) || quantity <= 0 ||
      (existing && existing.productId !== productId)) return lines;

  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  const totals = cartTotals(lines);
  if (!Number.isSafeInteger(nextQuantity) ||
      !Number.isSafeInteger(totals.quantity + quantity) ||
      !Number.isSafeInteger(totals.pricePaise + entry.listing.pricePaise * quantity)) return lines;

  return existing
    ? lines.map((line) => line.listingId === action.listingId ? { ...line, quantity: nextQuantity } : line)
    : [...lines, { productId, listingId: action.listingId, quantity }];
}
