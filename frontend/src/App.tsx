import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Login } from "./pages/Login";
import { Unauthorized } from "./pages/Unauthorized";
import { Dashboard } from "./pages/Dashboard";
import { CrimeAnalytics } from "./pages/CrimeAnalytics";
import { CrimeHotspots } from "./pages/CrimeHotspots";
import { CriminalNetwork } from "./pages/CriminalNetwork";
import { CrimePrediction } from "./pages/CrimePrediction";
import { Reports } from "./pages/Reports";
import { Settings } from "./pages/Settings";
import { CrimeVisionChat } from "./pages/CrimeVisionChat";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { ProtectedRoute } from "./components/ui/ProtectedRoute";

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Protected Dashboard Layout Core */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            {/* Shared accessible layouts */}
            <Route path="/" element={<Dashboard />} />
            <Route path="/analytics" element={<CrimeAnalytics />} />
            <Route path="/hotspots" element={<CrimeHotspots />} />
            <Route path="/network" element={<CriminalNetwork />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/chat" element={<CrimeVisionChat />} />

            {/* Role-Specific clearance validation */}
            <Route element={<ProtectedRoute allowedRoles={["Admin", "Analyst", "Supervisor"]} />}>
              <Route path="/prediction" element={<CrimePrediction />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["Admin", "Supervisor"]} />}>
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback routing */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
