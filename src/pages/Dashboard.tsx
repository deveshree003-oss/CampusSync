import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Wallet,
  ShoppingBag,
  Users,
  TrendingUp,
  ArrowUpRight,
  CalendarDays,
  Clock,
  GraduationCap,
  ScanLine,
  BrainCircuit,
  RefreshCw,
  Store,
  CreditCard,
} from "lucide-react";

import { getBudgetAnalysis } from "../services/smartApi";
import { getWallet } from "../services/subscriptionApi";
import { getActiveCircles } from "../services/syncCirclesApi";
import { getRecommendations } from "../services/syncPulseApi";
import { getFocusPlan } from "../services/intelligenceApi";
import { getMarketAnalytics } from "../services/marketApi";

type DashboardData = {
  budget?: Awaited<ReturnType<typeof getBudgetAnalysis>>;
  wallet?: Awaited<ReturnType<typeof getWallet>>;
  circles?: Awaited<ReturnType<typeof getActiveCircles>>;
  pulse?: Awaited<ReturnType<typeof getRecommendations>>;
  focus?: Awaited<ReturnType<typeof getFocusPlan>>;
  market?: Awaited<ReturnType<typeof getMarketAnalytics>>;
};

const money = (value: number) =>
  value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const getToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const formatTime = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
};

const quickActions = [
  {
    label: "Scan Timetable",
    path: "/syncscan",
    icon: ScanLine,
  },
  {
    label: "Join a Circle",
    path: "/synccircles",
    icon: Users,
  },
  {
    label: "Compare Savings",
    path: "/syncsmart",
    icon: TrendingUp,
  },
  {
    label: "Plan Budget",
    path: "/syncbudget",
    icon: Wallet,
  },
  {
    label: "Explore Meal Passes",
    path: "/syncpass",
    icon: CreditCard,
  },
  {
    label: "Predict Demand",
    path: "/syncpredict",
    icon: BrainCircuit,
  },
  {
    label: "Exam Focus Mode",
    path: "/syncfocus",
    icon: GraduationCap,
  },
  {
    label: "Campus Analytics",
    path: "/micromarkets",
    icon: Store,
  },
];

