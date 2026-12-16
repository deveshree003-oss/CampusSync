import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDownRight,
  CalendarDays,
  Check,
  Clock3,
  Coffee,
  Cookie,
  MoreHorizontal,
  Pencil,
  Plus,
  TrendingUp,
  Utensils,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";

type Category = "Meals" | "Snacks" | "Beverages" | "Other expenses";
type PaymentStatus = "Paid" | "Pending";
type DialogType = "budget" | "expense" | null;

type Transaction = {
  id: number;
  item: string;
  category: Category;
  date: Date;
  amount: number;
  status: PaymentStatus;
};

const initialBudget = 3000;
const categories: Category[] = ["Meals", "Snacks", "Beverages", "Other expenses"];

function isCategory(value: string): value is Category {
  return categories.some((category) => category === value);
}

const categoryStyles: Record<
  Category,
  { icon: LucideIcon; color: string; track: string }
> = {
  Meals: {
    icon: Utensils,
    color: "bg-orange-100 text-orange-600",
    track: "bg-orange-500",
  },
  Snacks: {
    icon: Cookie,
    color: "bg-amber-100 text-amber-700",
    track: "bg-amber-500",
  },
  Beverages: {
    icon: Coffee,
    color: "bg-sky-100 text-sky-700",
    track: "bg-sky-500",
  },
  "Other expenses": {
    icon: MoreHorizontal,
    color: "bg-violet-100 text-violet-700",
    track: "bg-violet-500",
  },
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function createInitialTransactions(): Transaction[] {
  const now = new Date();
  const dateFor = (daysAgo: number) =>
    new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

  return [
    { id: 1, item: "Campus thali", category: "Meals", date: dateFor(0), amount: 320, status: "Paid" },
    { id: 2, item: "Breakfast combo", category: "Meals", date: dateFor(1), amount: 240, status: "Paid" },
    { id: 3, item: "Paneer roll", category: "Meals", date: dateFor(3), amount: 200, status: "Pending" },
    { id: 4, item: "Samosa & chutney", category: "Snacks", date: dateFor(1), amount: 150, status: "Paid" },
    { id: 5, item: "Fruit bowl", category: "Snacks", date: dateFor(4), amount: 100, status: "Paid" },
    { id: 6, item: "Cold coffee", category: "Beverages", date: dateFor(2), amount: 90, status: "Paid" },
    { id: 7, item: "Masala chai", category: "Beverages", date: dateFor(5), amount: 50, status: "Paid" },
    { id: 8, item: "Reusable cutlery", category: "Other expenses", date: dateFor(6), amount: 100, status: "Paid" },
  ];
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function OverviewCard({
  title,
  value,
  note,
  icon: Icon,
  tone,
  onEdit,
}: {
  title: string;
  value: string;
  note: string;
  icon: LucideIcon;
  tone: string;
  onEdit?: () => void;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className={`rounded-xl p-3 ${tone}`}>
          <Icon size={21} aria-hidden="true" />
        </div>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-orange-50 hover:text-orange-600"
          >
            <Pencil size={14} aria-hidden="true" />
            Edit
          </button>
        )}
      </div>
      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </article>
  );
}

