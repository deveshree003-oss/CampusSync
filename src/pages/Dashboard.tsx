import {
  Wallet,
  ShoppingBag,
  Users,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

const stats = [
  {
    title: "Monthly Budget",
    value: "₹3,000",
    subtitle: "Your allocated budget",
    icon: Wallet,
    color: "bg-orange-100 text-orange-600",
  },
  {
    title: "Total Savings",
    value: "₹450",
    subtitle: "Saved this month",
    icon: TrendingUp,
    color: "bg-green-100 text-green-600",
  },
  {
    title: "Orders Placed",
    value: "18",
    subtitle: "This month",
    icon: ShoppingBag,
    color: "bg-blue-100 text-blue-600",
  },
  {
    title: "Active Circles",
    value: "3",
    subtitle: "Group orders joined",
    icon: Users,
    color: "bg-purple-100 text-purple-600",
  },
];

function Dashboard() {
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm text-slate-500">Tuesday, December 8, 2026</p>

        <h1 className="text-3xl font-bold text-slate-900 mt-2">
          Welcome back, Student! 👋
        </h1>

        <p className="text-slate-500 mt-2">
          Here's your campus food overview.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm"
            >
              <div className="flex justify-between items-center">
                <div className={`p-3 rounded-xl ${item.color}`}>
                  <Icon size={22} />
                </div>

                <ArrowUpRight className="text-slate-400" size={18} />
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mt-5">
                {item.value}
              </h2>

              <p className="text-sm font-medium text-slate-700 mt-1">
                {item.title}
              </p>

              <p className="text-xs text-slate-400 mt-2">{item.subtitle}</p>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border p-6">
          <h2 className="font-bold text-lg text-slate-900">Quick Actions</h2>

          <p className="text-sm text-slate-500 mt-1">
            What would you like to do today?
          </p>

          <div className="grid grid-cols-2 gap-3 mt-5">
            {["Scan Timetable", "Join a Circle", "Compare Savings", "Plan Budget"].map(
              (action) => (
                <button
                  key={action}
                  className="p-4 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-orange-50 hover:text-orange-600 rounded-xl transition"
                >
                  {action}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="bg-orange-500 rounded-2xl p-6 text-white">
          <h2 className="text-xl font-bold">Smart Savings 💡</h2>

          <p className="text-orange-100 text-sm mt-2">
            Find better food deals and save more through collective ordering.
          </p>

          <div className="mt-6">
            <p className="text-sm text-orange-100">Potential savings</p>

            <p className="text-4xl font-bold mt-1">₹150</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;