import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  BarChart3,
  Map,
  Network,
  TrendingUp,
  FileSpreadsheet,
  Settings,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  MessageSquare,
  Shield,
} from "lucide-react";

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navigationItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Crime Analytics", path: "/analytics", icon: BarChart3, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Crime Hotspots", path: "/hotspots", icon: Map, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Criminal Network", path: "/network", icon: Network, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Crime Prediction", path: "/prediction", icon: TrendingUp, roles: ["Admin", "Analyst", "Supervisor"] },
    { name: "Reports", path: "/reports", icon: FileSpreadsheet, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "CrimeVision AI Chat", path: "/chat", icon: MessageSquare, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Settings", path: "/settings", icon: Settings, roles: ["Admin", "Supervisor"] },
  ];

  const visibleItems = navigationItems.filter(
    (item) => user && item.roles.includes(user.role)
  );

  return (
    <aside
      className={`border-r border-slate-800 bg-slate-950/50 backdrop-blur-xl flex flex-col justify-between transition-all duration-300 relative z-30 h-[calc(100vh-4rem)] sticky top-16 ${
        isCollapsed ? "w-16" : "w-64"
      }`}
      aria-label="Main navigation"
    >
      <div className="py-4">
        {/* Logo / Brand */}
        {!isCollapsed && (
          <div className="px-4 mb-6">
            <div className="flex items-center space-x-3 p-3 bg-slate-900/50 border border-slate-800 rounded-xl">
              <div className="bg-sky-500/10 text-sky-400 p-2.5 rounded-lg border border-sky-500/20">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <span className="font-display font-bold tracking-wider text-slate-100 text-sm">
                  RAKSHAK AI
                </span>
                <p className="text-[10px] tracking-widest text-slate-500 uppercase font-mono mt-0.5">
                  Intelligence Command
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Collapse Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`mx-3 mb-4 p-2 rounded-lg bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all duration-200 ${
            isCollapsed ? "mx-auto" : ""
          }`}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!isCollapsed}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Navigation List */}
        <nav className="space-y-1 px-3" aria-label="Navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }: { isActive: boolean }) =>
                  `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative ${
                    isActive
                      ? "bg-sky-500/10 border border-sky-500/20 text-sky-400"
                      : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 hover:border-slate-700 border border-transparent"
                  }`
                }
              >
                {({ isActive }: { isActive: boolean }) => (
                  <>
                    <Icon className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isActive ? "text-sky-400" : "text-slate-500"
                    }`} aria-hidden="true" />
                    {!isCollapsed && (
                      <span className="font-display font-medium tracking-wide transition-opacity duration-300">
                        {item.name}
                      </span>
                    )}
                    
                    {/* Active indicator */}
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-sky-400 rounded-r-md"></span>
                    )}

                    {/* Tooltip on collapse */}
                    {isCollapsed && (
                      <div className="absolute left-14 bg-slate-900 text-white text-xs px-2 py-1.5 rounded opacity-0 pointer-events-none group-hover:opacity-100 transition duration-150 shadow-xl font-mono whitespace-nowrap z-50 border border-slate-700">
                        {item.name}
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer Profile Preview */}
      {!isCollapsed && user && (
        <div className="p-4 border-t border-slate-800 bg-slate-900/30">
          <div className="flex items-center space-x-3">
            <div className="bg-slate-800 p-2 rounded-full">
              <UserCheck className="w-4 h-4 text-slate-500" aria-hidden="true" />
            </div>
            <div className="overflow-hidden flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                OPERATOR ID
              </p>
              <p className="text-sm text-slate-300 truncate font-medium">
                {user.username}
              </p>
              <p className="text-[10px] text-slate-500 truncate font-mono">
                {user.email}
              </p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-800">
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold font-mono tracking-wide uppercase ${
              user.role === "Admin" ? "bg-rose-500/15 text-rose-400 border border-rose-500/30" :
              user.role === "Supervisor" ? "bg-amber-500/15 text-amber-400 border border-amber-500/30" :
              user.role === "Investigator" ? "bg-sky-500/15 text-sky-400 border border-sky-500/30" :
              "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
            }`}>
              {user.role}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};