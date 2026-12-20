import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  Wallet,
  Ticket,
  Clock3,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  ShoppingBag,
  ArrowRight,
  History,
  CalendarDays,
  Sparkles,
  CreditCard,
} from "lucide-react";

import {
  getWallet,
  redeemCredits,
} from "../services/subscriptionApi";

import type {
  WalletResponse,
  RedemptionResponse,
} from "../services/subscriptionApi";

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

function formatCredits(value: number) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString(
    "en-IN",
    {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function SyncCredits() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const requestedStudent = Number(
    searchParams.get("student_id") || 6
  );

  const studentId = DEMO_STUDENTS.includes(
    requestedStudent
  )
    ? requestedStudent
    : 6;

  const [wallet, setWallet] =
    useState<WalletResponse | null>(null);

  const [orderId, setOrderId] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [error, setError] =
    useState("");

  const [receipt, setReceipt] =
    useState<RedemptionResponse | null>(
      null
    );

  const [filter, setFilter] = useState<
    "all" | "purchase" | "redemption"
  >("all");

  const currentWallet =
    wallet?.student_id === studentId
      ? wallet
      : null;

  const balance =
    currentWallet?.total_available_credits ||
    0;

  const activeSubscriptions =
    currentWallet?.active_subscriptions ||
    [];

  const transactions =
    currentWallet?.transactions || [];

  const totalPurchased = transactions
    .filter(
      (transaction) =>
        transaction.type === "purchase"
    )
    .reduce(
      (total, transaction) =>
        total + transaction.amount,
      0
    );

  const totalRedeemed = transactions
    .filter(
      (transaction) =>
        transaction.type === "redemption"
    )
    .reduce(
      (total, transaction) =>
        total + Math.abs(transaction.amount),
      0
    );

  const filteredTransactions =
    transactions.filter(
      (transaction) =>
        filter === "all" ||
        transaction.type === filter
    );

  const nextExpiry = [...activeSubscriptions]
    .filter(
      (subscription) =>
        subscription.available_credits > 0
    )
    .sort((a, b) =>
      a.expiry_date.localeCompare(
        b.expiry_date
      )
    )[0];

  const numericOrderId = Number(orderId);

  const validOrderId =
    /^\d+$/.test(orderId) &&
    Number.isSafeInteger(numericOrderId) &&
    numericOrderId > 0;

  const canRedeem =
    !loading &&
    !busy &&
    currentWallet !== null &&
    balance > 0 &&
    validOrderId;

  useEffect(() => {
    let cancelled = false;

    async function loadWallet() {
      setLoading(true);
      setError("");

      try {
        const response =
          await getWallet(studentId);

        if (!cancelled) {
          setWallet(response);
        }
      } catch (error) {
        if (!cancelled) {
          setWallet(null);
          setError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadWallet();

    return () => {
      cancelled = true;
    };
  }, [studentId, refreshKey]);

  useEffect(() => {
    setOrderId("");
    setReceipt(null);
    setFilter("all");
  }, [studentId]);

  async function handleRedeem() {
    if (!canRedeem) return;

    const approved = window.confirm(
      `Redeem available credits for Order #${numericOrderId}?\n\n` +
        `Student: #${studentId}\n` +
        `Available credits: ${formatCredits(balance)}\n\n` +
        "Credits will cover eligible food costs only. Delivery charges remain payable."
    );

    if (!approved) return;

    setBusy(true);
    setError("");
    setReceipt(null);

    try {
      const response = await redeemCredits(
        studentId,
        numericOrderId
      );

      setReceipt(response);
      setOrderId("");

      setRefreshKey(
        (previous) => previous + 1
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      {/* Header */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Wallet size={14} />

            Intelligent Meal Wallet
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncCredits
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Your meal credits.
            Your choice of food.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || busy}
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

          Refresh Wallet
        </button>
      </header>

      {/* Demo student */}

      <section className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-900">
            CampusSync Demo Environment
          </p>

          <p className="mt-1 text-xs text-orange-700">
            Credits are maintained in the
            backend ledger. No real payments
            are processed.
          </p>
        </div>

        <select
          aria-label="Demo student"
          value={studentId}
          disabled={loading || busy}
          onChange={(event) => {
            setWallet(null);
            setLoading(true);
            setError("");
            setReceipt(null);

            setSearchParams({
              student_id: event.target.value,
            });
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

      {/* Error */}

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

      {/* Main wallet */}

      <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 p-7 text-white shadow-sm">
          <div className="absolute -right-10 -top-10 size-44 rounded-full bg-white/10" />

          <div className="absolute -bottom-16 right-16 size-40 rounded-full bg-white/10" />

          <div className="relative">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-white/20 p-3">
                <Wallet size={26} />
              </div>

              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">
                CampusSync Wallet
              </span>
            </div>

            <p className="mt-7 text-sm text-orange-100">
              Available Meal Credits
            </p>

            <p className="mt-2 text-4xl font-bold sm:text-5xl">
              {loading || !currentWallet
                ? "—"
                : formatCredits(balance)}
            </p>

            <p className="mt-3 text-sm text-orange-100">
              Equivalent food value:{" "}
              {loading || !currentWallet
                ? "—"
                : money(balance)}
            </p>

            <div className="mt-6 border-t border-white/20 pt-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-orange-100">
                    Wallet Holder
                  </p>

                  <p className="mt-1 font-semibold">
                    Demo Student #{studentId}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-orange-100">
                    Active Passes
                  </p>

                  <p className="mt-1 font-semibold">
                    {loading || !currentWallet
                      ? "—"
                      : activeSubscriptions.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={panel}>
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <Sparkles
              size={20}
              className="text-orange-500"
            />

            Smart Credit Utilization
          </h2>

          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4">
              <ShieldCheck
                size={21}
                className="shrink-0 text-emerald-600"
              />

              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  Transactional Credit Ledger
                </p>

                <p className="mt-1 text-xs leading-5 text-emerald-700">
                  All credit purchases and
                  redemptions are recorded
                  in the database.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-orange-50 p-4">
              <Clock3
                size={21}
                className="shrink-0 text-orange-500"
              />

              <div>
                <p className="text-sm font-semibold text-orange-800">
                  Earliest Expiry First
                </p>

                <p className="mt-1 text-xs leading-5 text-orange-700">
                  Credits expiring sooner
                  are automatically redeemed
                  before other credits.
                </p>
              </div>
            </div>

            <Link
              to="/syncpass"
              className={`${secondaryButton} w-full`}
            >
              <Ticket size={17} />

              Explore Meal Passes

              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics */}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Credits Allocated
            </p>

            <ArrowDownLeft
              size={21}
              className="text-emerald-600"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {loading || !currentWallet
              ? "—"
              : formatCredits(totalPurchased)}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            From currently active passes
          </p>
        </div>

        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Credits Redeemed
            </p>

            <ArrowUpRight
              size={21}
              className="text-orange-500"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading || !currentWallet
              ? "—"
              : formatCredits(totalRedeemed)}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            From currently active passes
          </p>
        </div>

        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Next Credit Expiry
            </p>

            <CalendarDays
              size={21}
              className="text-sky-500"
            />
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {loading || !currentWallet
              ? "—"
              : nextExpiry
                ? formatDate(
                    nextExpiry.expiry_date
                  )
                : "No upcoming expiry"}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            {nextExpiry
              ? nextExpiry.plan_name
              : "No positive active balance"}
          </p>
        </div>
      </section>

      {/* Redemption */}

      <section className="grid items-start gap-5 lg:grid-cols-2">
        <div className={panel}>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <CreditCard
              size={21}
              className="text-orange-500"
            />

            Redeem Meal Credits
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Apply your available meal credits
            to a confirmed order from an
            eligible restaurant.
          </p>

          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();

              void handleRedeem();
            }}
          >
            <div>
              <label
                htmlFor="redemption-order-id"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Confirmed Order ID
              </label>

              <input
                id="redemption-order-id"
                type="text"
                inputMode="numeric"
                value={orderId}
                disabled={loading || busy}
                onChange={(event) =>
                  setOrderId(
                    event.target.value
                  )
                }
                placeholder="Enter order ID"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:opacity-50"
              />

              <p className="mt-2 text-xs text-slate-400">
                Use the order ID from your
                individual or finalized pooled
                order receipt.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  Available credits
                </span>

                <span className="font-bold text-slate-900">
                  {loading || !currentWallet
                    ? "—"
                    : formatCredits(balance)}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  Redemption priority
                </span>

                <span className="font-medium text-slate-700">
                  Earliest expiry
                </span>
              </div>
            </div>

            {currentWallet &&
              balance <= 0 &&
              !loading && (
                <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  No available meal credits.
                  Activate a SyncPass to
                  add credits to your wallet.
                </div>
              )}

            <button
              type="submit"
              disabled={!canRedeem}
              className={`${primaryButton} w-full`}
            >
              <Wallet size={18} />

              {busy
                ? "Redeeming Credits..."
                : "Redeem Credits"}

              <ArrowRight size={16} />
            </button>
          </form>

          <p className="mt-4 text-xs leading-5 text-slate-400">
            Credits cover eligible food costs.
            Delivery charges are not covered.
            Duplicate redemption is prevented
            by the backend.
          </p>
        </div>

        {/* Redemption conditions */}

        <div className="rounded-2xl border border-orange-100 bg-orange-50 p-5">
          <h2 className="flex items-center gap-2 font-bold text-orange-900">
            <ShieldCheck size={21} />

            Redemption Requirements
          </h2>

          <div className="mt-5 space-y-4">
            {[
              "The order must belong to the selected student.",
              "The order must already be confirmed.",
              "The restaurant must accept SyncPass.",
              "The student must have valid meal credits.",
              "Credits must not have been redeemed previously for this order.",
            ].map((condition, index) => (
              <div
                key={index}
                className="flex items-start gap-3"
              >
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />

                <p className="text-sm leading-6 text-slate-600">
                  {condition}
                </p>
              </div>
            ))}
          </div>

          <Link
            to="/synccircles"
            className={`${secondaryButton} mt-5 w-full`}
          >
            <ShoppingBag size={17} />

            Place a Food Order

            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Redemption receipt */}

      {receipt && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <CheckCircle2 size={26} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Credits Redeemed Successfully
              </h2>

              <p className="mt-1 text-sm text-emerald-700">
                Order #{receipt.order_id}
                {" · Student #"}
                {receipt.student_id}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Original Order Total
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {money(receipt.order_total)}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs text-emerald-700">
                Credits Redeemed
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {formatCredits(
                  receipt.credits_redeemed
                )}
              </p>
            </div>

            <div className="rounded-xl bg-orange-50 p-4">
              <p className="text-xs text-orange-700">
                Remaining Cash Payable
              </p>

              <p className="mt-2 text-2xl font-bold text-orange-700">
                {money(receipt.cash_payable)}
              </p>
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Payment status:{" "}
            {receipt.payment_status}
            {" · Credits recorded in ledger"}
          </p>
        </section>
      )}

      {/* Active subscriptions */}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Active Credit Sources
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Individual credit balances and
            expiry dates for each active pass.
          </p>
        </div>

        {loading ? (
          <div className={panel}>
            <p className="text-sm text-slate-500">
              Loading active credit sources...
            </p>
          </div>
        ) : activeSubscriptions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Ticket
              size={32}
              className="mx-auto text-orange-500"
            />

            <h3 className="mt-3 font-semibold text-slate-900">
              No active credit sources
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Purchase a SyncPass to receive
              meal credits.
            </p>

            <Link
              to="/syncpass"
              className={`${primaryButton} mt-4`}
            >
              Explore SyncPass
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activeSubscriptions.map(
              (subscription) => (
                <article
                  key={
                    subscription.subscription_id
                  }
                  className={panel}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="rounded-xl bg-orange-50 p-3 text-orange-500">
                      <Ticket size={22} />
                    </div>

                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      Active
                    </span>
                  </div>

                  <h3 className="mt-4 font-bold text-slate-900">
                    {subscription.plan_name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Subscription #
                    {subscription.subscription_id}
                  </p>

                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Available Credits
                    </p>

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {formatCredits(
                        subscription.available_credits
                      )}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                    <CalendarDays
                      size={15}
                      className="text-orange-500"
                    />

                    Expires{" "}
                    {formatDate(
                      subscription.expiry_date
                    )}
                  </div>

                  {nextExpiry?.subscription_id ===
                    subscription.subscription_id && (
                    <p className="mt-3 rounded-lg bg-orange-50 p-2 text-xs font-medium text-orange-700">
                      Next redemption priority
                    </p>
                  )}
                </article>
              )
            )}
          </div>
        )}
      </section>

      {/* Transaction history */}

      <section className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <History
                size={21}
                className="text-orange-500"
              />

              Credit Transaction History
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Ledger entries associated with
              currently active subscriptions.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                "all",
                "purchase",
                "redemption",
              ] as const
            ).map((entry) => (
              <button
                key={entry}
                type="button"
                onClick={() =>
                  setFilter(entry)
                }
                className={`rounded-lg px-3 py-2 text-xs font-medium capitalize transition ${
                  filter === entry
                    ? "bg-white text-orange-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {entry === "all"
                  ? "All"
                  : entry === "purchase"
                    ? "Purchases"
                    : "Redemptions"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">
            Loading credit transactions...
          </p>
        ) : filteredTransactions.length === 0 ? (
          <div className="mt-6 rounded-xl bg-slate-50 p-8 text-center">
            <History
              size={28}
              className="mx-auto text-slate-400"
            />

            <p className="mt-3 text-sm text-slate-500">
              No matching credit transactions.
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100">
            {filteredTransactions.map(
              (transaction) => (
                <div
                  key={
                    transaction.transaction_id
                  }
                  className="flex items-start gap-3 py-4"
                >
                  <div
                    className={`rounded-xl p-3 ${
                      transaction.amount > 0
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-orange-50 text-orange-600"
                    }`}
                  >
                    {transaction.amount > 0 ? (
                      <ArrowDownLeft size={21} />
                    ) : (
                      <ArrowUpRight size={21} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">
                      {transaction.description}
                    </p>

                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {transaction.type}
                      {" · Subscription #"}
                      {
                        transaction.subscription_id
                      }
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatTimestamp(
                        transaction.created_at
                      )}
                      {" IST"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`font-bold ${
                        transaction.amount > 0
                          ? "text-emerald-700"
                          : "text-orange-700"
                      }`}
                    >
                      {transaction.amount > 0
                        ? "+"
                        : "−"}

                      {formatCredits(
                        Math.abs(
                          transaction.amount
                        )
                      )}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Credits
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* Wallet information */}

      <section className={panel}>
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <IndianRupee
            size={20}
            className="text-orange-500"
          />

          Understanding Meal Credits
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          One SyncCredit represents ₹1 of
          eligible food value. Credits are
          allocated through SyncPass purchases
          and deducted when redeemed against
          confirmed orders. Available balances
          exclude expired subscriptions.
          Delivery charges remain separately
          payable.
        </p>
      </section>

      <footer className="text-center text-xs text-slate-400">
        CampusSync Prototype · SyncCredits ·
        Backend Credit Ledger · Simulated Payments
      </footer>
    </div>
  );
}

export default SyncCredits;