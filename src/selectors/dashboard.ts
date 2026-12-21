import { DEMO_STUDENT_ID } from "../data/finance";
import type { Order } from "../types/commerce";
import type { Expense } from "../types/finance";
import type { CreditLedgerEntry } from "../types/rewards";

export type BudgetStatus = "on_track" | "near" | "at_limit" | "over" | "no_budget";

/** Amounts are paise. A zero limit has no meaningful utilization percentage. */
export function budgetInsight(paidPaise: number, limitPaise: number) {
  if (limitPaise <= 0) return { status: (paidPaise > 0 ? "over" : "no_budget") as BudgetStatus, utilizationPercent: null, progressPercent: paidPaise > 0 ? 100 : 0 };
  const utilizationPercent = (paidPaise / limitPaise) * 100;
  const status: BudgetStatus = paidPaise > limitPaise ? "over" : paidPaise === limitPaise ? "at_limit" : utilizationPercent > 80 ? "near" : "on_track";
  return { status, utilizationPercent, progressPercent: Math.min(100, Math.max(0, utilizationPercent)) };
}

export type DashboardActivity = {
  id: string;
  kind: "order" | "expense" | "earned" | "redeemed";
  title: string;
  at: string;
  amount: number; // Paise for orders/expenses; credits for ledger entries.
};

export function recentActivity(orders: Order[], expenses: Expense[], ledger: CreditLedgerEntry[], limit = 6): DashboardActivity[] {
  const completedOrders = orders.filter((order) => order.studentId === DEMO_STUDENT_ID && order.status === "completed");
  const orderIds = new Set(completedOrders.map((order) => order.id));
  const activity: DashboardActivity[] = [
    ...completedOrders.map((order): DashboardActivity => ({ id: `order:${order.id}`, kind: "order", title: "Completed order", at: order.updatedAt, amount: order.totalPaise })),
    ...expenses.filter((expense) => expense.studentId === DEMO_STUDENT_ID && expense.status === "paid" && (!expense.orderId || !orderIds.has(expense.orderId))).map((expense): DashboardActivity => ({ id: `expense:${expense.id}`, kind: "expense", title: expense.description, at: expense.occurredAt, amount: expense.amountPaise })),
    ...ledger.filter((entry) => entry.studentId === DEMO_STUDENT_ID && (entry.type === "earned" || entry.type === "redeemed")).map((entry): DashboardActivity => ({ id: `credit:${entry.id}`, kind: entry.type as "earned" | "redeemed", title: entry.description, at: entry.createdAt, amount: entry.creditsDelta })),
  ];
  return activity.filter((entry) => !Number.isNaN(Date.parse(entry.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, limit));
}
