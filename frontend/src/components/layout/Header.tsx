import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  User,
  LogOut,
  Menu,
  Sun,
  Search,
  Command,
  Shield,
  ChevronDown,
} from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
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

  // Keyboard shortcut for search (Cmd/Ctrl + K)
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
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to search results or filter current page
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
      setSearchQuery("");
    }
  };

  const mockNotifications = [
    { id: 1, title: "Critical Alert", message: "High-risk pattern detected in Sector 7", time: "2 min ago", type: "critical", read: false },
    { id: 2, title: "New Report", message: "Incident report #INC-2024-0892 submitted", time: "15 min ago", type: "info", read: false },
    { id: 3, title: "Prediction Update", message: "Crime forecast updated for Downtown district", time: "1 hour ago", type: "success", read: true },
    { id: 4, title: "System Maintenance", message: "Scheduled maintenance completed successfully", time: "3 hours ago", type: "info", read: true },
  ];

  const unreadCount = mockNotifications.filter(n => !n.read).length;

  return (
    <header className="h-16 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 sticky top-0 z-40 flex items-center justify-between px-4 lg:px-6">
      {/* Left: Mobile Menu + Search */}
      <div className="flex items-center gap-4 flex-1 lg:hidden">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="relative flex-1 max-w-xs">
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="w-full flex items-center gap-2 px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-400 placeholder-slate-500 focus:border-sky-500/50 focus:bg-sky-500/10 transition-all"
            aria-label="Search"
            aria-expanded={isSearchOpen}
          >
            <Search className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm font-mono">Search...</span>
            <Command className="w-4 h-4 text-slate-500 ml-auto" />
          </button>
          {isSearchOpen && (
            <form onSubmit={handleSearch} className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-xl shadow-xl p-3 z-50 animate-slide-down">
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
                    aria-label="Clear search"
                  >
                    <span className="text-lg">×</span>
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">⌘</kbd>
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">K</kbd>
                <span>to focus</span>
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
        <div className="hidden lg:block relative">
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            ref={searchButtonRef}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all"
            aria-label="Search"
            aria-expanded={isSearchOpen}
          >
            <Search className="w-4 h-4" />
            <span className="text-sm font-mono hidden sm:inline">Search...</span>
            <Command className="w-4 h-4 text-slate-500" />
          </button>
          {isSearchOpen && (
            <form onSubmit={handleSearch} className="absolute right-0 top-full mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-xl p-3 z-50 animate-slide-down">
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
                    aria-label="Clear search"
                  >
                    <span className="text-lg">×</span>
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">⌘</kbd>
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">K</kbd>
                <span>to focus</span>
              </div>
            </form>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative p-2 rounded-lg bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-100 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={isNotificationsOpen}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-[10px] font-bold font-mono rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-50 animate-slide-down overflow-hidden">
              <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                <h3 className="font-display font-semibold text-slate-100">Notifications</h3>
                {unreadCount > 0 && (
                  <button className="text-[10px] text-sky-400 hover:text-sky-300 font-mono uppercase tracking-wider">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {mockNotifications.map((notif) => (
                  <button
                    key={notif.id}
                    className={`w-full p-4 hover:bg-slate-800/50 transition-colors text-left border-b border-slate-800/50 last:border-0 ${
                      !notif.read ? "bg-sky-500/5" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-2 h-2 mt-2 rounded-full flex-shrink-0 ${
                        notif.type === "critical" ? "bg-rose-500" :
                        notif.type === "success" ? "bg-emerald-500" :
                        "bg-sky-500"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${!notif.read ? "text-slate-100" : "text-slate-300"}`}>
                          {notif.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">{notif.message}</p>
                        <p className="text-[10px] text-slate-600 mt-1 font-mono">{notif.time}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="p-3 border-t border-slate-700">
                <button className="w-full text-center text-sm text-sky-400 hover:text-sky-300 font-medium">
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-sky-500/50 hover:bg-sky-500/10 transition-all"
            aria-label="User menu"
            aria-expanded={isProfileOpen}
          >
            <div className="w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center">
              <User className="w-4 h-4 text-sky-400" />
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-slate-100 truncate max-w-[140px]">
                {user?.username || "Operator"}
              </p>
              <p className="text-[10px] text-slate-500 font-mono truncate max-w-[140px]">
                {user?.role || "Analyst"}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-500 hidden md:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-50 animate-scale-in overflow-hidden">
              <div className="p-4 border-b border-slate-700">
                <p className="text-sm font-medium text-slate-100">{user?.username}</p>
                <p className="text-xs text-slate-500 font-mono">{user?.email}</p>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wide uppercase mt-2 ${
                  user?.role === "Admin" ? "bg-rose-500/15 text-rose-400 border border-rose-500/30" :
                  user?.role === "Supervisor" ? "bg-amber-500/15 text-amber-400 border border-amber-500/30" :
                  user?.role === "Investigator" ? "bg-sky-500/15 text-sky-400 border border-sky-500/30" :
                  "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                }`}>
                  {user?.role}
                </span>
              </div>
              <nav className="py-2">
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/50 hover:text-slate-100 transition-colors">
                  <User className="w-4 h-4" />
                  Profile
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/50 hover:text-slate-100 transition-colors">
                  <Shield className="w-4 h-4" />
                  Security
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/50 hover:text-slate-100 transition-colors">
                  <Sun className="w-4 h-4" />
                  Appearance
                </button>
              </nav>
              <div className="border-t border-slate-700 p-2">
                <button
                  onClick={() => { logout(); navigate("/login"); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors rounded-lg"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};