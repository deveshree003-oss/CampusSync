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
  BrainCircuit,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    name: "SyncScan",
    path: "/syncscan",
    icon: ScanLine,
  },
  {
    name: "SyncCircles",
    path: "/synccircles",
    icon: Users,
  },
  {
    name: "SyncSmart",
    path: "/syncsmart",
    icon: Zap,
  },
  {
    name: "SyncBudget",
    path: "/syncbudget",
    icon: Wallet,
  },
  {
    name: "SyncPulse",
    path: "/syncpulse",
    icon: CalendarClock,
  },
  {
    name: "SyncPredict",
    path: "/syncpredict",
    icon: BrainCircuit,
  },
  {
    name: "SyncFocus",
    path: "/syncfocus",
    icon: BookOpen,
  },
  {
    name: "SyncPass",
    path: "/syncpass",
    icon: Ticket,
  },
  {
    name: "SyncCredits",
    path: "/synccredits",
    icon: Coins,
  },
  {
    name: "MicroMarkets",
    path: "/micromarkets",
    icon: ChartNoAxesCombined,
  },
];

function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-white border-r border-slate-200 p-5 flex flex-col">
      <div className="flex items-center gap-3 mb-10">
        <div className="bg-orange-500 p-2 rounded-xl text-white">
          <GraduationCap size={25} />
        </div>

        <div>
          <h1 className="text-xl font-bold text-slate-900">
            CampusSync
          </h1>

          <p className="text-xs text-slate-500">
            Smart Campus Living
          </p>
        </div>
      </div>

      <p className="text-xs font-semibold text-slate-400 uppercase mb-4">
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
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-orange-50 text-orange-600"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t pt-4">
        <button className="flex items-center gap-3 text-slate-500 text-sm px-3 py-2">
          <Settings size={19} />
          Settings
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;