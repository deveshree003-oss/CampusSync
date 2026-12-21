import { useState } from "react";
import { useRewards } from "../hooks/useRewards";
import { rewardTotals } from "../context/rewardsReducer";
import {
  ArrowUpRight,
  BadgeCheck,
  BadgePercent,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Gift,
  GraduationCap,
  HandCoins,
  IndianRupee,
  ShieldCheck,
  Ticket,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type PlanId = "basic" | "plus" | "premium";
type OfferCategory = "Meals" | "Group orders" | "Delivery" | "Combos";

type MembershipPlan = {
  id: PlanId;
  name: string;
  price: number;
  description: string;
  benefits: string[];
  accent: string;
};

type CampusOffer = {
  id: number;
  title: string;
  description: string;
  category: OfferCategory;
  expiryDate: Date;
  icon: LucideIcon;
};


const plans: MembershipPlan[] = [
  {
    id: "basic",
    name: "Basic",
    price: 0,
    description: "A few thoughtful perks to get you started.",
    benefits: [
      "Access to student-only offers",
      "Earn food credits on eligible orders",
      "Standard campus support",
    ],
    accent: "bg-slate-100 text-slate-700",
  },
  {
    id: "plus",
    name: "Plus",
    price: 99,
    description: "More savings for your everyday campus meals.",
    benefits: [
      "Everything in Basic",
      "Extra 5% off selected meals",
      "Monthly bonus food credits",
      "Priority group-order access",
    ],
    accent: "bg-orange-100 text-orange-700",
  },
  {
    id: "premium",
    name: "Premium",
    price: 199,
    description: "The best value for campus food regulars.",
    benefits: [
      "Everything in Plus",
      "Free delivery on eligible orders",
      "Exclusive student combos",
      "Higher group-order discounts",
    ],
    accent: "bg-violet-100 text-violet-700",
  },
];

const qrPattern = [
  "1111111011101",
  "1000001000011",
  "1011101011010",
  "1011101010011",
  "1011101011100",
  "1000001010111",
  "1111111010101",
  "0000000011110",
  "1010111010101",
  "1100010011010",
  "0111101110001",
  "1001010010110",
  "1110011101011",
];

function dateInDays(start: Date, days: number) {
  const date = new Date(start);
  date.setDate(date.getDate() + days);
  return date;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function createOffers(start: Date): CampusOffer[] {
  return [
    {
      id: 1,
      title: "15% off selected meals",
      description:
        "Enjoy a discount on daily thalis and meal bowls at Campus Cafe.",
      category: "Meals",
      expiryDate: dateInDays(start, 9),
      icon: IndianRupee,
    },
    {
      id: 2,
      title: "Extra savings in a group",
      description:
        "Unlock a bigger discount when you order with three or more students.",
      category: "Group orders",
      expiryDate: dateInDays(start, 14),
      icon: Users,
    },
    {
      id: 3,
      title: "Free delivery on eligible orders",
      description:
        "Get your campus meal delivered free on orders over ₹299.",
      category: "Delivery",
      expiryDate: dateInDays(start, 6),
      icon: Gift,
    },
    {
      id: 4,
      title: "Student combo special",
      description:
        "Pair a fresh wrap with a drink for a special student price.",
      category: "Combos",
      expiryDate: dateInDays(start, 18),
      icon: BadgePercent,
    },
  ];
}


function OverviewCard({
  title,
  value,
  note,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  note: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className={`rounded-xl p-3 ${tone}`}>
          <Icon size={21} aria-hidden="true" />
        </div>
        <ArrowUpRight
          className="text-slate-400"
          size={18}
          aria-hidden="true"
        />
      </div>
      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </article>
  );
}

function SyncPass() {
  const shared = useRewards();
  const { availableCredits, realizedSavingsPaise } = rewardTotals(shared);
  const selectedPlanId = shared.membership.planId;
  const [planConfirmation, setPlanConfirmation] = useState("");
  const [offers] = useState(() => createOffers(new Date(shared.membership.startedAt)));
  const validUntil = shared.membership.expiresAt ? new Date(shared.membership.expiresAt) : null;
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? plans[0];
  const offersAvailable = offers.filter((offer) => !shared.claimedOffers.includes(String(offer.id))).length;
  const totalSavings = realizedSavingsPaise / 100;
  const activity = [
    ...shared.ledger.map((entry) => ({ id: entry.id, description: entry.description, date: new Date(entry.createdAt), amount: entry.creditsDelta, type: "credit" as const })),
    ...shared.membershipActivity.map((entry) => ({ id: entry.id, description: entry.description, date: new Date(entry.createdAt), amount: 0, type: "membership" as const })),
    ...shared.entitlements.filter((entry) => entry.status === "applied").map((entry) => ({ id: `saving-${entry.id}`, description: "Reward applied to an order", date: new Date(entry.appliedAt!), amount: entry.realizedSavingsPaise! / 100, type: "saving" as const })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  function selectPlan(plan: MembershipPlan) {
    shared.selectPlan(plan.id);
    setPlanConfirmation(`${plan.name} plan selected. This demo does not process payments.`);
  }

  function claimOffer(offerId: number) {
    shared.claimOffer(String(offerId));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">
            CampusSync student membership
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncPass
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Your campus food benefits, all in one place.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm">
          <ShieldCheck size={17} className="text-orange-500" aria-hidden="true" />
          Student membership
        </div>
      </header>

      <section
        aria-label="Digital student pass and membership overview"
        className="grid grid-cols-1 gap-5 xl:grid-cols-5"
      >
        <article className="relative overflow-hidden rounded-2xl bg-slate-900 p-5 text-white shadow-sm sm:p-7 xl:col-span-3">
          <div
            className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border-[34px] border-orange-500/20"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-24 h-52 w-52 rounded-full bg-orange-500/10"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-500 p-2.5 text-white">
                  <GraduationCap size={24} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-wide">CampusSync</p>
                  <p className="text-xs text-slate-300">Student food pass</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-300/20">
                <BadgeCheck size={14} aria-hidden="true" />
                Active
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 items-end gap-6 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
                  Student member
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Aarav Mehta
                </h2>
                <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-400">
                  CampusSync ID
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tracking-wider">
                  CS-26-1842
                </p>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
                  <div>
                    <p className="text-xs text-slate-400">Current plan</p>
                    <p className="mt-1 font-semibold text-orange-200">
                      {selectedPlan.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Valid through</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                      <CalendarDays size={14} aria-hidden="true" />
                      {validUntil ? formatDate(validUntil) : "No expiry"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex w-fit flex-col items-center gap-2 rounded-2xl bg-white p-3 text-center">
                <div
                  className="grid aspect-square w-28 gap-0.5"
                  role="img"
                  aria-label="Decorative QR-code-style placeholder, not scannable"
                  style={{
                    gridTemplateColumns: "repeat(13, minmax(0, 1fr))",
                  }}
                >
                  {qrPattern.flatMap((row, rowIndex) =>
                    row.split("").map((cell, columnIndex) => (
                      <span
                        key={`${rowIndex}-${columnIndex}`}
                        className={
                          cell === "1" ? "rounded-[1px] bg-slate-900" : "bg-white"
                        }
                      />
                    )),
                  )}
                </div>
                <p className="text-[10px] font-semibold text-slate-500">
                  Demo pass · Not scannable
                </p>
              </div>
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
              <span>Campus dining benefits</span>
              <span className="font-semibold uppercase tracking-wider text-orange-200">
                {selectedPlan.name} member
              </span>
            </div>
          </div>
        </article>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-2">
          <OverviewCard
            title="Current Membership Plan"
            value={selectedPlan.name}
            note={
              selectedPlan.price === 0
                ? "No monthly fee"
                : `${formatCurrency(selectedPlan.price)} per month`
            }
            icon={Ticket}
            tone="bg-orange-100 text-orange-600"
          />
          <OverviewCard
            title="Available Food Credits"
            value={`${availableCredits} credits`}
            note="Available in your demo wallet"
            icon={Wallet}
            tone="bg-sky-100 text-sky-700"
          />
          <OverviewCard
            title="Total Savings Earned"
            value={formatCurrency(totalSavings)}
            note="Realized from applied rewards"
            icon={HandCoins}
            tone="bg-emerald-100 text-emerald-700"
          />
          <OverviewCard
            title="Offers Available"
            value={String(offersAvailable)}
            note="Claimed offers are removed"
            icon={Gift}
            tone="bg-violet-100 text-violet-700"
          />
        </div>
      </section>

      <section aria-labelledby="membership-plans-heading" className="space-y-4">
        <div>
          <p className="text-sm font-medium text-orange-600">
            Choose what works for you
          </p>
          <h2
            id="membership-plans-heading"
            className="mt-1 text-xl font-bold text-slate-900"
          >
            Membership plans
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Select a plan to preview your benefits. No payment is taken.
          </p>
        </div>
        {planConfirmation && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 size={17} aria-hidden="true" />
            {planConfirmation}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = selectedPlanId === plan.id;

            return (
              <article
                key={plan.id}
                className={`relative flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm transition sm:p-6 ${
                  isCurrent
                    ? "border-orange-300 ring-2 ring-orange-100"
                    : "border-slate-200"
                }`}
              >
                {isCurrent && (
                  <span className="absolute right-4 top-4 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                    Current plan
                  </span>
                )}
                <div className={`w-fit rounded-xl p-3 ${plan.accent}`}>
                  <Ticket size={21} aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {plan.name}
                </h3>
                <p className="mt-1 min-h-10 text-sm text-slate-500">
                  {plan.description}
                </p>
                <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                  {plan.price === 0 ? "Free" : formatCurrency(plan.price)}
                  {plan.price > 0 && (
                    <span className="ml-1 text-sm font-medium text-slate-500">
                      / month
                    </span>
                  )}
                </p>
                <ul className="mt-5 flex-1 space-y-3 border-t border-slate-100 pt-5">
                  {plan.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-sm text-slate-600"
                    >
                      <Check
                        size={16}
                        className="mt-0.5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => selectPlan(plan)}
                  className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    isCurrent
                      ? "cursor-default bg-slate-100 text-slate-500"
                      : "bg-orange-500 text-white hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      Current plan
                    </>
                  ) : (
                    "Select plan"
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="campus-offers-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-sky-700">
              Made for student life
            </p>
            <h2
              id="campus-offers-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Campus benefits &amp; offers
            </h2>
          </div>
          <span className="text-sm text-slate-500">
            {offersAvailable} available
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {offers.map((offer) => {
            const Icon = offer.icon;
            const isClaimed = shared.claimedOffers.includes(String(offer.id));

            return (
              <article
                key={offer.id}
                className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-xl bg-orange-100 p-3 text-orange-600">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                    {offer.category}
                  </span>
                </div>
                <h3 className="mt-4 font-bold text-slate-900">{offer.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">
                  {offer.description}
                </p>
                <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock3 size={14} aria-hidden="true" />
                  Expires {formatDate(offer.expiryDate)}
                </p>
                <button
                  type="button"
                  disabled={isClaimed}
                  onClick={() => claimOffer(offer.id)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    isClaimed
                      ? "cursor-default bg-emerald-50 text-emerald-700"
                      : "border border-orange-200 text-orange-600 hover:bg-orange-50"
                  }`}
                >
                  {isClaimed ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      Claimed
                    </>
                  ) : (
                    "Claim offer"
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="pass-activity-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Your recent perks
            </p>
            <h2
              id="pass-activity-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Pass activity
            </h2>
          </div>
          <span className="text-sm text-slate-500">
            {activity.length} recent activities
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {activity.map((entry) => {
            const isSaving = entry.type === "saving";

            return (
              <article
                key={entry.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-xl p-2.5 ${
                      isSaving
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {isSaving ? (
                      <HandCoins size={18} aria-hidden="true" />
                    ) : (
                      <Wallet size={18} aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      {entry.description}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarDays size={13} aria-hidden="true" />
                      {formatDate(entry.date)}
                    </p>
                  </div>
                </div>
                <p
                  className={`pl-[54px] text-sm font-bold sm:pl-0 ${
                    isSaving ? "text-emerald-700" : "text-slate-700"
                  }`}
                >
                  {isSaving
                    ? `+${formatCurrency(entry.amount)} saved`
                    : entry.type === "credit" ? `${entry.amount > 0 ? "+" : ""}${entry.amount} credits` : "Demo activity"}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default SyncPass;
