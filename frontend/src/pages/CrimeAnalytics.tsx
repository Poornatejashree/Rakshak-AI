import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from "recharts";
import { TrendingUp, BarChart4, Filter } from "lucide-react";

interface CrimeType {
  category: string;
  count: number;
  color: string;
}

interface TrendData {
  label: string;
  incidents: number;
  resolved: number;
}

export const CrimeAnalytics: React.FC = () => {
  const [period, setPeriod] = useState<"weekly" | "monthly">("monthly");

  const { data: crimeTypes, isLoading: loadingTypes } = useQuery<CrimeType[]>({
    queryKey: ["crimeTypes"],
    queryFn: () => api.get("/analytics/crime-types").then((res) => res.data),
  });

  const { data: trendData, isLoading: loadingTrends } = useQuery<TrendData[]>({
    queryKey: ["crimeTrends", period],
    queryFn: () =>
      api.get(`/analytics/crime-trends?period=${period}`).then((res) => res.data),
  });

  const isLoading = loadingTypes || loadingTrends;

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-cyan-500/25 border-t-cyan-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
            Incident Analytics Core
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            STATISTICAL COMPILATION ENGINE
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-2.5">
          <div className="flex bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => setPeriod("weekly")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                period === "weekly"
                  ? "bg-blue-600 dark:bg-cyan-500 text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Weekly
            </button>
            <button
              onClick={() => setPeriod("monthly")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                period === "monthly"
                  ? "bg-blue-600 dark:bg-cyan-500 text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Monthly
            </button>
          </div>

          <button className="inline-flex items-center space-x-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <Filter className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Filters</span>
          </button>
        </div>
      </div>

      {/* Grid Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Crime trend AreaChart */}
        <div className="lg:col-span-2 glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center space-x-2 mb-6 pb-2 border-b border-slate-200 dark:border-slate-800">
            <TrendingUp className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              Temporal Crime Density vs Resolutions
            </h3>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="incidentsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                <XAxis
                  dataKey="label"
                  stroke="#64748b"
                  fontSize={10}
                  fontFamily="monospace"
                  tickLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={10}
                  fontFamily="monospace"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: "6px",
                  }}
                  labelStyle={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "10px" }}
                  itemStyle={{ fontSize: "12px" }}
                />
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#incidentsGrad)"
                  name="Total Incidents"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#resolvedGrad)"
                  name="Resolved Cases"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Crime categories BarChart */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center space-x-2 mb-6 pb-2 border-b border-slate-200 dark:border-slate-800">
            <BarChart4 className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              Categorical Breakdown
            </h3>
          </div>

          <div className="h-80 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={crimeTypes} layout="vertical" margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} horizontal={false} />
                <XAxis type="number" stroke="#64748b" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} />
                <YAxis dataKey="category" type="category" stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: "6px",
                  }}
                  itemStyle={{ fontSize: "12px", color: "#f8fafc" }}
                  labelStyle={{ display: "none" }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {crimeTypes?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} opacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
