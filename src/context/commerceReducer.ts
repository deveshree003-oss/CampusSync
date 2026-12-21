import { resolveListing } from "./cartReducer";
import { createInitialFinance, DEFAULT_MONTHLY_BUDGET_PAISE, DEMO_STUDENT_ID, monthBounds } from "../data/finance";
import type { CartLine, Order, OrderLine } from "../types/commerce";
import type { Budget, Expense, ExpenseCategory } from "../types/finance";

export type CheckoutResult = { status: "success"; requestId: string; orderId: string; totalPaise: number; purchasedLines: CartLine[] } | { status: "error"; requestId: string; message: string };
export type CommerceState = { orders: Order[]; budgets: Budget[]; expenses: Expense[]; checkoutResult: CheckoutResult | null };
export type CommerceAction =
  | { type: "checkout"; requestId: string; orderId: string; occurredAt: string; lines: CartLine[] }
  | { type: "clearCheckoutResult" }
  | { type: "setBudget"; budget: Budget }
  | { type: "addExpense"; expense: Expense };

export function createInitialCommerce(now: Date): CommerceState {
  return { orders: [], ...createInitialFinance(now), checkoutResult: null };
}

export function monthlySummary(state: CommerceState, date: Date) {
  const { periodStart, periodEnd } = monthBounds(date);
  const budget = state.budgets.find((entry) => entry.studentId === DEMO_STUDENT_ID && entry.periodStart === periodStart);
  // Month membership uses the device's local calendar, matching the displayed month.
  const expenses = state.expenses.filter((expense) => {
    const occurred = new Date(expense.occurredAt);
    return expense.studentId === DEMO_STUDENT_ID && !Number.isNaN(occurred.getTime()) && occurred.getFullYear() === date.getFullYear() && occurred.getMonth() === date.getMonth();
  });
  const byCategory: Record<ExpenseCategory, number> = { meals: 0, snacks: 0, beverages: 0, other: 0 };
  let paidPaise = 0;
  let pendingPaise = 0;
  for (const expense of expenses) {
    if (expense.status === "paid") { paidPaise += expense.amountPaise; byCategory[expense.category] += expense.amountPaise; }
    if (expense.status === "pending") pendingPaise += expense.amountPaise;
  }
  const limitPaise = budget?.limitPaise ?? DEFAULT_MONTHLY_BUDGET_PAISE;
  return { periodStart, periodEnd, expenses, byCategory, paidPaise, pendingPaise, limitPaise, remainingPaise: limitPaise - paidPaise };
}

export function commerceReducer(state: CommerceState, action: CommerceAction): CommerceState {
  if (action.type === "clearCheckoutResult") return { ...state, checkoutResult: null };
  if (action.type === "setBudget") {
    if (!Number.isSafeInteger(action.budget.limitPaise) || action.budget.limitPaise <= 0) return state;
    return { ...state, budgets: [...state.budgets.filter((budget) => !(budget.studentId === action.budget.studentId && budget.periodStart === action.budget.periodStart)), action.budget] };
  }
  if (action.type === "addExpense") {
    const expense = action.expense;
    if (!expense.id || expense.orderId !== null || !expense.description.trim() || !Number.isSafeInteger(expense.amountPaise) || expense.amountPaise <= 0 || Number.isNaN(Date.parse(expense.occurredAt)) || state.expenses.some((item) => item.id === expense.id)) return state;
    return { ...state, expenses: [expense, ...state.expenses] };
  }

  const reject = (message: string): CommerceState => ({ ...state, checkoutResult: { status: "error", requestId: action.requestId, message } });
  if (!action.requestId || !action.orderId || Number.isNaN(Date.parse(action.occurredAt))) return reject("Unable to create the sample order.");
  if (state.orders.some((order) => order.id === action.orderId) || state.expenses.some((expense) => expense.orderId === action.orderId || expense.id === `expense-${action.orderId}`)) return reject("This order has already been submitted.");
  if (!action.lines.length) return reject("Your cart is empty.");
  let subtotalPaise = 0;
  const orderLines: OrderLine[] = [];
  const listingIds = new Set<string>();
  for (const line of action.lines) {
    const entry = resolveListing(line.productId, line.listingId);
    if (!entry || entry.listing.availability === "unavailable" || listingIds.has(line.listingId) || !Number.isSafeInteger(line.quantity) || line.quantity <= 0 || !Number.isSafeInteger(entry.listing.pricePaise) || entry.listing.pricePaise < 0) return reject("Your cart contains an invalid or unavailable item.");
    const lineTotal = entry.listing.pricePaise * line.quantity;
    subtotalPaise += lineTotal;
    if (!Number.isSafeInteger(lineTotal) || !Number.isSafeInteger(subtotalPaise)) return reject("Your cart total is too large.");
    listingIds.add(line.listingId);
    orderLines.push({ id: `${action.orderId}-line-${orderLines.length + 1}`, productId: line.productId, listingId: line.listingId, productName: entry.product.name, vendorId: entry.vendor.id, vendorName: entry.vendor.name, productCategory: entry.product.category, listingSource: entry.listing.source, quantity: line.quantity, unitPricePaise: entry.listing.pricePaise });
  }
  const order: Order = { id: action.orderId, studentId: DEMO_STUDENT_ID, status: "completed", lines: orderLines, currency: "INR", subtotalPaise, discountPaise: 0, deliveryFeePaise: 0, totalPaise: subtotalPaise, createdAt: action.occurredAt, updatedAt: action.occurredAt };
  const expense: Expense = { id: `expense-${action.orderId}`, studentId: DEMO_STUDENT_ID, description: `Campus order ${action.orderId}`, category: "meals", status: "paid", amountPaise: subtotalPaise, currency: "INR", occurredAt: action.occurredAt, orderId: action.orderId };
  return { ...state, orders: [order, ...state.orders], expenses: [expense, ...state.expenses], checkoutResult: { status: "success", requestId: action.requestId, orderId: order.id, totalPaise: order.totalPaise, purchasedLines: action.lines.map((line) => ({ ...line })) } };
}
