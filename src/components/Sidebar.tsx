import {
  LayoutDashboard,
  ScanLine,
  Users,
  Zap,
  Wallet,
  CalendarClock,
  BookOpen,
  Ticket,
  Coins,
  ChartNoAxesCombined,
  GraduationCap,
  Settings,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "SyncScan", path: "/syncscan", icon: ScanLine },
  { name: "SyncCircles", path: "/synccircles", icon: Users },
  { name: "SyncSmart", path: "/syncsmart", icon: Zap },
  { name: "SyncBudget", path: "/syncbudget", icon: Wallet },
  { name: "SyncPulse", path: "/syncpulse", icon: CalendarClock },
  { name: "SyncFocus", path: "/syncfocus", icon: BookOpen },
  { name: "SyncPass", path: "/syncpass", icon: Ticket },
  { name: "SyncCredits", path: "/synccredits", icon: Coins },
  { name: "MicroMarkets", path: "/micromarkets", icon: ChartNoAxesCombined },
];

function Sidebar() {
  return (
    <aside className="flex min-h-screen w-16 shrink-0 flex-col border-r border-slate-200 bg-white p-2 sm:w-64 sm:p-5">
      <div className="mb-8 flex items-center justify-center sm:mb-10 sm:justify-start sm:gap-3">
        <div className="bg-orange-500 p-2 rounded-xl text-white">
          <GraduationCap size={25} />
        </div>

        <div className="hidden sm:block">
          <h1 className="text-xl font-bold text-slate-900">CampusSync</h1>
          <p className="text-xs text-slate-500">Smart Campus Living</p>
        </div>
      </div>

      <p className="mb-4 hidden text-xs font-semibold uppercase text-slate-400 sm:block">
        Main Menu
      </p>

      <nav className="space-y-2 flex-1">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              aria-label={item.name}
              title={item.name}
              className={({ isActive }) =>
                `flex items-center justify-center gap-3 rounded-xl px-2 py-3 text-sm font-medium transition sm:justify-start sm:px-3 ${
                  isActive
                    ? "bg-orange-50 text-orange-600"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Icon size={19} aria-hidden="true" />
              <span className="hidden sm:inline">{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t pt-4">
        <button
          title="Settings"
          aria-label="Settings"
          className="flex w-full items-center justify-center gap-3 rounded-xl px-2 py-2 text-sm text-slate-500 transition hover:bg-slate-100 sm:justify-start sm:px-3"
        >
          <Settings size={19} aria-hidden="true" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
