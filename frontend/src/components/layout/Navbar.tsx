import React from "react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { Shield, Sun, Moon, LogOut, Bell, Radio } from "lucide-react";

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case "Admin":
        return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      case "Supervisor":
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      case "Investigator":
        return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
      case "Analyst":
      default:
        return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
    }
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40 transition-colors duration-300">
      {/* Title / Logo Context */}
      <div className="flex items-center space-x-3">
        <div className="bg-blue-600 dark:bg-cyan-500/10 text-blue-600 dark:text-cyan-400 p-2 rounded-lg border border-blue-500/20 hidden md:block">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-display font-bold tracking-wider text-slate-800 dark:text-white text-base">
              RAKSHAK AI
            </span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
          </div>
          <p className="text-[10px] tracking-widest text-slate-400 dark:text-slate-500 uppercase font-mono">
            Intelligence Command Center
          </p>
        </div>
      </div>

      {/* Control Actions / User Data */}
      <div className="flex items-center space-x-4">
        {/* Network Status Radio */}
        <div className="hidden sm:flex items-center space-x-1 px-3 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
          <Radio className="w-3.5 h-3.5 text-cyan-500 animate-pulse" />
          <span>GRID SYNCED</span>
        </div>

        {/* Theme Switcher */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
          title="Toggle System Environment UI Mode"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Alert Notifications */}
        <button className="relative p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
        </button>

        {/* User Badging */}
        {user && (
          <div className="flex items-center space-x-3 pl-2 border-l border-slate-200 dark:border-slate-800">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 capitalize">
                {user.username}
              </p>
              <span className={`text-[9px] px-2 py-0.5 rounded font-mono font-bold tracking-wide uppercase ${getRoleBadgeStyle(user.role)}`}>
                {user.role}
              </span>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 transition"
              title="Terminate Secure Session"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
