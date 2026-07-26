import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  User,
  LogOut,
  Menu,
  Sun,
  Moon,
  Search,
  Command,
  Shield,
  ChevronDown,
  CheckCheck,
  Trash2,
  X,
  ExternalLink,
  AlertTriangle,
  Info,
  CheckCircle2,
} from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  time: string;
  type: "critical" | "info" | "success" | "warning";
  read: boolean;
  link?: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 1,
      title: "Critical Telemetry Alert",
      message: "High-risk anomaly pattern detected in Bengaluru Urban Sector 7",
      time: "2 min ago",
      type: "critical",
      read: false,
      link: "/",
    },
    {
      id: 2,
      title: "New Incident Filed",
      message: "Incident report #INC-2024-0892 submitted by Mysuru Field Station",
      time: "15 min ago",
      type: "warning",
      read: false,
      link: "/reports",
    },
    {
      id: 3,
      title: "ML Forecast Matrix Updated",
      message: "Crime risk trend forecast compiled for Dharwad district",
      time: "1 hour ago",
      type: "success",
      read: true,
      link: "/prediction",
    },
    {
      id: 4,
      title: "Database Sync Complete",
      message: "PostgreSQL & Neo4j criminal relationship nodes synced",
      time: "3 hours ago",
      type: "info",
      read: true,
      link: "/analytics",
    },
  ]);

  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (searchButtonRef.current && !searchButtonRef.current.contains(event.target as Node)) {
        if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
          setIsSearchOpen(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard shortcut for search (Cmd/Ctrl + K) & Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsProfileOpen(false);
        setIsNotificationsOpen(false);
        setSelectedNotification(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/analytics?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
      setSearchQuery("");
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    setNotifications([]);
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    // Mark as read
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    setSelectedNotification(notif);
    setIsNotificationsOpen(false);
  };

  return (
    <header className="h-16 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 sticky top-0 z-40 flex items-center justify-between px-4 lg:px-6">
      {/* Left: Mobile Menu + Search */}
      <div className="flex items-center gap-4 flex-1 lg:hidden">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="relative flex-1 max-w-xs">
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="w-full flex items-center gap-2 px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-400 placeholder-slate-500 focus:border-sky-500/50 focus:bg-sky-500/10 transition-all cursor-pointer"
            aria-label="Search"
          >
            <Search className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm font-mono">Search...</span>
            <Command className="w-4 h-4 text-slate-500 ml-auto" />
          </button>
          {isSearchOpen && (
            <form
              onSubmit={handleSearch}
              className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-xl shadow-xl p-3 z-50 animate-slide-down"
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search incidents, reports, analytics..."
                  className="w-full pl-10 pr-10 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    <span className="text-lg">×</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Center: Brand (Desktop) */}
      <div className="hidden lg:flex items-center justify-center gap-3">
        <div className="bg-sky-500/10 text-sky-400 p-2 rounded-lg border border-sky-500/20">
          <Shield className="w-5 h-5" />
        </div>
        <div className="text-left">
          <span className="font-display font-bold tracking-wider text-slate-100 text-sm">
            RAKSHAK AI COMMAND
          </span>
          <p className="text-[10px] tracking-widest text-slate-500 uppercase font-mono">
            Intelligence Operations Center
          </p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 lg:gap-3">
        {/* Search (Desktop) */}
        <div className="hidden lg:block relative" ref={searchContainerRef}>
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            ref={searchButtonRef}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all cursor-pointer"
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
            <span className="text-sm font-mono hidden sm:inline">Search...</span>
            <Command className="w-4 h-4 text-slate-500" />
          </button>
          {isSearchOpen && (
            <form
              onSubmit={handleSearch}
              className="absolute right-0 top-full mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-xl p-3 z-50 animate-slide-down"
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search incidents, reports, analytics..."
                  className="w-full pl-10 pr-10 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    <span className="text-lg">×</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative p-2 rounded-lg bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-[10px] font-bold font-mono rounded-full flex items-center justify-center animate-pulse text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-slate-950 border border-cyan-500/40 rounded-2xl shadow-2xl z-50 animate-slide-down overflow-hidden font-mono">
              <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-cyan-400" />
                  <h3 className="font-bold text-xs text-white uppercase tracking-wider">
                    Operational Alerts
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3 h-3" /> Mark Read
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="text-[10px] text-slate-500 hover:text-red-400 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/60">
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <button
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`w-full p-3.5 hover:bg-slate-900/80 transition-colors text-left flex items-start gap-3 cursor-pointer ${
                        !notif.read ? "bg-cyan-500/10" : ""
                      }`}
                    >
                      <div className="mt-1 flex-shrink-0">
                        {notif.type === "critical" ? (
                          <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
                        ) : notif.type === "warning" ? (
                          <AlertTriangle className="w-4 h-4 text-orange-400" />
                        ) : notif.type === "success" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Info className="w-4 h-4 text-cyan-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <p className={`text-xs font-bold truncate ${!notif.read ? "text-cyan-300" : "text-slate-200"}`}>
                            {notif.title}
                          </p>
                          <span className="text-[9px] text-slate-500 flex-shrink-0">{notif.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No active notifications
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all cursor-pointer"
            aria-label="User menu"
          >
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 font-bold font-mono text-xs">
              {(user?.username || "Officer Name 1").slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-slate-100 truncate max-w-[140px]">
                {user?.username || "Officer Name 1"}
              </p>
              <p className="text-[10px] text-slate-400 font-mono truncate max-w-[140px]">
                {user?.role || "Admin"}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-500 hidden md:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 bg-slate-950 border border-cyan-500/40 rounded-2xl shadow-2xl z-50 animate-scale-in overflow-hidden font-mono text-xs">
              <div className="p-4 border-b border-slate-800 bg-slate-900/60">
                <p className="font-bold text-slate-100 text-sm">{user?.username || "Officer Name 1"}</p>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">{user?.email || "officer1@rakshak.gov"}</p>
                <span className="inline-block px-2 py-0.5 rounded font-bold uppercase text-[9px] bg-red-500/20 text-red-400 border border-red-500/40 mt-2">
                  {user?.role || "ADMIN"}
                </span>
              </div>

              <nav className="py-1.5">
                {/* PROFILE BUTTON */}
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate("/settings?tab=profile");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-300 hover:bg-cyan-500/15 hover:text-cyan-300 transition-colors text-left cursor-pointer"
                >
                  <User className="w-4 h-4 text-cyan-400" />
                  <span>Profile</span>
                </button>

                {/* SECURITY BUTTON */}
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate("/settings?tab=security");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-300 hover:bg-cyan-500/15 hover:text-cyan-300 transition-colors text-left cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <span>Security</span>
                </button>

                {/* APPEARANCE BUTTON */}
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    toggleTheme();
                  }}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-slate-300 hover:bg-cyan-500/15 hover:text-cyan-300 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {theme === "dark" ? <Moon className="w-4 h-4 text-cyan-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
                    <span>Appearance</span>
                  </div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                    {theme}
                  </span>
                </button>
              </nav>

              <div className="border-t border-slate-800 p-2">
                <button
                  onClick={() => {
                    logout();
                    navigate("/login");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors rounded-xl text-left font-bold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* NOTIFICATION DETAILS DIALOG */}
      {selectedNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in font-mono">
          <div className="relative w-full max-w-md rounded-2xl bg-slate-950 border border-cyan-500/40 p-5 shadow-2xl space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-xs text-white uppercase tracking-wider">
                  Notification Detail
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotification(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-300">{selectedNotification.title}</span>
                <span className="text-[10px] text-slate-500">{selectedNotification.time}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
                {selectedNotification.message}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              {selectedNotification.link && (
                <button
                  onClick={() => {
                    const link = selectedNotification.link!;
                    setSelectedNotification(null);
                    navigate(link);
                  }}
                  className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 hover:bg-cyan-500/30 text-cyan-300 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" /> View Module
                </button>
              )}
              <button
                onClick={() => setSelectedNotification(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};