import type { Budget, Expense } from "../types/finance";

export const DEMO_STUDENT_ID = "student-demo";
export const DEFAULT_MONTHLY_BUDGET_PAISE = 300000;

let demoSequence = 0;
export function createDemoId(prefix: string) {
  demoSequence += 1;
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${demoSequence}`;
  return `${prefix}-${suffix}`;
}

export function monthBounds(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const toDateString = (value: Date) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  return { periodStart: toDateString(new Date(year, month, 1)), periodEnd: toDateString(new Date(year, month + 1, 0)) };
}

export function createInitialFinance(now: Date): { budgets: Budget[]; expenses: Expense[] } {
  const { periodStart, periodEnd } = monthBounds(now);
  const samples: Array<[string, string, Expense["category"], number, Expense["status"], number]> = [
    ["campus-thali", "Campus thali", "meals", 32000, "paid", 0],
    ["breakfast-combo", "Breakfast combo", "meals", 24000, "paid", 1],
    ["paneer-roll", "Paneer roll", "meals", 20000, "pending", 3],
    ["samosa", "Samosa & chutney", "snacks", 15000, "paid", 1],
    ["fruit-bowl", "Fruit bowl", "snacks", 10000, "paid", 4],
    ["cold-coffee", "Cold coffee", "beverages", 9000, "paid", 2],
    ["masala-chai", "Masala chai", "beverages", 5000, "paid", 5],
    ["cutlery", "Reusable cutlery", "other", 10000, "paid", 6],
  ];
  return {
    budgets: [{ id: `budget-${periodStart}`, studentId: DEMO_STUDENT_ID, periodStart, periodEnd, limitPaise: DEFAULT_MONTHLY_BUDGET_PAISE, currency: "INR" }],
    expenses: samples.map(([id, description, category, amountPaise, status, daysAgo]) => {
      const occurred = new Date(now);
      occurred.setDate(occurred.getDate() - daysAgo);
      return { id: `expense-demo-${id}`, studentId: DEMO_STUDENT_ID, description, category, amountPaise, status, occurredAt: occurred.toISOString(), orderId: null, currency: "INR" };
    }),
  };
}
