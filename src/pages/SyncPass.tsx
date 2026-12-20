import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Ticket,
  Wallet,
  CalendarDays,
  Utensils,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Clock3,
  IndianRupee,
  Gift,
  Zap,
  Store,
  CreditCard,
} from "lucide-react";

import {
  getMealPlans,
  getSubscriptions,
  getWallet,
  purchaseSubscription,
} from "../services/subscriptionApi";

import type {
  MealPlan,
  RestaurantPartner,
  Subscription,
  PurchaseResponse,
} from "../services/subscriptionApi";

const CAMPUS_ID = 1;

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

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function PlanCard({
  plan,
  featured,
  alreadyActive,
  busy,
  onPurchase,
}: {
  plan: MealPlan;
  featured: boolean;
  alreadyActive: boolean;
  busy: boolean;
  onPurchase: (plan: MealPlan) => void;
}) {
  return (
    <article
      className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${
        featured
          ? "border-orange-400 ring-1 ring-orange-200"
          : "border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
          <Ticket size={24} />
        </div>

        {featured && (
          <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
            Highest Bonus Rate
          </span>
        )}
      </div>

      <h3 className="mt-5 text-xl font-bold text-slate-900">
        {plan.name}
      </h3>

      <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
        {plan.description ||
          "Flexible campus meal subscription."}
      </p>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="text-3xl font-bold text-slate-900">
          {money(plan.price)}
        </span>

        <span className="text-sm text-slate-500">
          / {plan.validity_days} days
        </span>
      </div>

      <div className="mt-5 rounded-xl bg-orange-50 p-4">
        <p className="text-xs font-medium text-orange-700">
          Total Meal Credits
        </p>

        <p className="mt-2 text-3xl font-bold text-orange-700">
          {formatCredits(plan.total_credits)}
        </p>

        <p className="mt-2 text-xs text-orange-700">
          Equivalent food value:{" "}
          {money(plan.total_credits)}
        </p>
      </div>

      <div className="mt-5 space-y-4 text-sm text-slate-600">
        <div className="flex items-center gap-3">
          <Gift
            size={18}
            className="shrink-0 text-emerald-600"
          />

          <span>
            {formatCredits(plan.bonus_credits)}
            {" "}bonus credits
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Zap
            size={18}
            className="shrink-0 text-emerald-600"
          />

          <span>
            {plan.bonus_percentage.toFixed(2)}
            % additional credit value
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Store
            size={18}
            className="shrink-0 text-orange-500"
          />

          <span>
            {plan.eligible_restaurants}
            {" "}partner restaurants
          </span>
        </div>

        <div className="flex items-center gap-3">
          <CalendarDays
            size={18}
            className="shrink-0 text-orange-500"
          />

          <span>
            Valid for {plan.validity_days} days
          </span>
        </div>

        <div className="flex items-center gap-3">
          <CheckCircle2
            size={18}
            className="shrink-0 text-emerald-600"
          />

          <span>
            Flexible food choices
          </span>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <button
          type="button"
          disabled={busy || alreadyActive}
          onClick={() => onPurchase(plan)}
          className={`${primaryButton} w-full`}
        >
          {alreadyActive ? (
            <>
              <CheckCircle2 size={18} />
              Already Active
            </>
          ) : (
            <>
              <CreditCard size={18} />

              {busy
                ? "Processing..."
                : "Activate Pass"}

              <ArrowRight size={16} />
            </>
          )}
        </button>

        <p className="mt-3 text-center text-xs text-slate-400">
          Simulated subscription payment
        </p>
      </div>
    </article>
  );
}

function SubscriptionCard({
  subscription,
}: {
  subscription: Subscription;
}) {
  const active =
    subscription.status === "active";

  return (
    <article className={panel}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`rounded-xl p-3 ${
              active
                ? "bg-emerald-50 text-emerald-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <Ticket size={22} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              {subscription.plan_name}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Subscription #
              {subscription.subscription_id}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
            active
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {subscription.status}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">
            Remaining Credits
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {formatCredits(
              subscription.remaining_credits
            )}
          </p>

          {!active && (
            <p className="mt-1 text-xs text-slate-400">
              Not spendable
            </p>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">
            Days Remaining
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {subscription.days_remaining}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2 text-xs text-slate-500">
        <div className="flex justify-between">
          <span>Activated</span>

          <span>
            {formatDate(
              subscription.start_date
            )}
          </span>
        </div>

        <div className="flex justify-between">
          <span>Valid until</span>

          <span>
            {formatDate(
              subscription.expiry_date
            )}
          </span>
        </div>
      </div>
    </article>
  );
}

function SyncPass() {
  const [studentId, setStudentId] =
    useState(6);

  const [plans, setPlans] =
    useState<MealPlan[]>([]);

  const [partners, setPartners] =
    useState<RestaurantPartner[]>([]);

  const [subscriptions, setSubscriptions] =
    useState<Subscription[]>([]);

  const [walletBalance, setWalletBalance] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [error, setError] =
    useState("");

  const [receipt, setReceipt] =
    useState<PurchaseResponse | null>(null);

  const activeSubscriptions =
    subscriptions.filter(
      (entry) => entry.status === "active"
    );

  const highestBonusPlan = [...plans].sort(
    (a, b) =>
      b.bonus_percentage -
      a.bonus_percentage
  )[0];

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [
          planData,
          subscriptionData,
          walletData,
        ] = await Promise.all([
          getMealPlans(CAMPUS_ID),
          getSubscriptions(studentId),
          getWallet(studentId),
        ]);

        if (cancelled) return;

        setPlans(
          [...planData.plans].sort(
            (a, b) => a.price - b.price
          )
        );

        setPartners(
          planData.restaurant_partners
        );

        setSubscriptions(
          subscriptionData.subscriptions
        );

        setWalletBalance(
          walletData.total_available_credits
        );
      } catch (error) {
        if (!cancelled) {
          setError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [studentId, refreshKey]);

  async function handlePurchase(
    plan: MealPlan
  ) {
    if (busy || loading) return;

    const approved = window.confirm(
      `Activate ${plan.name} for Demo Student #${studentId}?\n\n` +
        `Price: ${money(plan.price)}\n` +
        `Credits: ${plan.total_credits}\n` +
        `Validity: ${plan.validity_days} days\n\n` +
        "This payment is simulated."
    );

    if (!approved) return;

    setBusy(true);
    setError("");
    setReceipt(null);

    try {
      const response =
        await purchaseSubscription(
          studentId,
          plan.plan_id
        );

      setReceipt(response);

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
            <Ticket size={14} />

            Flexible Meal Subscriptions
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncPass
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            One pass. Multiple restaurants.
            Flexible meals.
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

          Refresh Plans
        </button>
      </header>

      {/* Demo student */}

      <section className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-900">
            CampusSync Demo Environment
          </p>

          <p className="mt-1 text-xs text-orange-700">
            Subscription payments are simulated.
            Switch students to test independent
            meal wallets.
          </p>
        </div>

        <select
          aria-label="Demo student"
          value={studentId}
          disabled={busy || loading}
          onChange={(event) => {
            setStudentId(
              Number(event.target.value)
            );

            setSubscriptions([]);
            setWalletBalance(0);
            setReceipt(null);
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

      {/* Statistics */}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Available Meal Credits
            </p>

            <Wallet
              size={21}
              className="text-orange-500"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-orange-600">
            {loading
              ? "—"
              : formatCredits(walletBalance)}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Spendable food credit balance
          </p>
        </div>

        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Active Passes
            </p>

            <Ticket
              size={21}
              className="text-emerald-600"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading
              ? "—"
              : activeSubscriptions.length}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Current meal subscriptions
          </p>
        </div>

        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Restaurant Partners
            </p>

            <Store
              size={21}
              className="text-sky-500"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : partners.length}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Restaurants accepting SyncPass
          </p>
        </div>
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

      {/* Purchase receipt */}

      {receipt && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <CheckCircle2 size={26} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Subscription Activated
              </h2>

              <p className="mt-1 text-sm text-emerald-700">
                {receipt.plan_name} is now active.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Amount Paid
              </p>

              <p className="mt-2 text-xl font-bold text-slate-900">
                {money(receipt.amount_paid)}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs text-emerald-700">
                Credits Allocated
              </p>

              <p className="mt-2 text-xl font-bold text-emerald-700">
                {formatCredits(
                  receipt.credits_allocated
                )}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Valid Until
              </p>

              <p className="mt-2 text-xl font-bold text-slate-900">
                {formatDate(
                  receipt.expiry_date
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Subscription #
              {receipt.subscription_id}
              {" · Payment: "}
              {receipt.payment_status}
            </p>

            <Link
              to={`/synccredits?student_id=${studentId}`}
              className={primaryButton}
            >
              <Wallet size={17} />

              View SyncCredits Wallet

              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      )}

      {/* Meal plans */}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Choose Your Meal Pass
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Prepay for flexible meal credits
            instead of committing to a fixed menu.
          </p>
        </div>

        {loading ? (
          <div className={`${panel} text-center text-sm text-slate-500`}>
            Loading meal plans...
          </div>
        ) : plans.length === 0 ? (
          <div className={`${panel} text-center text-sm text-slate-500`}>
            No meal plans currently available.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={plan.plan_id}
                plan={plan}
                featured={
                  highestBonusPlan?.plan_id ===
                    plan.plan_id &&
                  plan.bonus_percentage > 0
                }
                alreadyActive={
                  activeSubscriptions.some(
                    (subscription) =>
                      subscription.plan_name ===
                      plan.name
                  )
                }
                busy={busy || loading}
                onPurchase={handlePurchase}
              />
            ))}
          </div>
        )}
      </section>

      {/* Existing subscriptions */}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My Subscriptions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Track your passes and their validity.
            </p>
          </div>

          <Link
            to={`/synccredits?student_id=${studentId}`}
            className={secondaryButton}
          >
            <Wallet size={17} />

            Open Wallet
          </Link>
        </div>

        {loading ? (
          <div className={panel}>
            <p className="text-sm text-slate-500">
              Loading subscriptions...
            </p>
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Ticket
              size={32}
              className="mx-auto text-orange-500"
            />

            <h3 className="mt-3 font-semibold text-slate-900">
              No subscriptions yet
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Activate a meal pass to start
              using flexible meal credits.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {subscriptions.map(
              (subscription) => (
                <SubscriptionCard
                  key={
                    subscription.subscription_id
                  }
                  subscription={subscription}
                />
              )
            )}
          </div>
        )}
      </section>

      {/* Restaurant partners */}

      <section className={panel}>
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Utensils
            size={20}
            className="text-orange-500"
          />

          Participating Restaurants
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Redeem your meal credits at eligible
          restaurants across your campus.
        </p>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">
            Loading restaurant partners...
          </p>
        ) : partners.length === 0 ? (
          <p className="mt-5 text-sm text-slate-500">
            No participating restaurants.
          </p>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((partner) => (
              <div
                key={partner.restaurant_id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div className="rounded-xl bg-orange-50 p-3 text-orange-500">
                  <Store size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900">
                    {partner.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {partner.cuisine ||
                      "Campus restaurant"}
                  </p>
                </div>

                <CheckCircle2
                  size={18}
                  className="shrink-0 text-emerald-600"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* How it works */}

      <section className="rounded-2xl border border-orange-100 bg-orange-50 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-orange-900">
          <Sparkles size={21} />

          How SyncPass Works
        </h2>

        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-4">
            <IndianRupee
              size={24}
              className="text-orange-500"
            />

            <h3 className="mt-3 font-semibold text-slate-900">
              1. Activate a Pass
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Choose a subscription that fits
              your budget and receive meal
              credits in your wallet.
            </p>
          </div>

          <div className="rounded-xl bg-white p-4">
            <Utensils
              size={24}
              className="text-orange-500"
            />

            <h3 className="mt-3 font-semibold text-slate-900">
              2. Order What You Want
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Select food from participating
              restaurants without being tied
              to a fixed mess menu.
            </p>
          </div>

          <div className="rounded-xl bg-white p-4">
            <Wallet
              size={24}
              className="text-orange-500"
            />

            <h3 className="mt-3 font-semibold text-slate-900">
              3. Redeem Meal Credits
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Apply credits to confirmed
              food orders and pay any
              remaining amount separately.
            </p>
          </div>
        </div>
      </section>

      {/* Conditions */}

      <section className={panel}>
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <ShieldCheck
            size={20}
            className="text-emerald-600"
          />

          Subscription Conditions
        </h2>

        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <p className="flex items-start gap-3">
            <CheckCircle2
              size={17}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            One credit is equivalent to ₹1
            of eligible food value.
          </p>

          <p className="flex items-start gap-3">
            <Clock3
              size={17}
              className="mt-0.5 shrink-0 text-orange-500"
            />

            Credits are valid until their
            subscription expiry date.
          </p>

          <p className="flex items-start gap-3">
            <CheckCircle2
              size={17}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            Credits cover eligible food costs,
            not delivery charges.
          </p>

          <p className="flex items-start gap-3">
            <CheckCircle2
              size={17}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            Multiple different passes can
            remain active simultaneously.
          </p>

          <p className="flex items-start gap-3">
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            Duplicate activation of the same
            active plan is prevented by the
            backend.
          </p>
        </div>
      </section>

      <footer className="text-center text-xs text-slate-400">
        CampusSync Prototype · SyncPass ·
        Simulated Payments
      </footer>
    </div>
  );
}

export default SyncPass;