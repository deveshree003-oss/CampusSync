
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import { CartProvider } from "./context/CartContext";
import { CommerceProvider } from "./context/CommerceContext";
import { RewardsProvider } from "./context/RewardsContext";
import { AcademicProvider } from "./context/AcademicContext";
import { StudentProvider } from "./context/StudentContext";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const SyncScan = lazy(() => import("./pages/SyncScan"));
const SyncBudget = lazy(() => import("./pages/SyncBudget"));
const SyncPulse = lazy(() => import("./pages/SyncPulse"));
const SyncFocus = lazy(() => import("./pages/SyncFocus"));
const SyncCircles = lazy(() => import("./pages/SyncCircles"));
const SyncSmart = lazy(() => import("./pages/SyncSmart"));
const SyncPass = lazy(() => import("./pages/SyncPass"));
const SyncCredits = lazy(() => import("./pages/SyncCredits"));
const MicroMarkets = lazy(() => import("./pages/MicroMarkets"));
const Onboarding = lazy(() => import("./pages/Onboarding"));

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <CommerceProvider>
          <RewardsProvider>
            <AcademicProvider>
              <StudentProvider>
              <Suspense fallback={<div role="status" className="p-8 text-sm text-slate-500">Loading CampusSync…</div>}>
              <Routes>
                <Route element={<MainLayout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/onboarding" element={<Onboarding />} />
                  <Route path="/syncscan" element={<SyncScan />} />
                  <Route path="/synccircles" element={<SyncCircles />} />
                  <Route path="/syncsmart" element={<SyncSmart />} />
                  <Route path="/syncbudget" element={<SyncBudget />} />
                  <Route path="/syncpulse" element={<SyncPulse />} />
                  <Route path="/syncfocus" element={<SyncFocus />} />
                  <Route path="/syncpass" element={<SyncPass />} />
                  <Route path="/synccredits" element={<SyncCredits />} />
                  <Route path="/micromarkets" element={<MicroMarkets />} />
                </Route>
              </Routes>
              </Suspense>
              </StudentProvider>
            </AcademicProvider>
          </RewardsProvider>
        </CommerceProvider>
      </CartProvider>
    </BrowserRouter>
  );
}

export default App
