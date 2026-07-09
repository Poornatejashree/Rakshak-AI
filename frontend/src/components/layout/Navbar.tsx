import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { 
  Shield, Sun, Moon, LogOut, Bell, Radio, 
  ShieldAlert, ShieldCheck, Check, CheckCheck, Trash2, AlertTriangle, Info
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../services/api";


export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // 1. Query notifications
  const { data: alerts = [], isLoading } = useQuery<any[]>({
    queryKey: ["notifications"],
    queryFn: () => api.get("/dashboard/notifications").then((res) => res.data),
    refetchInterval: 20000, // refetch alerts every 20s
    enabled: !!user,
  });

  // 2. Mutations
  const markAsReadMutation = useMutation({
    mutationFn: (id: number) => api.put(`/dashboard/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    }
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => api.put("/dashboard/notifications/read-all"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    }
  });

  const clearAllMutation = useMutation({
    mutationFn: () => api.delete("/dashboard/notifications/clear"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    }
  });

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  // 3. Click outside handler
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const formatAlertTime = (timeStr: string) => {
    try {
      const date = new Date(timeStr);
      if (isNaN(date.getTime())) return timeStr;
      const diffMs = new Date().getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return date.toLocaleDateString();
    } catch (e) {
      return timeStr;
    }
  };

  const getAlertIcon = (type: string, severity: string) => {
    const s = severity.toLowerCase();
    if (s === "critical") return <ShieldAlert className="w-4 h-4 text-rose-500" />;
    if (s === "high") return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    return <Info className="w-4 h-4 text-blue-500" />;
  };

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

        {/* Alert Notifications Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`relative p-2 rounded-lg transition border cursor-pointer ${
              isOpen
                ? "bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-cyan-400"
                : "bg-slate-100 dark:bg-slate-800 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
            }`}
            title="Surveillance Alerts Feed"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 transform translate-x-1.5 -translate-y-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-[8px] text-white font-bold items-center justify-center font-mono">
                  {unreadCount}
                </span>
              </span>
            )}
          </button>

          {/* Dropdown Panel */}
          {isOpen && (
            <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900/98 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 overflow-hidden backdrop-blur-md transition-all">
              {/* Dropdown Header */}
              <div className="p-3.5 border-b border-slate-150 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold font-mono tracking-wider text-slate-700 dark:text-slate-300 uppercase">
                    Surveillance Feed
                  </h3>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                    {unreadCount} UNREAD WARNINGS
                  </p>
                </div>
                
                <div className="flex items-center space-x-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllAsReadMutation.mutate()}
                      className="flex items-center space-x-1 text-[10px] font-bold text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 cursor-pointer font-mono uppercase"
                      title="Mark all as read"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">READ ALL</span>
                    </button>
                  )}
                  {alerts.length > 0 && (
                    <button
                      onClick={() => clearAllMutation.mutate()}
                      className="flex items-center space-x-1 text-[10px] font-bold text-rose-500 hover:text-rose-400 cursor-pointer font-mono uppercase"
                      title="Clear notifications history"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">CLEAR ALL</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Dropdown Body */}
              <div className="max-h-[320px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-0.5">
                {isLoading ? (
                  <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 font-mono flex items-center justify-center space-x-2">
                    <span className="w-4 h-4 border-2 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin"></span>
                    <span>RETRIEVING THREAT MATRIX...</span>
                  </div>
                ) : alerts.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center justify-center space-y-2">
                    <div className="p-2.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      <ShieldCheck className="w-6 h-6 animate-pulse" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono uppercase">
                      Sector Secured
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 max-w-[200px] leading-relaxed">
                      No critical threat vectors detected. All monitoring systems nominal.
                    </p>
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3.5 transition flex items-start space-x-3 text-left relative group ${
                        alert.is_read
                          ? "bg-transparent hover:bg-slate-50 dark:hover:bg-slate-850"
                          : "bg-cyan-500/5 hover:bg-cyan-500/8 dark:bg-cyan-500/4 dark:hover:bg-cyan-500/6 border-l-2 border-cyan-500"
                      }`}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {getAlertIcon(alert.type, alert.severity)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-1.5">
                          <span className="text-[9px] font-bold font-mono tracking-wide text-cyan-600 dark:text-cyan-400 uppercase">
                            [{alert.type}]
                          </span>
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                            {formatAlertTime(alert.timestamp)}
                          </span>
                        </div>
                        
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 font-mono mt-0.5 truncate uppercase">
                          {alert.title}
                        </h4>
                        
                        <p className="text-[10px] text-slate-500 dark:text-slate-450 mt-1 font-mono leading-normal">
                          {alert.message}
                        </p>
                      </div>

                      {/* Read status checkbox trigger */}
                      {!alert.is_read && (
                        <button
                          onClick={() => markAsReadMutation.mutate(alert.id)}
                          className="p-1 rounded bg-slate-100 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-550 dark:bg-slate-800 dark:hover:bg-cyan-500/35 dark:hover:text-cyan-400 cursor-pointer transition opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                          title="Mark as read"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>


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
