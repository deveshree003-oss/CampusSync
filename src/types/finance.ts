import type { Currency, IsoDate, IsoTimestamp, Paise } from "./commerce";

export type ExpenseCategory = "meals" | "snacks" | "beverages" | "other";
export type ExpenseStatus = "pending" | "paid" | "cancelled";

export interface Budget {
  id: string;
  studentId: string;
  periodStart: IsoDate;
  periodEnd: IsoDate;
  limitPaise: Paise;
  currency: Currency;
}

export interface Expense {
  id: string;
  studentId: string;
  description: string;
  category: ExpenseCategory;
  status: ExpenseStatus;
  amountPaise: Paise;
  currency: Currency;
  occurredAt: IsoTimestamp;
  orderId: string | null; // Null for expenses entered independently of an order.
}
