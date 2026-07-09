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
  MessageSquare
} from "lucide-react";

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navigationItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Crime Analytics", path: "/analytics", icon: BarChart3, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Crime Hotspots", path: "/hotspots", icon: Map, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Criminal Network", path: "/network", icon: Network, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Crime Prediction", path: "/prediction", icon: TrendingUp, roles: ["Admin", "Analyst", "Supervisor"] }, // Restrict prediction slightly
    { name: "Reports", path: "/reports", icon: FileSpreadsheet, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "CrimeVision AI Chat", path: "/chat", icon: MessageSquare, roles: ["Admin", "Investigator", "Analyst", "Supervisor"] },
    { name: "Settings", path: "/settings", icon: Settings, roles: ["Admin", "Supervisor"] }, // Restrict settings
  ];

  // Filter routes based on user role
  const visibleItems = navigationItems.filter(
    (item) => user && item.roles.includes(user.role)
  );

  return (
    <aside
      className={`border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 backdrop-blur-md flex flex-col justify-between transition-all duration-300 relative z-30 h-[calc(100vh-4rem)] sticky top-16 ${
        isCollapsed ? "w-16" : "w-64"
      }`}
    >
      <div className="py-4">
        {/* Collapse Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-full p-1 shadow-md z-50 transition hidden md:block"
        >
          {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>

        {/* Navigation List */}
        <nav className="space-y-1 px-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition duration-200 group relative ${
                    isActive
                      ? "bg-blue-500/10 dark:bg-cyan-500/10 text-blue-600 dark:text-cyan-400"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isActive ? "text-blue-600 dark:text-cyan-400" : "text-slate-500 dark:text-slate-400"
                    }`} />
                    {!isCollapsed && (
                      <span className="font-display font-medium tracking-wide transition-opacity duration-300">
                        {item.name}
                      </span>
                    )}
                    
                    {/* Active highlight glow strip */}
                    {isActive && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 bg-blue-600 dark:bg-cyan-500 rounded-r-md"></span>
                    )}

                    {/* Tooltip on collapse */}
                    {isCollapsed && (
                      <div className="absolute left-14 bg-slate-900 text-white text-xs px-2 py-1.5 rounded opacity-0 pointer-events-none group-hover:opacity-100 transition duration-150 shadow-md font-mono whitespace-nowrap z-50">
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
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/20">
          <div className="flex items-center space-x-2">
            <div className="bg-slate-200 dark:bg-slate-800 p-1.5 rounded-full">
              <UserCheck className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">
                ID NO.
              </p>
              <p className="text-[10px] text-slate-600 dark:text-slate-500 truncate font-mono">
                {user.email}
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
