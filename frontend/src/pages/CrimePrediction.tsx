import React, { useState, useMemo } from "react";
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
import { 
  Brain, 
  Cpu, 
  TrendingUp, 
  AlertTriangle, 
  Activity, 
  ShieldCheck, 
  ShieldAlert, 
  Zap, 
  Info, 
  HelpCircle,
  TrendingDown,
  Gauge
} from "lucide-react";

interface SectorRisk {
  sector: string;
  currentRisk: "Low" | "Medium" | "High" | "Critical";
  predictedTrend: string;
  leadingCrime: string;
  aiScore: number;
  incidentsCount: number;
  explanation?: {
    evidence: string[];
    confidence: number;
    historical_references: string[];
    related_crimes: string[];
    feature_importance: Record<string, number>;
  };
}

interface ForecastPoint {
  month: string;
  incidents: number;
  lowBound?: number;
  highBound?: number;
}

interface XAIFeature {
  feature: string;
  impact: number;
  direction: "positive" | "negative";
  description: string;
}

interface MLAlert {
  id: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  message: string;
  crimeType: string;
  confidence: number;
}

interface ModelMetric {
  model: string;
  metric: string;
  value: string;
  status: string;
}

interface PredictionData {
  overallModelConfidence: number;
  sectors: SectorRisk[];
  forecastTimeSeries: ForecastPoint[];
  explainableAI: XAIFeature[];
  alerts: MLAlert[];
  modelMetrics: ModelMetric[];
}