function SyncBudget() {
  const [currentDate] = useState(() => new Date());
  const [monthlyBudget, setMonthlyBudget] = useState(initialBudget);
  const [transactions, setTransactions] = useState<Transaction[]>(
    createInitialTransactions,
  );
  const [dialog, setDialog] = useState<DialogType>(null);
  const [formError, setFormError] = useState("");

  const spending = transactions.reduce<{
    total: number;
    byCategory: Record<Category, number>;
  }>(
    (summary, transaction) => {
      summary.total += transaction.amount;
      summary.byCategory[transaction.category] += transaction.amount;
      return summary;
    },
    {
      total: 0,
      byCategory: {
        Meals: 0,
        Snacks: 0,
        Beverages: 0,
        "Other expenses": 0,
      },
    },
  );
  const totalSpent = spending.total;
  const remainingBalance = monthlyBudget - totalSpent;
  const utilization = monthlyBudget > 0 ? totalSpent / monthlyBudget : 0;
  const utilizationPercent = utilization * 100;
  const progressWidth = Math.min(100, Math.max(0, utilizationPercent));
  const isOverBudget = utilization > 1;
  const isNearLimit = utilization > 0.8 && !isOverBudget;
  const isAtLimit = utilization === 1;
  const currentMonth = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(currentDate);

  function openDialog(type: Exclude<DialogType, null>) {
    setFormError("");
    setDialog(type);
  }

  function closeDialog() {
    setDialog(null);
    setFormError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (dialog === "budget") {
      const budgetValue = String(formData.get("budget") ?? "").trim();
      const newBudget = Number(budgetValue);
      if (!budgetValue || !Number.isSafeInteger(newBudget) || newBudget <= 0) {
        setFormError("Enter a whole-number budget greater than ₹0.");
        return;
      }

      setMonthlyBudget(newBudget);
      closeDialog();
      return;
    }

    if (dialog !== "expense") return;

    const item = String(formData.get("item") ?? "").trim();
    const categoryValue = String(formData.get("category") ?? "");
    const amountValue = String(formData.get("amount") ?? "").trim();
    const amount = Number(amountValue);
    const statusValue = String(formData.get("status") ?? "");

    if (!item || !isCategory(categoryValue)) {
      setFormError("Enter an item name and choose a category.");
      return;
    }
    if (!amountValue || !Number.isSafeInteger(amount) || amount <= 0) {
      setFormError("Enter a whole-number expense amount greater than ₹0.");
      return;
    }
    if (statusValue !== "Paid" && statusValue !== "Pending") {
      setFormError("Choose a valid payment status.");
      return;
    }

    setTransactions((current) => [
      {
        id: current.reduce(
          (highestId, transaction) => Math.max(highestId, transaction.id),
          0,
        ) + 1,
        item,
        category: categoryValue,
        date: new Date(),
        amount,
        status: statusValue,
      },
      ...current,
    ]);
    closeDialog();
  }

  const overviewCards = [
    {
      title: "Monthly Budget",
      value: formatCurrency(monthlyBudget),
      note: "Your spending limit",
      icon: Wallet,
      tone: "bg-orange-100 text-orange-600",
      onEdit: () => openDialog("budget"),
    },
    {
      title: "Total Spent",
      value: formatCurrency(totalSpent),
      note: "Across all categories",
      icon: ArrowDownRight,
      tone: "bg-rose-100 text-rose-600",
    },
    {
      title: "Remaining Balance",
      value: formatCurrency(remainingBalance),
      note: remainingBalance < 0 ? "Over your monthly budget" : "Available this month",
      icon: Wallet,
      tone:
        remainingBalance < 0
          ? "bg-rose-100 text-rose-600"
          : "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Budget Used",
      value: `${Math.round(utilizationPercent)}%`,
      note: "Of your monthly spending limit",
      icon: TrendingUp,
      tone: isOverBudget
        ? "bg-rose-100 text-rose-600"
        : isNearLimit
          ? "bg-amber-100 text-amber-700"
          : "bg-sky-100 text-sky-700",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Your campus food wallet
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncBudget
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage your campus food expenses and budget progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm">
            <CalendarDays size={17} className="text-orange-500" aria-hidden="true" />
            {currentMonth}
          </div>
          <button
            type="button"
            onClick={() => openDialog("expense")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          >
            <Plus size={17} aria-hidden="true" />
            Add expense
          </button>
        </div>
      </header>

      <section
        aria-label="Monthly budget overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {overviewCards.map((card) => (
          <OverviewCard key={card.title} {...card} />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Spending breakdown
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                See where this month&apos;s food budget is going.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {transactions.length} transactions
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {categories.map((category) => {
              const { icon: Icon, color, track } = categoryStyles[category];
              const amount = spending.byCategory[category];
              const share = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;

              return (
                <div key={category}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`rounded-lg p-2 ${color}`}>
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {category}
                        </p>
                        <p className="text-xs text-slate-400">
                          {Math.round(share)}% of spending
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-slate-900">
                      {formatCurrency(amount)}
                    </p>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={`${category} share of spending`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(share)}
                  >
                    <div
                      className={`h-full rounded-full transition-all ${track}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <p className="text-sm font-medium text-slate-500">Total categorized</p>
            <p className="text-base font-bold text-slate-900">
              {formatCurrency(totalSpent)}
            </p>
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Budget progress</h2>
              <p className="mt-1 text-sm text-slate-500">{currentMonth}</p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isOverBudget
                  ? "bg-rose-100 text-rose-700"
                  : isNearLimit
                    ? "bg-amber-100 text-amber-800"
                    : isAtLimit
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isOverBudget
                ? "Budget exceeded"
                : isAtLimit
                  ? "Budget limit reached"
                  : isNearLimit
                    ? "Near budget limit"
                    : "On track"}
            </span>
          </div>

          <div className="mt-7 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Spent so far
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatCurrency(totalSpent)}
              </p>
            </div>
            <p className="pb-1 text-sm text-slate-500">
              of {formatCurrency(monthlyBudget)}
            </p>
          </div>

          <div
            className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Monthly budget used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progressWidth)}
          >
            <div
              className={`h-full rounded-full transition-all ${
                isOverBudget
                  ? "bg-rose-500"
                  : isNearLimit || isAtLimit
                    ? "bg-amber-500"
                    : "bg-orange-500"
              }`}
              style={{ width: `${progressWidth}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-400">
            <span>{Math.round(utilizationPercent)}% used</span>
            <span>{formatCurrency(Math.max(0, remainingBalance))} left</span>
          </div>

          {(isNearLimit || isAtLimit || isOverBudget) && (
            <div
              role="status"
              className={`mt-5 flex gap-3 rounded-xl p-3.5 ${
                isOverBudget
                  ? "bg-rose-50 text-rose-900"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              <TrendingUp
                size={18}
                className={`mt-0.5 shrink-0 ${
                  isOverBudget ? "text-rose-600" : "text-amber-600"
                }`}
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed">
                {isOverBudget
                  ? `You are ${formatCurrency(Math.abs(remainingBalance))} over your monthly budget.`
                  : isAtLimit
                    ? "You have reached your monthly budget limit."
                    : "You’ve used more than 80% of your budget. Keep an eye on upcoming expenses."}
              </p>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Spent</p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {formatCurrency(totalSpent)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Remaining</p>
              <p
                className={`mt-1 text-sm font-bold ${
                  remainingBalance < 0 ? "text-rose-600" : "text-slate-900"
                }`}
              >
                {formatCurrency(remainingBalance)}
              </p>
            </div>
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recent transactions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              A quick look at your latest campus purchases.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openDialog("expense")}
            className="inline-flex w-fit items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
          >
            <Plus size={16} aria-hidden="true" />
            Add expense
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-400">
                <th scope="col" className="px-6 py-3 font-semibold">Item</th>
                <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Amount</th>
                <th scope="col" className="px-6 py-3 text-right font-semibold">Payment status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((transaction) => {
                const { icon: Icon, color } = categoryStyles[transaction.category];
                const isPaid = transaction.status === "Paid";

                return (
                  <tr key={transaction.id} className="transition hover:bg-slate-50/70">
                    <th
                      scope="row"
                      className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-slate-800"
                    >
                      {transaction.item}
                    </th>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                        <span className={`rounded-md p-1.5 ${color}`}>
                          <Icon size={14} aria-hidden="true" />
                        </span>
                        {transaction.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                      {formatDate(transaction.date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-slate-800">
                      {formatCurrency(transaction.amount)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isPaid ? (
                          <Check size={13} aria-hidden="true" />
                        ) : (
                          <Clock3 size={13} aria-hidden="true" />
                        )}
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-400">
            Showing {transactions.length} transactions
          </p>
          <p className="text-sm font-semibold text-slate-700">
            Total: {formatCurrency(totalSpent)}
          </p>
        </div>
      </section>

      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-dialog-title"
            aria-describedby="budget-dialog-description"
            className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="budget-dialog-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {dialog === "budget" ? "Edit monthly budget" : "Add an expense"}
                </h2>
                <p
                  id="budget-dialog-description"
                  className="mt-1 text-sm text-slate-500"
                >
                  {dialog === "budget"
                    ? "Set a spending limit that works for you."
                    : "Add a campus purchase to this month’s spending."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {dialog === "budget" ? (
                <label className="block text-sm font-semibold text-slate-700">
                  Monthly budget
                  <div className="relative mt-2">
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                      ₹
                    </span>
                    <input
                      autoFocus
                      required
                      min="1"
                      step="1"
                      type="number"
                      name="budget"
                      defaultValue={monthlyBudget}
                      className="w-full rounded-xl border border-slate-200 py-3 pl-8 pr-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                </label>
              ) : (
                <>
                  <label className="block text-sm font-semibold text-slate-700">
                    Item name
                    <input
                      autoFocus
                      required
                      maxLength={60}
                      name="item"
                      placeholder="e.g. Veg sandwich"
                      className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                    />
                  </label>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold text-slate-700">
                      Category
                      <select
                        name="category"
                        defaultValue="Meals"
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                      >
                        {categories.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">
                      Amount
                      <div className="relative mt-2">
                        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                          ₹
                        </span>
                        <input
                          required
                          min="1"
                          step="1"
                          type="number"
                          name="amount"
                          placeholder="0"
                          className="w-full rounded-xl border border-slate-200 py-3 pl-8 pr-3 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                        />
                      </div>
                    </label>
                  </div>
                  <label className="block text-sm font-semibold text-slate-700">
                    Payment status
                    <select
                      name="status"
                      defaultValue="Paid"
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                    >
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </label>
                </>
              )}

              {formError && (
                <p role="alert" className="text-sm font-medium text-rose-600">
                  {formError}
                </p>
              )}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                >
                  {dialog === "budget" ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      Save budget
                    </>
                  ) : (
                    <>
                      <Plus size={16} aria-hidden="true" />
                      Add expense
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default SyncBudget;
