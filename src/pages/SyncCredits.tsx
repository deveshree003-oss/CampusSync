import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Coins,
  Gift,
  HandCoins,
  IndianRupee,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Truck,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type ActivityType = "earned" | "redeemed";

type EarnOpportunity = {
  id: string;
  title: string;
  description: string;
  credits: number;
  icon: LucideIcon;
  tone: string;
};

type Reward = {
  id: string;
  title: string;
  description: string;
  cost: number;
  savings: number;
  icon: LucideIcon;
  tone: string;
};

type CreditActivity = {
  id: number;
  title: string;
  detail: string;
  credits: number;
  type: ActivityType;
};

const earnOpportunities: EarnOpportunity[] = [
  {
    id: "food-order",
    title: "Complete a food order",
    description: "Earn credits on any eligible campus food order.",
    credits: 10,
    icon: ShoppingBag,
    tone: "bg-orange-100 text-orange-600",
  },
  {
    id: "group-order",
    title: "Join a group order",
    description: "Order together and unlock extra credit rewards.",
    credits: 20,
    icon: Users,
    tone: "bg-sky-100 text-sky-700",
  },
  {
    id: "refer-friend",
    title: "Refer a friend",
    description: "Invite a classmate to make campus meals simpler.",
    credits: 50,
    icon: UserPlus,
    tone: "bg-violet-100 text-violet-700",
  },
  {
    id: "weekly-challenge",
    title: "Complete a weekly challenge",
    description: "Finish this week’s smart food habit challenge.",
    credits: 30,
    icon: Trophy,
    tone: "bg-amber-100 text-amber-700",
  },
  {
    id: "daily-check-in",
    title: "Daily check-in",
    description: "A small daily check-in keeps your streak moving.",
    credits: 5,
    icon: CalendarDays,
    tone: "bg-emerald-100 text-emerald-700",
  },
];

const rewards: Reward[] = [
  {
    id: "discount-10",
    title: "₹10 food discount",
    description: "Apply to any eligible campus food order.",
    cost: 100,
    savings: 10,
    icon: IndianRupee,
    tone: "bg-orange-100 text-orange-600",
  },
  {
    id: "discount-25",
    title: "₹25 food discount",
    description: "A little more value for your next meal.",
    cost: 250,
    savings: 25,
    icon: HandCoins,
    tone: "bg-violet-100 text-violet-700",
  },
  {
    id: "discount-50",
    title: "₹50 food discount",
    description: "Save more when you’re ordering for a busy day.",
    cost: 500,
    savings: 50,
    icon: Gift,
    tone: "bg-rose-100 text-rose-700",
  },
  {
    id: "free-delivery",
    title: "Free delivery",
    description: "Skip the delivery charge on your next eligible order.",
    cost: 75,
    savings: 30,
    icon: Truck,
    tone: "bg-sky-100 text-sky-700",
  },
];

const initialActivity: CreditActivity[] = [
  {
    id: 1,
    title: "Group order completed",
    detail: "The Noodle Bowl · Today",
    credits: 20,
    type: "earned",
  },
  {
    id: 2,
    title: "₹25 food discount redeemed",
    detail: "Campus Cafe · Yesterday",
    credits: 250,
    type: "redeemed",
  },
  {
    id: 3,
    title: "Daily check-in reward",
    detail: "5-day streak · Yesterday",
    credits: 5,
    type: "earned",
  },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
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
        <span className={`rounded-xl p-3 ${tone}`}>
          <Icon size={21} aria-hidden="true" />
        </span>
        <ArrowUpRight size={18} className="text-slate-400" aria-hidden="true" />
      </div>
      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </article>
  );
}

