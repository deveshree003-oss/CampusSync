
import { BrowserRouter, Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import SyncScan from "./pages/SyncScan";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/syncscan" element={<SyncScan />} />
          <Route path="/synccircles" element={<h1>SyncCircles</h1>} />
          <Route path="/syncsmart" element={<h1>SyncSmart</h1>} />
          <Route path="/syncbudget" element={<h1>SyncBudget</h1>} />
          <Route path="/syncpulse" element={<h1>SyncPulse</h1>} />
          <Route path="/syncfocus" element={<h1>SyncFocus</h1>} />
          <Route path="/syncpass" element={<h1>SyncPass</h1>} />
          <Route path="/synccredits" element={<h1>SyncCredits</h1>} />
          <Route path="/micromarkets" element={<h1>MicroMarkets</h1>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App
