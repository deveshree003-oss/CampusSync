import {
  BrowserRouter,
  Route,
  Routes,
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import SyncScan from "./pages/SyncScan";
import SyncPulse from "./pages/SyncPulse";
import SyncCircles from "./pages/SyncCircles";
import SyncPass from "./pages/SyncPass";
import SyncCredits from "./pages/SyncCredits";
import SyncSmart from "./pages/SyncSmart";
import SyncBudget from "./pages/SyncBudget";
import SyncPredict from "./pages/SyncPredict";
import SyncFocus from "./pages/SyncFocus";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route
            path="/"
            element={<Dashboard />}
          />

          <Route
            path="/syncscan"
            element={<SyncScan />}
          />

          <Route
            path="/synccircles"
            element={<SyncCircles />}
          />

          <Route
            path="/syncsmart"
            element={<SyncSmart />}
          />

          <Route
            path="/syncbudget"
            element={<SyncBudget />}
          />

          <Route
            path="/syncpulse"
            element={<SyncPulse />}
          />

          <Route
            path="/syncpredict"
            element={<SyncPredict />}
          />

          <Route
            path="/syncfocus"
            element={<SyncFocus />}
          />

          <Route
            path="/syncpass"
            element={<SyncPass />}
          />

          <Route
            path="/synccredits"
            element={<SyncCredits />}
          />

          <Route
            path="/micromarkets"
            element={<h1>MicroMarkets</h1>}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;