function SyncCredits() {
  const [availableCredits, setAvailableCredits] = useState(350);
  const [lifetimeEarned, setLifetimeEarned] = useState(1240);
  const [creditsRedeemed, setCreditsRedeemed] = useState(890);
  const [totalSavings, setTotalSavings] = useState(175);
  const [claimedOpportunities, setClaimedOpportunities] = useState<Set<string>>(
    () => new Set(),
  );
  const [activity, setActivity] = useState<CreditActivity[]>(initialActivity);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const nextBonus = useMemo(() => {
    const milestone = Math.ceil((availableCredits + 1) / 100) * 100;
    return milestone - availableCredits;
  }, [availableCredits]);

  const overviewCards = [
    {
      title: "Available Credits",
      value: `${availableCredits} credits`,
      note: "Ready to redeem today",
      icon: Coins,
      tone: "bg-orange-100 text-orange-600",
    },
    {
      title: "Lifetime Credits Earned",
      value: lifetimeEarned.toLocaleString("en-IN"),
      note: "Every reward you’ve collected",
      icon: TrendingUp,
      tone: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Credits Redeemed",
      value: creditsRedeemed.toLocaleString("en-IN"),
      note: "Put toward food perks",
      icon: Gift,
      tone: "bg-violet-100 text-violet-700",
    },
    {
      title: "Total Savings",
      value: formatCurrency(totalSavings),
      note: "Saved using SyncCredits",
      icon: HandCoins,
      tone: "bg-sky-100 text-sky-700",
    },
  ];

  function addActivity(entry: Omit<CreditActivity, "id">) {
    setActivity((current) => [
      { ...entry, id: Date.now() },
      ...current,
    ]);
  }

  function claimCredits(opportunity: EarnOpportunity) {
    if (claimedOpportunities.has(opportunity.id)) return;

    setClaimedOpportunities((current) => new Set(current).add(opportunity.id));
    setAvailableCredits((current) => current + opportunity.credits);
    setLifetimeEarned((current) => current + opportunity.credits);
    addActivity({
      title: opportunity.title,
      detail: "Claimed just now",
      credits: opportunity.credits,
      type: "earned",
    });
    setNotice({
      kind: "success",
      message: `+${opportunity.credits} credits added to your wallet.`,
    });
  }

  function redeemReward(reward: Reward) {
    if (availableCredits < reward.cost) {
      setNotice({
        kind: "error",
        message: `You need ${reward.cost - availableCredits} more credits to redeem ${reward.title}.`,
      });
      return;
    }

    setAvailableCredits((current) => current - reward.cost);
    setCreditsRedeemed((current) => current + reward.cost);
    setTotalSavings((current) => current + reward.savings);
    addActivity({
      title: `${reward.title} redeemed`,
      detail: "Added to your food rewards · Just now",
      credits: reward.cost,
      type: "redeemed",
    });
    setNotice({
      kind: "success",
      message: `${reward.title} is ready to use on your next eligible order.`,
    });
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-orange-600">Your campus rewards wallet</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncCredits
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Earn more. Spend smarter. Get rewarded.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm">
          <BadgeCheck size={17} className="text-orange-500" aria-hidden="true" />
          Rewards account active
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {notice.kind === "success" ? (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <Coins size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      <section
        aria-label="Digital wallet overview"
        className="grid grid-cols-1 gap-5 xl:grid-cols-5"
      >
        <article className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-sm sm:p-7 xl:col-span-2">
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full border-[28px] border-orange-400/20"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 left-1/2 h-48 w-48 rounded-full bg-orange-500/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-orange-500 p-2.5">
                  <Wallet size={23} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-bold tracking-wide">CampusSync</p>
                  <p className="text-xs text-slate-300">Digital food wallet</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-300/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Active
              </span>
            </div>

            <div className="mt-10">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Available balance
              </p>
              <div className="mt-2 flex items-end gap-2">
                <p className="text-5xl font-bold tracking-tight">{availableCredits}</p>
                <p className="mb-1.5 text-sm font-semibold text-orange-200">credits</p>
              </div>
              <p className="mt-3 text-sm text-slate-300">
                Use your credits for campus food discounts and delivery perks.
              </p>
            </div>

            <div className="mt-8 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-400">Next 100-credit milestone</span>
                <span className="font-semibold text-orange-200">{nextBonus} to go</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-orange-400 transition-[width]"
                  style={{ width: `${availableCredits % 100 || 100}%` }}
                />
              </div>
            </div>
          </div>
        </article>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-3">
          {overviewCards.map((card) => (
            <OverviewCard key={card.title} {...card} />
          ))}
        </div>
      </section>

      <section aria-labelledby="earn-credits-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-orange-600">Keep collecting</p>
            <h2 id="earn-credits-heading" className="mt-1 text-xl font-bold text-slate-900">
              Earn Credits
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete an activity below to add its reward to your wallet.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
            <Sparkles size={14} aria-hidden="true" />
            {earnOpportunities.length - claimedOpportunities.size} rewards available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          {earnOpportunities.map((opportunity) => {
            const Icon = opportunity.icon;
            const isClaimed = claimedOpportunities.has(opportunity.id);

            return (
              <article
                key={opportunity.id}
                className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-xl p-3 ${opportunity.tone}`}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">
                    +{opportunity.credits}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900">{opportunity.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">
                  {opportunity.description}
                </p>
                <button
                  type="button"
                  disabled={isClaimed}
                  onClick={() => claimCredits(opportunity)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    isClaimed
                      ? "cursor-default bg-emerald-50 text-emerald-700"
                      : "border border-orange-200 text-orange-600 hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                  }`}
                >
                  {isClaimed ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      Claimed
                    </>
                  ) : (
                    "Claim credits"
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="redeem-rewards-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-sky-700">Make them count</p>
            <h2 id="redeem-rewards-heading" className="mt-1 text-xl font-bold text-slate-900">
              Redeem Rewards
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Redeem credits for savings on your next eligible order.
            </p>
          </div>
          <span className="text-sm font-semibold text-slate-600">{availableCredits} credits available</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {rewards.map((reward) => {
            const Icon = reward.icon;
            const canRedeem = availableCredits >= reward.cost;
            const creditGap = reward.cost - availableCredits;

            return (
              <article
                key={reward.id}
                className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-xl p-3 ${reward.tone}`}>
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                    {reward.cost} credits
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{reward.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">
                  {reward.description}
                </p>
                <p className="mt-4 text-xs font-semibold text-emerald-700">
                  Save {formatCurrency(reward.savings)}
                </p>
                {!canRedeem && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {creditGap} more credits needed
                  </p>
                )}
                <button
                  type="button"
                  aria-disabled={!canRedeem}
                  onClick={() => redeemReward(reward)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${
                    canRedeem
                      ? "bg-orange-500 text-white hover:bg-orange-600"
                      : "cursor-not-allowed bg-slate-100 text-slate-500"
                  }`}
                >
                  {canRedeem ? "Redeem reward" : "Not enough credits"}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="credit-activity-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-emerald-700">Your reward trail</p>
            <h2 id="credit-activity-heading" className="mt-1 text-xl font-bold text-slate-900">
              Recent credit activity
            </h2>
          </div>
          <span className="text-sm text-slate-500">{activity.length} recent activities</span>
        </div>
        <div className="divide-y divide-slate-100">
          {activity.map((entry) => {
            const isEarned = entry.type === "earned";

            return (
              <article
                key={entry.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`rounded-xl p-2.5 ${
                      isEarned
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-violet-100 text-violet-700"
                    }`}
                  >
                    {isEarned ? (
                      <Coins size={18} aria-hidden="true" />
                    ) : (
                      <Gift size={18} aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-800">{entry.title}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock3 size={13} aria-hidden="true" />
                      {entry.detail}
                    </p>
                  </div>
                </div>
                <p
                  className={`pl-[54px] text-sm font-bold sm:pl-0 ${
                    isEarned ? "text-emerald-700" : "text-slate-700"
                  }`}
                >
                  {isEarned ? "+" : "-"}
                  {entry.credits} credits
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default SyncCredits;