function Dashboard() {
  const [studentId, setStudentId] = useState(6);

  const [data, setData] = useState<DashboardData>({});

  const [loading, setLoading] = useState(true);

  const [errors, setErrors] = useState<string[]>([]);

  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setErrors([]);
    setData({});

    async function loadDashboard() {
      const results = await Promise.allSettled([
        getBudgetAnalysis(studentId),
        getWallet(studentId),
        getActiveCircles(1),
        getRecommendations({
          student_id: studentId,
          restaurant_id: 1,
          delivery_date: getToday(),
          preferred_time: "12:30",
        }),
        getFocusPlan(studentId),
        getMarketAnalytics(1, 30),
      ] as const);

      if (cancelled) return;

      const [
        budget,
        wallet,
        circles,
        pulse,
        focus,
        market,
      ] = results;

      const nextData: DashboardData = {};
      const failed: string[] = [];

      if (budget.status === "fulfilled")
        nextData.budget = budget.value;
      else failed.push("Budget");

      if (wallet.status === "fulfilled")
        nextData.wallet = wallet.value;
      else failed.push("Wallet");

      if (circles.status === "fulfilled")
        nextData.circles = circles.value;
      else failed.push("Circles");

      if (pulse.status === "fulfilled")
        nextData.pulse = pulse.value;
      else failed.push("Delivery recommendations");

      if (focus.status === "fulfilled")
        nextData.focus = focus.value;
      else failed.push("Focus Mode");

      if (market.status === "fulfilled")
        nextData.market = market.value;
      else failed.push("Campus analytics");

      setData(nextData);
      setErrors(failed);
      setLoading(false);
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [studentId, refresh]);

  const budget = data.budget;
  const wallet = data.wallet;
  const circles = data.circles;
  const bestSlot = data.pulse?.best_slot;
  const focus = data.focus;
  const market = data.market?.market_overview;

  const stats = [
    {
      title: "Monthly Budget",
      value: budget ? money(budget.monthly_budget) : "—",
      subtitle: "Your allocated monthly budget",
      icon: Wallet,
      color: "bg-orange-100 text-orange-600",
      path: "/syncbudget",
    },
    {
      title: "Total Savings",
      value: budget ? money(budget.total_savings) : "—",
      subtitle: "Order savings this month",
      icon: TrendingUp,
      color: "bg-green-100 text-green-600",
      path: "/syncsmart",
    },
    {
      title: "Available SyncCredits",
      value: wallet
        ? money(wallet.total_available_credits)
        : "—",
      subtitle: "Available food credit value",
      icon: ShoppingBag,
      color: "bg-blue-100 text-blue-600",
      path: `/synccredits?student_id=${studentId}`,
    },
    {
      title: "Active Campus Circles",
      value: circles ? circles.total_active_circles : "—",
      subtitle: "Campus-wide pooling opportunities",
      icon: Users,
      color: "bg-purple-100 text-purple-600",
      path: "/synccircles",
    },
  ];

  return (
    <div className="space-y-8">

      <header className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <p className="text-sm text-slate-500">
            {new Date().toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>

          <h1 className="text-3xl font-bold text-slate-900 mt-2">
            Welcome back, Student {studentId}! 👋
          </h1>

          <p className="text-slate-500 mt-2">
            Your intelligent campus food ecosystem.
          </p>
        </div>

        <div className="flex gap-2 items-center">
          <select
            value={studentId}
            onChange={(e) =>
              setStudentId(Number(e.target.value))
            }
            className="border rounded-xl bg-white px-4 py-3"
          >
            {[1, 2, 3, 4, 5, 6].map((id) => (
              <option key={id} value={id}>
                Demo Student #{id}
              </option>
            ))}
          </select>

          <button
            onClick={() => setRefresh((v) => v + 1)}
            disabled={loading}
            className="bg-orange-500 text-white rounded-xl p-3 disabled:opacity-50"
            aria-label="Refresh dashboard"
          >
            <RefreshCw
              size={20}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </header>

      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-sm text-orange-800">
        CampusSync prototype · Demo student profiles ·
        Simulated transactions
      </div>

      {loading && (
        <p className="text-sm text-slate-500">
          Loading your campus overview...
        </p>
      )}

      {errors.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          Some modules could not load: {errors.join(", ")}.
          Refresh to retry.
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              to={item.path}
              key={item.title}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-orange-300 transition"
            >
              <div className="flex justify-between items-center">
                <div className={`p-3 rounded-xl ${item.color}`}>
                  <Icon size={22} />
                </div>

                <ArrowUpRight
                  className="text-slate-400"
                  size={18}
                />
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mt-5">
                {item.value}
              </h2>

              <p className="text-sm font-medium text-slate-700 mt-1">
                {item.title}
              </p>

              <p className="text-xs text-slate-400 mt-2">
                {item.subtitle}
              </p>
            </Link>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        <div className="bg-white rounded-2xl border p-6">
          <h2 className="font-bold text-lg text-slate-900">
            Quick Actions
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            What would you like to do today?
          </p>

          <div className="grid grid-cols-2 gap-3 mt-5">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  to={action.path}
                  key={action.label}
                  className="p-4 flex flex-col gap-2 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-orange-50 hover:text-orange-600 rounded-xl transition"
                >
                  <Icon size={20} />
                  {action.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="bg-orange-500 rounded-2xl p-6 text-white">
          <h2 className="text-xl font-bold">
            Smart Savings 💡
          </h2>

          <p className="text-orange-100 text-sm mt-2">
            Track your actual order savings and manage
            your food expenses intelligently.
          </p>

          <div className="mt-6">
            <p className="text-sm text-orange-100">
              Saved this month
            </p>

            <p className="text-4xl font-bold mt-1">
              {budget ? money(budget.total_savings) : "—"}
            </p>
          </div>

          {budget && (
            <div className="mt-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span>Monthly spending</span>
                <strong>{money(budget.total_spending)}</strong>
              </div>

              <div className="flex justify-between text-sm">
                <span>Remaining budget</span>
                <strong>{money(budget.remaining_budget)}</strong>
              </div>

              <div className="h-3 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, budget.budget_utilization)
                    )}%`,
                  }}
                />
              </div>

              <p className="text-xs text-orange-100">
                {budget.budget_utilization}% of budget used
              </p>
            </div>
          )}

          <Link
            to="/syncsmart"
            className="inline-block bg-white text-orange-600 font-semibold rounded-xl px-5 py-3 mt-6 text-sm"
          >
            Compare ordering options
          </Link>
        </div>

      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        <div className="bg-white border rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 text-orange-600 rounded-xl p-3">
              <Clock size={24} />
            </div>

            <div>
              <h2 className="font-bold text-lg">
                Today's Best Delivery Window
              </h2>

              <p className="text-sm text-slate-500">
                SyncPulse · Campus Tiffin Co.
              </p>
            </div>
          </div>

          {bestSlot ? (
            <div className="mt-5">
              <p className="text-2xl font-bold text-slate-900">
                {formatTime(bestSlot.start_time)}
                {" – "}
                {formatTime(bestSlot.end_time)}
              </p>

              <p className="text-slate-500 mt-2 text-sm">
                {bestSlot.delivery_point}
              </p>

              <p className="text-green-600 font-medium text-sm mt-2">
                No academic conflict
              </p>

              <p className="text-sm text-slate-500 mt-2">
                Suitability score: {bestSlot.score}/100
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-500 mt-5">
              {data.pulse
                ? "No feasible delivery window for today. Explore another date or restaurant."
                : "Delivery recommendation unavailable."}
            </p>
          )}

          <Link
            to="/syncpulse"
            className="inline-block text-orange-600 font-semibold text-sm mt-5"
          >
            Explore delivery windows →
          </Link>
        </div>

        <div className="bg-white border rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <div className="bg-purple-100 text-purple-600 rounded-xl p-3">
              <GraduationCap size={24} />
            </div>

            <div>
              <h2 className="font-bold text-lg">
                SyncFocus
              </h2>

              <p className="text-sm text-slate-500">
                Exam-aware meal planning
              </p>
            </div>
          </div>

          {focus ? (
            <div className="mt-5">
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                focus.focus_mode
                  ? "bg-purple-100 text-purple-700"
                  : "bg-slate-100 text-slate-600"
              }`}>
                {focus.focus_mode
                  ? "Focus Mode Active"
                  : "Focus Mode Inactive"}
              </span>

              {focus.next_exam ? (
                <div className="mt-4">
                  <p className="font-bold text-lg">
                    {focus.next_exam.subject ?? "Upcoming Exam"}
                  </p>

                  <p className="flex items-center gap-2 text-sm text-slate-500 mt-2">
                    <CalendarDays size={16} />
                    {focus.next_exam.exam_date}
                  </p>

                  <p className="text-sm text-purple-600 mt-2">
                    {focus.next_exam.days_remaining} days remaining
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-500 mt-4">
                  No upcoming exams recorded.
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 mt-5">
              Focus Mode information unavailable.
            </p>
          )}

          <Link
            to="/syncfocus"
            className="inline-block text-orange-600 font-semibold text-sm mt-5"
          >
            View exam meal plan →
          </Link>
        </div>

      </section>

      <section className="bg-white border rounded-2xl p-6">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <h2 className="font-bold text-lg">
              Your Campus MicroMarket
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Campus-wide activity over the last 30 days
            </p>
          </div>

          <Link
            to="/micromarkets"
            className="text-orange-600 text-sm font-semibold"
          >
            View analytics →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
          {[
            {
              label: "Restaurant Partners",
              value: market?.restaurant_partners ?? "—",
            },
            {
              label: "Campus Orders",
              value: market?.total_orders ?? "—",
            },
            {
              label: "Campus Student Savings",
              value: market
                ? money(market.total_student_savings)
                : "—",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-slate-50 rounded-xl p-4"
            >
              <p className="text-2xl font-bold text-slate-900">
                {item.value}
              </p>

              <p className="text-sm text-slate-500 mt-1">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs text-slate-400">
        Demo profile selection applies to this dashboard.
        Other modules may require selecting the same student.
        Campus-wide metrics are separate from personal metrics.
      </p>
    </div>
  );
}

export default Dashboard;