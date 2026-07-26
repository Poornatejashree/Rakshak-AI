import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  User,
  Shield,
  Palette,
  Lock,
  Fingerprint,
  CheckCircle2,
  Moon,
  Sun,
  Key,
  Save,
  RefreshCw,
  Sliders,
} from "lucide-react";

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTabParam = searchParams.get("tab") || "profile";
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "appearance" | "permissions">(
    (activeTabParam as any) || "profile"
  );

  useEffect(() => {
    if (activeTabParam && ["profile", "security", "appearance", "permissions"].includes(activeTabParam)) {
      setActiveTab(activeTabParam as any);
    }
  }, [activeTabParam]);

  const handleTabChange = (tab: "profile" | "security" | "appearance" | "permissions") => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Form states
  const [profileForm, setProfileForm] = useState({
    username: user?.username || "Officer Name 1",
    email: user?.email || "officer1@rakshak.gov",
    badgeNumber: "RK-8849-KA",
    station: "Bengaluru Central Control Room",
    phone: "+91 98765 43210",
  });

  const [securityForm, setSecurityForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    twoFactorEnabled: true,
  });

  const [accentColor, setAccentColor] = useState("cyan");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    showToast("Profile details updated successfully.");
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (securityForm.newPassword && securityForm.newPassword !== securityForm.confirmPassword) {
      showToast("Error: Passwords do not match.");
      return;
    }
    showToast("Security settings & authentication key re-generated.");
    setSecurityForm({ currentPassword: "", newPassword: "", confirmPassword: "", twoFactorEnabled: securityForm.twoFactorEnabled });
  };

  const permissionMatrix = [
    { module: "General Dashboard Stats", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "Crime Analytics charts", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "Crime Hotspots map", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "Criminal Network Cytoscape", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "ML Prediction forecasting", Admin: "Full", Supervisor: "Full", Investigator: "Deny", Analyst: "Full" },
    { module: "Supervisor Reports approval", Admin: "Full", Supervisor: "Full", Investigator: "Deny", Analyst: "Deny" },
    { module: "Platform Settings / Configs", Admin: "Full", Supervisor: "Full", Investigator: "Deny", Analyst: "Deny" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white flex items-center gap-2.5">
          <Sliders className="w-6 h-6 text-cyan-400" />
          Settings & Operator Preferences
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
          OFFICIAL COMMAND CENTER CONFIGURATION & CLEARANCE DECK
        </p>
      </div>

      {/* Confirmation Toast */}
      {toastMessage && (
        <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/35 text-cyan-400 rounded-lg flex items-center space-x-2.5 text-xs font-mono animate-in fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Tabs Bar */}
      <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => handleTabChange("profile")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all ${
            activeTab === "profile"
              ? "bg-cyan-500/15 border border-cyan-400/40 text-cyan-400 shadow-[0_0_12px_rgba(0,255,255,0.15)]"
              : "text-slate-500 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <User className="w-4 h-4" /> Operator Profile
        </button>

        <button
          onClick={() => handleTabChange("security")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all ${
            activeTab === "security"
              ? "bg-cyan-500/15 border border-cyan-400/40 text-cyan-400 shadow-[0_0_12px_rgba(0,255,255,0.15)]"
              : "text-slate-500 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Shield className="w-4 h-4" /> Security & Key Auth
        </button>

        <button
          onClick={() => handleTabChange("appearance")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all ${
            activeTab === "appearance"
              ? "bg-cyan-500/15 border border-cyan-400/40 text-cyan-400 shadow-[0_0_12px_rgba(0,255,255,0.15)]"
              : "text-slate-500 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Palette className="w-4 h-4" /> HUD & Appearance
        </button>

        <button
          onClick={() => handleTabChange("permissions")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all ${
            activeTab === "permissions"
              ? "bg-cyan-500/15 border border-cyan-400/40 text-cyan-400 shadow-[0_0_12px_rgba(0,255,255,0.15)]"
              : "text-slate-500 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Lock className="w-4 h-4" /> Clearance Matrix
        </button>
      </div>

      {/* 1. OPERATOR PROFILE TAB */}
      {activeTab === "profile" && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="glass-card rounded-xl p-6 border border-slate-200 dark:border-slate-800 space-y-6 max-w-3xl">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 font-bold font-mono text-xl shadow-[0_0_20px_rgba(0,255,255,0.2)]">
                {profileForm.username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-slate-800 dark:text-white">
                  {profileForm.username}
                </h3>
                <p className="font-mono text-xs text-cyan-400 uppercase font-semibold">
                  Clearance Role: {user?.role || "Admin"}
                </p>
                <p className="font-mono text-[10px] text-slate-500">ID: {profileForm.badgeNumber}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Operator Designation Name</label>
                <input
                  type="text"
                  value={profileForm.username}
                  onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Clearance Email</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Badge Number</label>
                <input
                  type="text"
                  value={profileForm.badgeNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, badgeNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Station Base</label>
                <input
                  type="text"
                  value={profileForm.station}
                  onChange={(e) => setProfileForm({ ...profileForm, station: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 hover:bg-cyan-500/30 text-cyan-300 font-mono text-xs font-bold transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" /> Save Profile Details
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 2. SECURITY & AUTH TAB */}
      {activeTab === "security" && (
        <form onSubmit={handleSaveSecurity} className="space-y-6">
          <div className="glass-card rounded-xl p-6 border border-slate-200 dark:border-slate-800 space-y-6 max-w-3xl font-mono text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-5 h-5 text-cyan-400" />
                <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
                  Cryptographic Clearance & Password
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                SECURE (ENCRYPTED)
              </span>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Current Access Password</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  value={securityForm.currentPassword}
                  onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-slate-400 uppercase text-[10px] font-bold">New Password</label>
                  <input
                    type="password"
                    placeholder="Enter new password"
                    value={securityForm.newPassword}
                    onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-slate-400 uppercase text-[10px] font-bold">Confirm New Password</label>
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={securityForm.confirmPassword}
                    onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* 2FA Toggle */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-200">Two-Factor Authentication (2FA)</h4>
                  <p className="text-[10px] text-slate-400">Requires OTP verification on operational login</p>
                </div>
                <input
                  type="checkbox"
                  checked={securityForm.twoFactorEnabled}
                  onChange={(e) => setSecurityForm({ ...securityForm, twoFactorEnabled: e.target.checked })}
                  className="w-5 h-5 accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => showToast("Cryptographic Session Key Re-generated.")}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Re-generate Session Key
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 hover:bg-cyan-500/30 text-cyan-300 font-bold transition flex items-center gap-2"
              >
                <Key className="w-4 h-4" /> Update Security Credentials
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3. APPEARANCE & THEME TAB */}
      {activeTab === "appearance" && (
        <div className="glass-card rounded-xl p-6 border border-slate-200 dark:border-slate-800 space-y-6 max-w-3xl font-mono text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-cyan-400" />
              <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
                HUD Appearance & Visual Theme
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-400 font-bold text-[10px] uppercase">
              Current: {theme} MODE
            </span>
          </div>

          <div className="space-y-6">
            {/* Theme Toggle Card */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {theme === "dark" ? (
                  <Moon className="w-6 h-6 text-cyan-400" />
                ) : (
                  <Sun className="w-6 h-6 text-amber-400" />
                )}
                <div>
                  <h4 className="font-bold text-slate-200">Mode: {theme === "dark" ? "Dark Mode (Cyberpunk HUD)" : "Light Mode (Standard)"}</h4>
                  <p className="text-[10px] text-slate-400">Switch between dark glassmorphism and light tactical interface</p>
                </div>
              </div>
              <button
                onClick={toggleTheme}
                className="px-4 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 hover:bg-cyan-500/30 text-cyan-300 font-bold transition flex items-center gap-2 cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                Switch to {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </button>
            </div>

            {/* HUD Accent Colors */}
            <div className="space-y-2">
              <h4 className="text-slate-400 uppercase text-[10px] font-bold">HUD Primary Neon Accent Color</h4>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { name: "cyan", hex: "#00ffff", bg: "bg-cyan-500/20 border-cyan-400 text-cyan-300" },
                  { name: "emerald", hex: "#10b981", bg: "bg-emerald-500/20 border-emerald-400 text-emerald-300" },
                  { name: "purple", hex: "#a855f7", bg: "bg-purple-500/20 border-purple-400 text-purple-300" },
                  { name: "amber", hex: "#f59e0b", bg: "bg-amber-500/20 border-amber-400 text-amber-300" },
                ].map((c) => (
                  <button
                    key={c.name}
                    onClick={() => {
                      setAccentColor(c.name);
                      showToast(`Accent color set to ${c.name.toUpperCase()}`);
                    }}
                    className={`p-3 rounded-xl border flex items-center justify-between transition-all capitalize font-bold ${
                      accentColor === c.name ? c.bg : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span>{c.name}</span>
                    <div className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: c.hex }} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. PERMISSIONS MATRIX TAB */}
      {activeTab === "permissions" && (
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center space-x-2 mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <Lock className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              Role-Based Access Clearance Matrix
            </h3>
          </div>

          <div className="overflow-x-auto flex-1 font-mono text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="py-2.5 px-4">Module Vector</th>
                  <th className="py-2.5 px-4 text-center">Admin</th>
                  <th className="py-2.5 px-4 text-center">Supervisor</th>
                  <th className="py-2.5 px-4 text-center">Investigator</th>
                  <th className="py-2.5 px-4 text-center">Analyst</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {permissionMatrix.map((row) => (
                  <tr key={row.module} className="hover:bg-slate-100/20 dark:hover:bg-slate-900/5 transition">
                    <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                      {row.module}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-emerald-500 font-bold">{row.Admin}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-emerald-500 font-bold">{row.Supervisor}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.Investigator === "Full" ? (
                        <span className="text-emerald-500 font-bold">Full</span>
                      ) : (
                        <span className="text-rose-500 font-bold">Deny</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.Analyst === "Full" ? (
                        <span className="text-emerald-500 font-bold">Full</span>
                      ) : (
                        <span className="text-rose-500 font-bold">Deny</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
