import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import {
  ShieldAlert,
  FileCheck2,
  AlertTriangle,
  FolderOpen,
  Terminal,
  Activity,
  Bell,
  Radio
} from "lucide-react";

interface DashboardData {
  stats: {
    totalIncidents: number;
    resolvedIncidents: number;
    activeInvestigations: number;
    criticalAlertsCount: number;
    incidentsChangePercent: number;
    resolutionRate: number;
  };
  criticalAlerts: Array<{
    id: string;
    type: string;
    desc: string;
    time: string;
    severity: "critical" | "warning" | "info";
  }>;
  recentLogs: Array<{
    id: number;
    actor: string;
    action: string;
    timestamp: string;
  }>;
}

interface LiveNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: "critical" | "high" | "medium" | "low";
  timestamp: string;
}

export const formatAlertTime = (timeStr: string): string => {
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

export const Dashboard: React.FC = () => {
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ["dashboardStats"],
    queryFn: () => api.get("/analytics/dashboard-stats").then((res) => res.data),
    refetchInterval: 30000, // Sync every 30s
  });

  const [liveNotifications, setLiveNotifications] = useState<LiveNotification[]>([]);
  const [showToast, setShowToast] = useState<LiveNotification | null>(null);

  // Connect to Real-time Notifications WebSocket
  useEffect(() => {
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const apiBaseUrl = api.defaults.baseURL || "";
    let wsUrl = "";
    
    if (apiBaseUrl.startsWith("http")) {
      const urlObj = new URL(apiBaseUrl);
      const wsHost = urlObj.host;
      const wsProto = urlObj.protocol === "https:" ? "wss:" : "ws:";
      wsUrl = `${wsProto}//${wsHost}/api/dashboard/notifications/ws`;
    } else {
      wsUrl = `${wsProtocol}//${host}/api/dashboard/notifications/ws`;
    }
    
    console.log("Connecting to WebSocket:", wsUrl);
    const socket = new WebSocket(wsUrl);
    
    socket.onmessage = (event) => {
      try {
        const newNotif = JSON.parse(event.data);
        setLiveNotifications((prev) => {
          if (prev.some((n) => n.id === newNotif.id)) return prev;
          return [newNotif, ...prev];
        });
        
        // Push notification alerts to command center toast if they are dynamic feeds
        if (newNotif.id.startsWith("NOTIF-DS-")) {
          setShowToast(newNotif);
          setTimeout(() => {
            setShowToast((current) => current?.id === newNotif.id ? null : current);
          }, 6000);
        }
      } catch (e) {
        console.error("Error parsing websocket message:", e);
      }
    };
    
    socket.onerror = (err) => {
      console.error("WebSocket connection error:", err);
    };
    
    return () => {
      socket.close();
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-cyan-500/25 border-t-cyan-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-950/20 border border-rose-900/30 text-rose-400 rounded-xl text-center font-mono">
        <p>COULD NOT RETRIEVE DATA FEED FROM INTEL CORE SERVER</p>
      </div>
    );
  }

  const { stats, criticalAlerts, recentLogs } = data;

  // Merge rest alerts and live notifications
  const mergedAlerts = [
    ...liveNotifications.map(n => ({
      id: n.id,
      type: n.type,
      desc: n.message,
      time: n.timestamp,
      severity: n.severity === "high" || n.severity === "critical" ? "critical" : "warning"
    })),
    ...criticalAlerts.map(a => ({
      id: a.id,
      type: a.type,
      desc: a.desc,
      time: a.time,
      severity: a.severity
    }))
  ];

  return (
    <div className="space-y-6 relative">
      {/* Real-time Slide-in Floating Toast Overlay */}
      {showToast && (
        <div className="fixed top-20 right-6 z-50 max-w-sm w-full bg-slate-900/95 border border-cyan-500/30 rounded-xl p-4 shadow-2xl backdrop-blur-md transition-all">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2">
              <span className={`w-2 h-2 rounded-full animate-ping ${
                showToast.severity === "critical" ? "bg-rose-500" : "bg-cyan-400"
              }`} />
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest font-mono">
                REAL-TIME THREAT DETECTED
              </span>
            </div>
            <button
              onClick={() => setShowToast(null)}
              className="text-slate-400 hover:text-slate-200 text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>
          <h4 className="text-xs font-bold text-slate-100 font-mono mt-2 uppercase">
            {showToast.title}
          </h4>
          <p className="text-[11px] text-slate-350 leading-relaxed font-mono mt-1">
            {showToast.message}
          </p>
          <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono mt-3">
            <span>TYPE: {showToast.type}</span>
            <span>{formatAlertTime(showToast.timestamp)}</span>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
            Tactical Command Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            SYSTEM STATUS: OK // DATABASE ONLINE // ROLE VALIDATED
          </p>
        </div>

        {/* Real-time sync badge */}
        <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-500 font-mono font-bold animate-pulse">
          <Radio className="w-3.5 h-3.5" />
          <span>LIVE BROADCAST FEED</span>
        </div>
      </div>

      {/* Grid Counters */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Incidents */}
        <div className="p-5 rounded-xl glass-card relative overflow-hidden transition-all hover:scale-[1.01] hover:border-slate-300 dark:hover:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                TOTAL INCIDENTS
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-800 dark:text-slate-100 mt-2">
                {stats.totalIncidents}
              </h3>
            </div>
            <div className="bg-blue-500/10 text-blue-500 p-2.5 rounded-lg border border-blue-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-rose-500 font-mono">
            <span>+{stats.incidentsChangePercent}%</span>
            <span className="text-slate-400 dark:text-slate-500 ml-2">This billing cycle</span>
          </div>
        </div>

        {/* Incidents Resolved */}
        <div className="p-5 rounded-xl glass-card relative overflow-hidden transition-all hover:scale-[1.01] hover:border-slate-300 dark:hover:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                RESOLVED CASES
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-800 dark:text-slate-100 mt-2">
                {stats.resolvedIncidents}
              </h3>
            </div>
            <div className="bg-emerald-500/10 text-emerald-500 p-2.5 rounded-lg border border-emerald-500/20">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full"
                style={{ width: `${stats.resolutionRate}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1.5">
              <span>RESOLUTION RATE</span>
              <span>{stats.resolutionRate}%</span>
            </div>
          </div>
        </div>

        {/* Active Investigations */}
        <div className="p-5 rounded-xl glass-card relative overflow-hidden transition-all hover:scale-[1.01] hover:border-slate-300 dark:hover:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                ACTIVE CASES
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-800 dark:text-slate-100 mt-2">
                {stats.activeInvestigations}
              </h3>
            </div>
            <div className="bg-cyan-500/10 text-cyan-500 p-2.5 rounded-lg border border-cyan-500/20">
              <FolderOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-cyan-500 font-mono">
            <span>Live Sync</span>
            <span className="w-2 h-2 rounded-full bg-cyan-500 ml-2 animate-ping"></span>
          </div>
        </div>

        {/* Critical Alerts Counter */}
        <div className="p-5 rounded-xl glass-card relative overflow-hidden transition-all hover:scale-[1.01] hover:border-slate-300 dark:hover:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                CRITICAL THREATS
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-800 dark:text-rose-400 mt-2">
                {mergedAlerts.length}
              </h3>
            </div>
            <div className="bg-rose-500/10 text-rose-500 p-2.5 rounded-lg border border-rose-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-rose-500 font-mono animate-pulse">
            <span>SURVEILLANCE FEED DISPATCH</span>
          </div>
        </div>
      </div>

      {/* Main Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Intelligence Alerts */}
        <div className="lg:col-span-2 glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-cyan-500" />
              <h2 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
                Critical Surveillance Feed
              </h2>
            </div>
            <span className="text-[9px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 font-mono font-semibold animate-pulse border border-rose-500/20">
              LIVE BROADCAST
            </span>
          </div>

          <div className="space-y-3.5 flex-1 max-h-[450px] overflow-y-auto pr-1">
            {mergedAlerts.map((alert, idx) => (
              <div
                key={`${alert.id}-${idx}`}
                className={`p-3.5 rounded-lg border flex justify-between items-start ${
                  alert.severity === "critical"
                    ? "bg-rose-500/5 border-rose-500/25 text-rose-500/90 dark:text-rose-400"
                    : alert.severity === "warning"
                    ? "bg-amber-500/5 border-amber-500/20 text-amber-600 dark:text-amber-400"
                    : "bg-blue-500/5 border-blue-500/20 text-slate-700 dark:text-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-xs uppercase tracking-wide">
                      [{alert.type}]
                    </span>
                    <span className="text-[10px] opacity-60 font-mono">{alert.id}</span>
                  </div>
                  <p className="text-xs mt-1.5 font-sans leading-relaxed text-slate-800 dark:text-slate-200">
                    {alert.desc}
                  </p>
                </div>
                <span className="text-[9px] font-mono opacity-70 whitespace-nowrap ml-4">
                  {formatAlertTime(alert.time)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Security Audit Logs */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2 mb-4 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Terminal className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h2 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              Terminal Audit Log
            </h2>
          </div>

          <div className="space-y-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
            {recentLogs.map((log) => (
              <div key={log.id} className="border-b border-slate-200 dark:border-slate-850 pb-2 last:border-0 last:pb-0">
                <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
                  <span className="capitalize font-bold text-cyan-600 dark:text-cyan-500">
                    @{log.actor}
                  </span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  {log.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