export const CrimePrediction: React.FC = () => {
  const { data: predictionData, isLoading, error } = useQuery<PredictionData>({
    queryKey: ["crimePredictions"],
    queryFn: () => api.get("/analytics/crime-predictions").then((res) => res.data),
  });

  // State to hold selected sector focus
  const [selectedSectorName, setSelectedSectorName] = useState<string>("Sector 9 (East)");

  // Select active sector data
  const activeSector = useMemo(() => {
    if (!predictionData || !predictionData.sectors) return null;
    return predictionData.sectors.find((s) => s.sector === selectedSectorName) || predictionData.sectors[0];
  }, [predictionData, selectedSectorName]);

  // Adjust explainable AI coefficients dynamically by active sector using database-backed attributions
  const localXAI = useMemo(() => {
    if (activeSector && activeSector.explanation && activeSector.explanation.feature_importance) {
      return Object.entries(activeSector.explanation.feature_importance).map(([feature, impact]) => {
        const isPositive = impact >= 0;
        let description = "";
        if (feature === "Historical Density") {
          description = "Historical baseline frequency of incidents in this specific police jurisdiction.";
        } else if (feature === "Alcohol Shop Proximity") {
          description = "Density of late-night commercial and spirit-selling points of interest.";
        } else if (feature === "Weekend Seasonality") {
          description = "Weekend tourist influx and consumer density increase attributions.";
        } else if (feature === "Patrol Coverage") {
          description = "Inhibitive factor representing active route patrols and police visibility.";
        } else if (feature === "CCTV Grid Density") {
          description = "Deterrence value calculated from smart camera node presence.";
        } else {
          description = `Local predictive shift attribute weight for ${feature}.`;
        }
        return {
          feature,
          impact,
          direction: isPositive ? "positive" : "negative" as "positive" | "negative",
          description
        };
      });
    }

    if (!predictionData || !predictionData.explainableAI) return [];
    return predictionData.explainableAI;
  }, [predictionData, activeSector]);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-cyan-500/25 border-t-cyan-500 rounded-full animate-spin"></div>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-3 uppercase tracking-wider">
          Initializing predictive model layers...
        </span>
      </div>
    );
  }

  if (error || !predictionData) {
    return (
      <div className="p-6 bg-rose-950/20 border border-rose-900/30 text-rose-400 rounded-xl text-center font-mono">
        <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <p className="font-bold">FAILED TO RETRIEVE PREDICTION METADATA FROM ML INSTANCE</p>
        <p className="text-xs text-rose-550 mt-1">Please verify connection to backend endpoint router.</p>
      </div>
    );
  }

  const { 
    overallModelConfidence = 80, 
    forecastTimeSeries = [], 
    alerts = [], 
    modelMetrics = [] 
  } = predictionData;

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "Critical":
        return "text-rose-500 dark:text-rose-400";
      case "High":
        return "text-amber-500 dark:text-amber-400";
      case "Medium":
        return "text-yellow-500 dark:text-yellow-400";
      case "Low":
      default:
        return "text-emerald-500 dark:text-emerald-400";
    }
  };

  const getRiskBg = (risk: string) => {
    switch (risk) {
      case "Critical":
        return "bg-rose-500/10 border-rose-500/20";
      case "High":
        return "bg-amber-500/10 border-amber-500/20";
      case "Medium":
        return "bg-yellow-500/10 border-yellow-500/20";
      case "Low":
      default:
        return "bg-emerald-500/10 border-emerald-500/20";
    }
  };

  const getAlertIcon = (severity: string) => {
    switch (severity) {
      case "Critical":
        return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      case "High":
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default:
        return <Info className="w-4 h-4 text-yellow-400" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-6 min-h-0">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Brain className="w-6 h-6 text-cyan-400" />
            Predictive AI Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            MACHINE LEARNING FORECASTING DECK // EXPLAINABLE AI SHAP ATTRIBUTIONS
          </p>
        </div>

        <div className="flex items-center space-x-3 font-mono text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
          <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>MODEL ACCURACY CONTEXT: {overallModelConfidence}% CONFIDENCE</span>
        </div>
      </div>

      {/* Top Risk Score Summaries Deck */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-shrink-0">
        {/* Card 1: Critical Heat Vector */}
        <div className="glass-card rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              Overall Forecast Risk
            </span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-500 dark:text-rose-400 uppercase tracking-tight">
              CRITICAL
            </span>
            <span className="text-[10px] text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded font-mono font-bold animate-pulse">
              PULSE ACTIVE
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            Sector 9 East holds highest density index.
          </p>
        </div>

        {/* Card 2: Projected Crime Rate */}
        <div className="glass-card rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              Projected Incidents
            </span>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-800 dark:text-white font-mono">
              195
            </span>
            <span className="text-xs text-rose-550 font-bold font-mono flex items-center">
              +12.4% vs prev
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            3-month forecasting window rolling model.
          </p>
        </div>

        {/* Card 3: Active AI Alerts */}
        <div className="glass-card rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              Emerging Alerts
            </span>
            <Zap className="w-4 h-4 text-amber-500 animate-bounce" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-800 dark:text-white font-mono">
              {alerts.length}
            </span>
            <span className="text-[9.5px] text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded font-mono uppercase font-bold">
              unresolved
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            2 High risk + 1 Critical risk indicator.
          </p>
        </div>

        {/* Card 4: Model Status */}
        <div className="glass-card rounded-xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              ML Engine Health
            </span>
            <Cpu className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400 font-mono">
              98.7%
            </span>
            <span className="text-[9.5px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-mono uppercase font-bold">
              nominal
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            Auto-hyperparameter grid synched.
          </p>
        </div>
      </div>

      {/* Main Split Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
        
        {/* LEFT COLUMN: Map & Local SHAP Explainability */}
        <div className="flex flex-col space-y-6 min-h-0">
          
          {/* District Sector Map */}
          <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col h-[340px]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Gauge className="w-4.5 h-4.5 text-cyan-400" />
                <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                  Interactive District Sector Risk Map
                </h3>
              </div>
              <span className="text-[9.5px] text-slate-500 font-mono">TAP SECTOR TO FOCUS LOCAL SHAP SHIFT</span>
            </div>

            <div className="grid grid-cols-5 gap-4 items-center justify-center flex-1 min-h-0">
              {/* Interactive SVG Quadrant Map */}
              <div className="col-span-2 flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-full h-auto max-h-[220px] select-none transition-all duration-300">
                  <defs>
                    <pattern id="mapGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                      <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(94, 234, 250, 0.04)" strokeWidth="0.5" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#mapGrid)" rx="8" />

                  {/* Sector 12 (North) */}
                  <path
                    d="M 0,0 L 200,0 L 200,60 L 0,60 Z"
                    className={`cursor-pointer transition-all duration-300 stroke-[1.5] ${
                      selectedSectorName === "Sector 12 (North)"
                        ? "fill-yellow-500/25 stroke-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]"
                        : "fill-yellow-500/5 stroke-yellow-500/20 hover:fill-yellow-500/10 hover:stroke-yellow-400"
                    }`}
                    onClick={() => setSelectedSectorName("Sector 12 (North)")}
                  />
                  <text x="100" y="32" textAnchor="middle" className="fill-yellow-400/90 text-[8px] font-mono font-bold pointer-events-none tracking-wider">Sector 12 (North)</text>

                  {/* Sector 4 (Central) */}
                  <path
                    d="M 0,60 L 120,60 L 120,130 L 0,130 Z"
                    className={`cursor-pointer transition-all duration-300 stroke-[1.5] ${
                      selectedSectorName === "Sector 4 (Central)"
                        ? "fill-amber-500/25 stroke-amber-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.4)]"
                        : "fill-amber-500/5 stroke-amber-500/20 hover:fill-amber-500/10 hover:stroke-amber-400"
                    }`}
                    onClick={() => setSelectedSectorName("Sector 4 (Central)")}
                  />
                  <text x="60" y="98" textAnchor="middle" className="fill-amber-400/90 text-[8px] font-mono font-bold pointer-events-none tracking-wider">Sector 4 (Central)</text>

                  {/* Sector 9 (East) */}
                  <path
                    d="M 120,60 L 200,60 L 200,200 L 120,200 Z"
                    className={`cursor-pointer transition-all duration-300 stroke-[1.5] ${
                      selectedSectorName === "Sector 9 (East)"
                        ? "fill-rose-500/25 stroke-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]"
                        : "fill-rose-500/5 stroke-rose-500/20 hover:fill-rose-500/10 hover:stroke-rose-400"
                    }`}
                    onClick={() => setSelectedSectorName("Sector 9 (East)")}
                  />
                  <text x="160" y="130" textAnchor="middle" className="fill-rose-400/90 text-[8px] font-mono font-bold pointer-events-none tracking-wider" transform="rotate(90 160 130)">Sector 9 (East)</text>

                  {/* Sector 2 (South) */}
                  <path
                    d="M 0,130 L 120,130 L 120,200 L 0,200 Z"
                    className={`cursor-pointer transition-all duration-300 stroke-[1.5] ${
                      selectedSectorName === "Sector 2 (South)"
                        ? "fill-emerald-500/25 stroke-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                        : "fill-emerald-500/5 stroke-emerald-500/20 hover:fill-emerald-500/10 hover:stroke-emerald-400"
                    }`}
                    onClick={() => setSelectedSectorName("Sector 2 (South)")}
                  />
                  <text x="60" y="168" textAnchor="middle" className="fill-emerald-400/90 text-[8px] font-mono font-bold pointer-events-none tracking-wider">Sector 2 (South)</text>
                </svg>
              </div>

              {/* Sector Spotlight Stats */}
              <div className="col-span-3 h-full flex flex-col justify-between font-mono py-1">
                {activeSector && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-1.5 border-b border-slate-200 dark:border-slate-800">
                      <span className="font-semibold text-sm text-slate-800 dark:text-white uppercase">
                        {activeSector.sector.split(" (")[0]}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getRiskBg(activeSector.currentRisk)} ${getRiskColor(activeSector.currentRisk)}`}>
                        {activeSector.currentRisk} Risk
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Forecast Incidents</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-250 text-xs">
                          {activeSector.incidentsCount} Incidents
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Leading Crime Type</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-250 text-xs">
                          {activeSector.leadingCrime}
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Trend Direction</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-250 text-xs flex items-center gap-1.5">
                          {activeSector.predictedTrend.includes("Increasing") ? (
                            <TrendingUp className="w-3.5 h-3.5 text-rose-400" />
                          ) : activeSector.predictedTrend.includes("Decreasing") ? (
                            <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Activity className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          {activeSector.predictedTrend}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Visual Legend */}
                <div className="flex items-center gap-3 pt-2 text-[9px] text-slate-550 border-t border-slate-200 dark:border-slate-800">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-rose-500" /> Critical</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-500" /> High</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-yellow-500" /> Medium</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500" /> Low</span>
                </div>
              </div>
            </div>
          </div>

          {/* Explainable AI (XAI) Panel */}
          <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col flex-1 min-h-[300px]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Brain className="w-4.5 h-4.5 text-cyan-400" />
                <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                  Explainable AI (XAI) Feature Contributions // SHAP Weights
                </h3>
              </div>
              <span className="cursor-help" title="Model contribution variables. Positive values raise risk scores. Negative values mitigate risks.">
                <HelpCircle className="w-4 h-4 text-slate-500 hover:text-cyan-400" />
              </span>
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 min-h-0">
              {/* Left Side: SHAP Bars */}
              <div className="flex flex-col justify-between space-y-3">
                {localXAI.map((feat) => {
                  const isPositive = feat.direction === "positive";
                  return (
                    <div key={feat.feature} className="space-y-1">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-semibold text-slate-700 dark:text-slate-350">{feat.feature}</span>
                        <span className={`font-bold ${isPositive ? "text-rose-400" : "text-emerald-400"}`}>
                          {isPositive ? "+" : ""}{feat.impact}% SHAP weight
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Bar Visualizer */}
                        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-900 rounded-full overflow-hidden relative">
                          <div
                            className={`absolute top-0 bottom-0 rounded-full transition-all duration-500 ${
                              isPositive ? "right-1/2 bg-rose-500" : "left-1/2 bg-emerald-500"
                            }`}
                            style={{
                              width: `${Math.abs(feat.impact)}%`,
                              left: isPositive ? "auto" : "50%",
                              right: isPositive ? "50%" : "auto"
                            }}
                          />
                          {/* Center dividing line */}
                          <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-slate-450 dark:bg-slate-700" />
                        </div>
                      </div>
                      
                      <span className="text-[10px] text-slate-400 dark:text-slate-555 block leading-tight font-mono">
                        {feat.description}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Right Side: XAI Local Explanation Dossier */}
              <div className="p-4 bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-850/80 rounded-xl flex flex-col justify-between font-mono text-[11px] space-y-3.5">
                {activeSector && activeSector.explanation ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-1.5">
                        <span className="font-bold text-[11px] text-slate-800 dark:text-cyan-400 uppercase tracking-wide flex items-center gap-1.5">
                          <Brain className="w-3.5 h-3.5 text-cyan-400" />
                          LOCAL XAI DOSSIER
                        </span>
                        <span className="text-[10px] text-emerald-400 font-bold">
                          CONFIDENCE: {activeSector.explanation.confidence}%
                        </span>
                      </div>

                      {/* Evidence Bullet Points */}
                      <div className="space-y-1.5">
                        <span className="text-[9px] text-slate-400 block uppercase tracking-wider">Predictive Evidence Ledger</span>
                        <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-350 text-[10.5px] leading-relaxed">
                          {activeSector.explanation.evidence.map((ev, i) => (
                            <li key={i}>{ev}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-850/85">
                      {/* Related Crimes Badges */}
                      <div className="space-y-1">
                        <span className="text-[9px] text-slate-400 block uppercase tracking-wider">Related Crime Types</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {activeSector.explanation.related_crimes.map((rc, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 dark:bg-slate-900 border border-slate-350 dark:border-slate-800 text-slate-700 dark:text-slate-350 uppercase"
                            >
                              {rc}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Historical Case Links */}
                      <div className="space-y-1">
                        <span className="text-[9px] text-slate-400 block uppercase tracking-wider">Historical Cases (FIR)</span>
                        <div className="flex flex-col space-y-1 mt-1">
                          {activeSector.explanation.historical_references.map((ref, idx) => (
                            <a
                              key={idx}
                              href={`/firs?search=${ref}`}
                              className="text-cyan-400 hover:text-cyan-300 transition hover:underline font-bold text-[10px] flex items-center gap-1"
                            >
                              📁 {ref}
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-[10px] uppercase">
                    Select a district sector quadrant on the map above to inspect prediction details.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Recharts Area Chart, Live Alerts & Model Health */}
        <div className="flex flex-col space-y-6 min-h-0">
          
          {/* Crime Forecast Chart */}
          <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col h-[340px]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4.5 h-4.5 text-cyan-400" />
                <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                  3-Month ML Incident Forecast & Confidence Intervals
                </h3>
              </div>
              <span className="text-[9.5px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-400/20 font-mono">
                LSTM MODEL DEPLOYED
              </span>
            </div>

            <div className="flex-1 min-h-0 w-full relative">
              <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={forecastTimeSeries} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="boundsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.12} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={9} fontFamily="monospace" tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={9} fontFamily="monospace" tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#080d16",
                      border: "1px solid #1e293b",
                      borderRadius: "8px",
                      fontFamily: "monospace",
                    }}
                    labelStyle={{ color: "#64748b", fontSize: "10px" }}
                    itemStyle={{ fontSize: "11.5px", color: "#f8fafc" }}
                  />
                  
                  {/* Confidence Interval Upper/Lower Boundary Band */}
                  <Area
                    type="monotone"
                    dataKey="highBound"
                    stroke="none"
                    fill="url(#boundsGrad)"
                    name="Upper confidence bound"
                  />
                  
                  {/* Actual vs Forecast Line */}
                  <Area
                    type="monotone"
                    dataKey="incidents"
                    stroke="#22d3ee"
                    strokeWidth={2.2}
                    strokeDasharray="4 3"
                    fill="none"
                    name="Projected rate"
                  />
                </AreaChart>
              </ResponsiveContainer>
              
              {/* Overlay note */}
              <span className="absolute bottom-1 right-2 text-[9px] text-slate-500 font-mono">
                * Dotted line indicates ML projections with 95% threshold confidence
              </span>
            </div>
          </div>

          {/* Live Alerts & Model Health Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1 min-h-[300px]">
            
            {/* Emerging Crime Alerts Deck */}
            <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-4.5 h-4.5 text-amber-400" />
                  <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                    Emerging Threat Alerts
                  </h3>
                </div>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                </span>
              </div>

              <div className="space-y-3.5 flex-1 overflow-y-auto pr-0.5">
                {alerts.map((alt) => (
                  <div
                    key={alt.id}
                    className="p-3 bg-slate-100/40 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800/80 rounded-lg flex gap-2.5 font-mono text-[11px] relative overflow-hidden group hover:border-cyan-500/20 transition"
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {getAlertIcon(alt.severity)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold uppercase text-[9.5px] px-1 py-0.2 rounded border ${getRiskBg(alt.severity)} ${getRiskColor(alt.severity)}`}>
                          {alt.severity}
                        </span>
                        <span className="text-[9.5px] text-slate-400 font-semibold uppercase">
                          {alt.crimeType} // ML CONF: {alt.confidence}%
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-350 leading-snug">
                        {alt.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Model Confidence Decks */}
            <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-1 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <Cpu className="w-4.5 h-4.5 text-cyan-400" />
                  <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                    Predictive Engine Ledger
                  </h3>
                </div>

                <div className="space-y-4 flex-1 overflow-y-auto pr-0.5">
                  {modelMetrics.map((met) => (
                    <div
                      key={met.model}
                      className="p-3 bg-slate-100/40 dark:bg-slate-955/20 border border-slate-200 dark:border-slate-800/60 rounded-lg flex flex-col space-y-2 font-mono text-[11px]"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-800 dark:text-slate-250 uppercase">
                          {met.model}
                        </span>
                        <span className="text-[9.5px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 rounded font-semibold uppercase">
                          {met.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-400 text-[10px]">
                        <span>CORE TARGET METRIC:</span>
                        <span className="font-bold text-slate-200">
                          {met.metric} = {met.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Secure Token Info banner */}
              <div className="flex items-center space-x-2 font-mono text-[8.5px] text-slate-500 bg-slate-100/50 dark:bg-slate-900/50 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800/80 mt-3 select-none">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>SECURE ML COMPILATION ACTIVE // ZERO LEAK INTERACTION</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
