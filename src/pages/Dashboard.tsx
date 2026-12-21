import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight, Clock3, Coins, Gift, HandCoins, ShoppingBag, ShoppingCart,
  Ticket, TrendingUp, Wallet, type LucideIcon,
} from "lucide-react";
import { monthlySummary } from "../context/commerceReducer";
import { rewardTotals } from "../context/rewardsReducer";
import { DEMO_STUDENT_ID } from "../data/finance";
import { useCart } from "../hooks/useCart";
import { useCommerce } from "../hooks/useCommerce";
import { useRewards } from "../hooks/useRewards";
import { useStudent } from "../hooks/useStudent";
import { campuses } from "../data/student";
import { budgetInsight, recentActivity } from "../selectors/dashboard";

const quickActions = [
  { label: "Scan Timetable", to: "/syncscan" },
  { label: "Find Food", to: "/syncsmart" },
  { label: "Manage Budget", to: "/syncbudget" },
  { label: "Join a Circle", to: "/synccircles" },
  { label: "View Rewards", to: "/synccredits" },
  { label: "Browse Marketplace", to: "/micromarkets" },
];

function money(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(paise / 100);
}

function Dashboard() {
  const commerce = useCommerce();
  const rewards = useRewards();
  const cart = useCart();
  const { profile } = useStudent();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  const budget = monthlySummary(commerce, now);
  const credits = rewardTotals(rewards);
  const insight = budgetInsight(budget.paidPaise, budget.limitPaise);
  const completedOrders = commerce.orders.filter((order) => order.studentId === DEMO_STUDENT_ID && order.status === "completed").length;
  const activity = recentActivity(commerce.orders, commerce.expenses, rewards.ledger);
  const currentDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  const plan = rewards.membership.planId;
  const planName = rewards.membership.status === "active" ? `${plan.charAt(0).toUpperCase()}${plan.slice(1)}` : "No active plan";

  const stats: { title: string; value: string; subtitle: string; icon: LucideIcon; color: string }[] = [
    { title: "Monthly Budget", value: money(budget.limitPaise), subtitle: "Current month’s limit", icon: Wallet, color: "bg-orange-100 text-orange-600" },
    { title: "Paid Spending", value: money(budget.paidPaise), subtitle: "This month", icon: ShoppingBag, color: "bg-rose-100 text-rose-600" },
    { title: "Remaining Budget", value: money(budget.remainingPaise), subtitle: "Excludes pending expenses", icon: Wallet, color: "bg-emerald-100 text-emerald-700" },
    { title: "Pending Commitments", value: money(budget.pendingPaise), subtitle: "Not included in paid spending", icon: Clock3, color: "bg-amber-100 text-amber-700" },
    { title: "Completed Orders", value: String(completedOrders), subtitle: "All-time demo orders", icon: ShoppingBag, color: "bg-blue-100 text-blue-600" },
    { title: "Available Credits", value: credits.availableCredits.toLocaleString("en-IN"), subtitle: "Shared rewards wallet", icon: Coins, color: "bg-orange-100 text-orange-600" },
    { title: "Realized Savings", value: money(credits.realizedSavingsPaise), subtitle: "From applied rewards", icon: HandCoins, color: "bg-green-100 text-green-600" },
    { title: "Membership", value: planName, subtitle: "Current demo plan", icon: Ticket, color: "bg-purple-100 text-purple-600" },
    { title: "Cart Items", value: cart.totalQuantity.toLocaleString("en-IN"), subtitle: "Across both marketplaces", icon: ShoppingCart, color: "bg-sky-100 text-sky-700" },
  ];

  const warning = insight.status === "over"
    ? budget.limitPaise <= 0 ? "Paid spending exceeds your zero budget." : `Paid spending is ${money(budget.paidPaise - budget.limitPaise)} over budget.`
    : insight.status === "at_limit" ? "You have reached your monthly budget limit."
    : insight.status === "near" ? "You have used more than 80% of your monthly budget."
    : insight.status === "no_budget" ? "Set a budget to track your utilization." : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <header>
        <p className="text-sm text-slate-500">{currentDate}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Welcome back, {profile?.displayName ?? "Student"}! 👋</h1>
        <p className="mt-2 text-slate-500">Here’s your campus food overview. Demo data resets on refresh.</p>
        <p className="mt-2 text-sm text-slate-500">{profile ? `${campuses.find((campus) => campus.id === profile.campusId)?.name ?? "Campus"} · ${profile.foodPreferences.join(", ")}` : "Choose your campus and food preferences to personalize your demo profile."} <Link to="/onboarding" className="font-semibold text-orange-600 underline">{profile ? "Edit profile" : "Set up profile"}</Link></p>
      </header>

      <section aria-label="Campus overview" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ title, value, subtitle, icon: Icon, color }) => (
          <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><span className={`rounded-xl p-3 ${color}`}><Icon size={22} aria-hidden="true" /></span><ArrowUpRight className="text-slate-400" size={18} aria-hidden="true" /></div>
            <p className="mt-5 text-2xl font-bold text-slate-900">{value}</p>
            <h2 className="mt-1 text-sm font-medium text-slate-700">{title}</h2>
            <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
          <p className="mt-1 text-sm text-slate-500">What would you like to do today?</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {quickActions.map((action) => <Link key={action.to} to={action.to} className="rounded-xl bg-slate-50 p-4 text-center text-sm font-medium text-slate-700 transition hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">{action.label}</Link>)}
          </div>
        </div>

        <div className="rounded-2xl bg-orange-500 p-6 text-white">
          <h2 className="text-xl font-bold">Budget insight</h2>
          <p className="mt-2 text-sm text-orange-100">Based on paid spending this month. Pending commitments are shown separately.</p>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-sm text-orange-100">Budget used</p><p className="mt-1 text-4xl font-bold">{insight.utilizationPercent === null ? "—" : `${Math.round(insight.utilizationPercent)}%`}</p></div>
            <p className="text-sm text-orange-100">{money(budget.paidPaise)} of {money(budget.limitPaise)}</p>
          </div>
          <div role="progressbar" aria-label="Monthly budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(insight.progressPercent)} aria-valuetext={insight.utilizationPercent === null ? "No percentage available for a zero budget" : `${Math.round(insight.utilizationPercent)}% used`} className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${insight.progressPercent}%` }} /></div>
          {warning && <p role="status" className="mt-4 rounded-xl bg-white/15 px-3 py-2 text-sm font-medium">{warning}</p>}
          <p className="mt-4 text-xs text-orange-100">Realized savings include applied rewards only; estimated discounts are not counted.</p>
        </div>
      </section>

      <section aria-labelledby="dashboard-activity" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5"><h2 id="dashboard-activity" className="text-lg font-bold text-slate-900">Recent activity</h2><p className="mt-1 text-sm text-slate-500">Orders, paid expenses, and reward activity.</p></div>
        {activity.length === 0 ? <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">No activity yet. Your orders, expenses, and rewards will appear here.</p> : <div className="divide-y divide-slate-100">
          {activity.map((entry) => {
            const isCredit = entry.kind === "earned" || entry.kind === "redeemed";
            const Icon = entry.kind === "order" ? ShoppingBag : entry.kind === "expense" ? Wallet : entry.kind === "earned" ? TrendingUp : Gift;
            const amount = isCredit ? `${entry.amount > 0 ? "+" : ""}${entry.amount} credits` : money(entry.amount);
            const label = entry.kind === "order" ? "Completed order" : entry.kind === "expense" ? "Paid expense" : entry.kind === "earned" ? "Credits earned" : "Reward redeemed";
            return <article key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"><div className="flex min-w-0 items-center gap-3"><span className={`rounded-xl p-2.5 ${isCredit ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-600"}`}><Icon size={18} aria-hidden="true" /></span><div className="min-w-0"><h3 className="break-words text-sm font-semibold text-slate-800">{entry.title}</h3><p className="mt-1 text-xs text-slate-400">{label} · {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(entry.at))}</p></div></div><p className={`text-sm font-bold ${entry.kind === "earned" ? "text-emerald-700" : "text-slate-700"}`}>{amount}</p></article>;
          })}
        </div>}
      </section>
    </div>
  );
}

export default Dashboard;
