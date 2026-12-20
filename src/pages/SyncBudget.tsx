import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Wallet,
  IndianRupee,
  TrendingUp,
  CalendarDays,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Truck,
  Ticket,
  ShoppingBag,
  PiggyBank,
  ArrowRight,
  Save,
  BarChart3,
  Target,
} from "lucide-react";

import {
  getBudgetAnalysis,
  saveBudgetSettings,
} from "../services/smartApi";

import type {
  BudgetResponse,
} from "../services/smartApi";

const DEMO_STUDENTS = [1, 2, 3, 4, 5, 6];

const panel =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function SyncBudget() {
  const [studentId, setStudentId] =
    useState(6);

  const [budget, setBudget] =
    useState<BudgetResponse | null>(null);

  const [monthlyLimit, setMonthlyLimit] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const currentBudget =
    budget?.student_id === studentId
      ? budget
      : null;

  const numericLimit = Number(monthlyLimit);

  const validLimit =
    /^\d+(\.\d{1,2})?$/.test(monthlyLimit) &&
    Number.isFinite(numericLimit) &&
    numericLimit > 0 &&
    numericLimit <= 100000;

  const utilization =
    currentBudget?.budget_utilization || 0;

  const status =
    currentBudget?.status || "on_track";

  const statusLabel =
    status === "over_budget"
      ? "Budget Limit Reached"
      : status === "at_risk"
        ? "At Risk"
        : "On Track";

  const statusClass =
    status === "over_budget"
      ? "border-red-200 bg-red-50 text-red-700"
      : status === "at_risk"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-emerald-200 bg-emerald-50 text-emerald-700";

  const progressClass =
    status === "over_budget"
      ? "bg-red-500"
      : status === "at_risk"
        ? "bg-amber-500"
        : "bg-emerald-500";

  const dailySpending =
    currentBudget?.daily_spending || [];

  const maxDailySpending = Math.max(
    1,
    ...dailySpending.map(
      (entry) => entry.amount
    )
  );

  useEffect(() => {
    let cancelled = false;

    async function loadBudget() {
      setLoading(true);
      setError("");

      try {
        const response =
          await getBudgetAnalysis(studentId);

        if (cancelled) return;

        setBudget(response);

        setMonthlyLimit(
          String(response.monthly_budget)
        );
      } catch (error) {
        if (!cancelled) {
          setBudget(null);
          setError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBudget();

    return () => {
      cancelled = true;
    };
  }, [studentId, refreshKey]);

  async function handleSaveBudget() {
    if (
      !validLimit ||
      saving ||
      loading
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response =
        await saveBudgetSettings(
          studentId,
          numericLimit
        );

      setSuccess(
        response.message ||
          "Monthly budget saved successfully."
      );

      setRefreshKey(
        (previous) => previous + 1
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      {/* Header */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <PiggyBank size={14} />

            Intelligent Budget Management
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncBudget
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Eat smarter. Spend better.
            Stay within your budget.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || saving}
          onClick={() =>
            setRefreshKey(
              (previous) => previous + 1
            )
          }
          className={secondaryButton}
        >
          <RefreshCw
            size={16}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh Analysis
        </button>
      </header>

      {/* Demo student */}

      <section className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-900">
            CampusSync Demo Environment
          </p>

          <p className="mt-1 text-xs text-orange-700">
            Switch students to explore independent
            monthly budgets and spending patterns.
          </p>
        </div>

        <select
          aria-label="Demo student"
          value={studentId}
          disabled={loading || saving}
          onChange={(event) => {
            setStudentId(
              Number(event.target.value)
            );

            setBudget(null);
            setMonthlyLimit("");
            setSuccess("");
            setError("");
            setLoading(true);
          }}
          className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-medium text-orange-900 outline-none"
        >
          {DEMO_STUDENTS.map((id) => (
            <option key={id} value={id}>
              Demo Student #{id}
            </option>
          ))}
        </select>
      </section>

      {/* Messages */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          {success}
        </div>
      )}

      {/* Budget settings */}

      <section className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Target
                size={21}
                className="text-orange-500"
              />

              Set Your Monthly Budget
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Set a spending limit that works
              for your student lifestyle.
            </p>
          </div>

          {currentBudget && (
            <span className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
              <CalendarDays size={14} />

              {currentBudget.month}
            </span>
          )}
        </div>

        <form
          className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();

            void handleSaveBudget();
          }}
        >
          <div className="flex-1">
            <label
              htmlFor="monthly-budget"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Monthly Food Budget (₹)
            </label>

            <div className="relative">
              <IndianRupee
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500"
              />

              <input
                id="monthly-budget"
                type="number"
                min="1"
                max="100000"
                step="0.01"
                value={monthlyLimit}
                disabled={loading || saving}
                onChange={(event) => {
                  setMonthlyLimit(
                    event.target.value
                  );

                  setSuccess("");
                }}
                placeholder="3000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={
              !validLimit ||
              saving ||
              loading
            }
            className={primaryButton}
          >
            <Save size={18} />

            {saving
              ? "Saving Budget..."
              : "Save Monthly Budget"}
          </button>
        </form>

        <p className="mt-3 text-xs text-slate-400">
          Your budget is saved separately for
          each calendar month. Previous months
          are preserved in the database.
        </p>
      </section>

      {loading ? (
        <div className={`${panel} text-center text-sm text-slate-500`}>
          Analysing your monthly spending...
        </div>
      ) : currentBudget ? (
        <>
          {/* Budget overview */}

          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Monthly Budget Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {currentBudget.month}
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${statusClass}`}
              >
                {status === "on_track" ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <AlertTriangle size={15} />
                )}

                {statusLabel}
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">
                  Monthly Budget
                </p>

                <p className="mt-3 text-2xl font-bold text-slate-900">
                  {money(
                    currentBudget.monthly_budget
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-orange-50 p-5">
                <p className="text-sm text-orange-700">
                  Total Spending
                </p>

                <p className="mt-3 text-2xl font-bold text-orange-700">
                  {money(
                    currentBudget.total_spending
                  )}
                </p>
              </div>

              <div
                className={`rounded-xl p-5 ${
                  currentBudget.remaining_budget >= 0
                    ? "bg-emerald-50"
                    : "bg-red-50"
                }`}
              >
                <p className="text-sm text-slate-600">
                  Remaining Budget
                </p>

                <p
                  className={`mt-3 text-2xl font-bold ${
                    currentBudget.remaining_budget >= 0
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {money(
                    currentBudget.remaining_budget
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-600">
                  Budget Utilization
                </span>

                <span className="font-bold text-slate-900">
                  {utilization.toFixed(2)}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Budget utilization"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  Math.min(
                    100,
                    Math.max(0, utilization)
                  )
                }
                className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className={`h-full rounded-full transition-all ${progressClass}`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, utilization)
                    )}%`,
                  }}
                />
              </div>

              <div className="mt-3 flex justify-between text-xs text-slate-500">
                <span>
                  {money(
                    currentBudget.total_spending
                  )}{" "}
                  spent
                </span>

                <span>
                  {currentBudget.days_remaining}
                  {" "}days remaining
                </span>
              </div>
            </div>
          </section>

          {/* Forecast metrics */}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={panel}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Projected Month-End Spend
                </p>

                <TrendingUp
                  size={21}
                  className="text-orange-500"
                />
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {money(
                  currentBudget.projected_month_end_spending
                )}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Based on current spending rate
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Average Daily Spend
                </p>

                <CalendarDays
                  size={21}
                  className="text-sky-500"
                />
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {money(
                  currentBudget.average_daily_spending
                )}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Average across elapsed days
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Recommended Daily Limit
                </p>

                <Target
                  size={21}
                  className="text-orange-500"
                />
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {money(
                  currentBudget.recommended_daily_limit
                )}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Suggested remaining daily allowance
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Total Order Savings
                </p>

                <PiggyBank
                  size={21}
                  className="text-emerald-600"
                />
              </div>

              <p className="mt-3 text-2xl font-bold text-emerald-700">
                {money(
                  currentBudget.total_savings
                )}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Pooling and collective discounts
              </p>
            </div>
          </section>

          {/* Spending breakdown */}

          <section className="grid items-start gap-5 lg:grid-cols-2">
            <div className={panel}>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Wallet
                  size={21}
                  className="text-orange-500"
                />

                Spending Breakdown
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Recorded order payments and
                subscription purchases.
              </p>

              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                  <div className="rounded-xl bg-orange-100 p-3 text-orange-600">
                    <ShoppingBag size={22} />
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Order Cash Spending
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      After redeemed credits,
                      including delivery
                    </p>
                  </div>

                  <p className="font-bold text-slate-900">
                    {money(
                      currentBudget.order_cash_spending
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                  <div className="rounded-xl bg-sky-100 p-3 text-sky-600">
                    <Ticket size={22} />
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Subscription Spending
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      SyncPass purchases this month
                    </p>
                  </div>

                  <p className="font-bold text-slate-900">
                    {money(
                      currentBudget.subscription_spending
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="font-semibold text-slate-900">
                    Total Spending
                  </span>

                  <span className="text-xl font-bold text-slate-900">
                    {money(
                      currentBudget.total_spending
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50 p-4">
                  <Truck
                    size={23}
                    className="shrink-0 text-orange-500"
                  />

                  <div className="flex-1">
                    <p className="text-sm font-semibold text-orange-900">
                      Delivery Spending
                    </p>

                    <p className="mt-1 text-xs text-orange-700">
                      Already included in order
                      cash spending
                    </p>
                  </div>

                  <p className="font-bold text-orange-800">
                    {money(
                      currentBudget.delivery_spending
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Intelligent recommendations */}

            <div className="rounded-2xl border border-orange-100 bg-orange-50 p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold text-orange-900">
                <Sparkles size={21} />

                Intelligent Recommendations
              </h2>

              <p className="mt-2 text-sm text-orange-700">
                Suggestions generated from your
                actual spending analysis.
              </p>

              <div className="mt-5 space-y-3">
                {currentBudget.recommendations.length === 0 ? (
                  <div className="rounded-xl bg-white p-4 text-sm text-slate-500">
                    No additional recommendations
                    currently available.
                  </div>
                ) : (
                  currentBudget.recommendations.map(
                    (recommendation, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3 rounded-xl bg-white p-4"
                      >
                        <div className="rounded-lg bg-orange-100 p-2 text-orange-600">
                          <Sparkles size={17} />
                        </div>

                        <p className="text-sm leading-6 text-slate-700">
                          {recommendation}
                        </p>
                      </div>
                    )
                  )
                )}
              </div>

              <div className="mt-5 space-y-3">
                <Link
                  to="/syncsmart"
                  className={`${primaryButton} w-full`}
                >
                  <Sparkles size={17} />

                  Compare with SyncSmart

                  <ArrowRight size={16} />
                </Link>

                <Link
                  to="/synccircles"
                  className={`${secondaryButton} w-full`}
                >
                  Explore Pooled Deliveries

                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </section>

          {/* Daily spending visualization */}

          <section className={panel}>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <BarChart3
                size={21}
                className="text-orange-500"
              />

              Daily Spending Activity
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Recorded order cash payments and
              subscription purchases by date.
            </p>

            {dailySpending.length === 0 ? (
              <div className="mt-6 rounded-xl bg-slate-50 p-8 text-center">
                <BarChart3
                  size={32}
                  className="mx-auto text-slate-400"
                />

                <p className="mt-3 font-semibold text-slate-700">
                  No spending recorded this month
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Your activity will appear
                  after confirmed orders or
                  subscription purchases.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {dailySpending.map((entry) => (
                  <div
                    key={entry.date}
                    className="grid grid-cols-[65px_1fr_95px] items-center gap-3"
                  >
                    <span className="text-xs font-medium text-slate-500">
                      {formatDate(entry.date)}
                    </span>

                    <div className="h-7 overflow-hidden rounded-lg bg-slate-100">
                      <div
                        className="h-full rounded-lg bg-orange-500 transition-all"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              (entry.amount /
                                maxDailySpending) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="text-right text-sm font-semibold text-slate-900">
                      {money(entry.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Methodology */}

          <section className={panel}>
            <h2 className="font-bold text-slate-900">
              How SyncBudget Calculates Your Spending
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Total Spending
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Order cash payments +
                  subscription purchases
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Remaining Budget
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Monthly budget − total spending
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Month-End Forecast
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Average daily spending ×
                  days in month
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Daily Allowance
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Positive remaining budget ÷
                  remaining days
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Forecasts are linear estimates,
              not guaranteed future spending.
              Only recorded CampusSync activity
              is included. Prepaid meal credits
              are not counted as new cash spending
              when redeemed.
            </p>
          </section>
        </>
      ) : (
        <div className={`${panel} text-center text-sm text-slate-500`}>
          Budget analysis unavailable.
          Try refreshing the page.
        </div>
      )}

      <footer className="text-center text-xs text-slate-400">
        CampusSync Prototype · SyncBudget ·
        Persistent Monthly Budgets
      </footer>
    </div>
  );
}

export default SyncBudget;