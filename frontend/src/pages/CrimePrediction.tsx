import React from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import { Brain, Cpu, TrendingUp } from "lucide-react";

interface SectorRisk {
  sector: string;
  currentRisk: "Low" | "Medium" | "High" | "Critical";
  predictedTrend: string;
  leadingCrime: string;
  aiScore: number;
}

interface ForecastPoint {
  month: string;
  incidents: number;
  lowBound?: number;
  highBound?: number;
}

interface PredictionData {
  overallModelConfidence: number;
  sectors: SectorRisk[];
  forecastTimeSeries: ForecastPoint[];
}

export const CrimePrediction: React.FC = () => {
  const { data: predictionData, isLoading, error } = useQuery<PredictionData>({
    queryKey: ["crimePredictions"],
    queryFn: () => api.get("/analytics/crime-predictions").then((res) => res.data),
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-cyan-500/25 border-t-cyan-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !predictionData) {
    return (
      <div className="p-6 bg-rose-950/20 border border-rose-900/30 text-rose-400 rounded-xl text-center font-mono">
        <p>FAILED TO RETRIEVE PREDICTION METADATA FROM ML INSTANCE</p>
      </div>
    );
  }

  const { overallModelConfidence, sectors, forecastTimeSeries } = predictionData;

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "Critical":
        return "text-red-500 dark:text-red-400";
      case "High":
        return "text-orange-500 dark:text-orange-400";
      case "Medium":
        return "text-yellow-500 dark:text-yellow-400";
      case "Low":
      default:
        return "text-emerald-500 dark:text-emerald-400";
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
            Predictive Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            MACHINE LEARNING FORECASTING DECK
          </p>
        </div>

        <div className="flex items-center space-x-2.5 px-3 py-1.5 rounded-lg bg-cyan-500/5 border border-cyan-500/20 text-xs font-semibold text-cyan-400">
          <Brain className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span>MODEL ACCURACY: {overallModelConfidence}%</span>
        </div>
      </div>

      {/* Grid: Forecast & Sector Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Recharts Confidence Interval Area Chart */}
        <div className="lg:col-span-2 glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center space-x-2 mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <TrendingUp className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              3-Month Incident Forecast with Confidence Bounds
            </h3>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastTimeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  {/* Fill gradient for the confidence area bounds band */}
                  <linearGradient id="boundsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={10} fontFamily="monospace" tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} fontFamily="monospace" tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: "6px",
                  }}
                  labelStyle={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "10px" }}
                  itemStyle={{ fontSize: "12px", color: "#f8fafc" }}
                />
                
                {/* Confidence Bound Area */}
                <Area
                  type="monotone"
                  dataKey="highBound"
                  stroke="none"
                  fill="url(#boundsGrad)"
                  name="Confidence Limit (High)"
                />
                <Area
                  type="monotone"
                  dataKey="lowBound"
                  stroke="none"
                  fill="#030712"
                  name="Confidence Limit (Low)"
                />
                
                {/* Projected Line */}
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="none"
                  name="Projected Trend"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: District Sector Risk Matrices */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center space-x-2 mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <Cpu className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              Sector Risk Vectors
            </h3>
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            {sectors.map((sec) => (
              <div
                key={sec.sector}
                className="p-3.5 bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg relative overflow-hidden"
              >
                {/* Background score bar */}
                <div
                  className="absolute bottom-0 left-0 top-0 bg-cyan-500/3 transition-all duration-300 pointer-events-none"
                  style={{ width: `${sec.aiScore}%` }}
                />

                <div className="flex justify-between items-start relative z-10">
                  <span className="font-display font-semibold text-xs text-slate-800 dark:text-slate-200">
                    {sec.sector}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    AI SCORE: {sec.aiScore}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-3 text-[11px] font-mono text-slate-500 relative z-10">
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                      Risk Level
                    </span>
                    <span className={`font-bold uppercase ${getRiskColor(sec.currentRisk)}`}>
                      {sec.currentRisk}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                      ML Trend Projection
                    </span>
                    <span className="text-slate-700 dark:text-slate-300 font-semibold">
                      {sec.predictedTrend}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
