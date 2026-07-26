import { useGlobeStore } from "../../store/globeStore";
import { getIncidentIcon } from "./MarkerLayer";

export function Tooltip() {
  const hoveredIncident = useGlobeStore((state) => state.hoveredIncident);
  const hoverPosition = useGlobeStore((state) => state.hoverPosition);
  const hoveredDistrict = useGlobeStore((state) => state.hoveredDistrict);

  if (!hoverPosition) return null;

  if (hoveredIncident) {
    const severityColors: Record<string, string> = {
      critical: "#ef4444",
      high: "#f97316",
      medium: "#eab308",
      low: "#22c55e",
    };
    const color = severityColors[hoveredIncident.severity] || "#ef4444";
    const icon = getIncidentIcon(hoveredIncident.type, hoveredIncident.title);

    return (
      <div
        className="fixed z-50 pointer-events-none rounded-xl p-3.5 bg-slate-950/95 border border-cyan-500/40 text-white shadow-2xl backdrop-blur-md transition-all duration-150 font-mono animate-in fade-in duration-100"
        style={{
          left: `${hoverPosition.x + 15}px`,
          top: `${hoverPosition.y - 15}px`,
          minWidth: "240px",
        }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2 mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <span className="text-base">{icon}</span>
            {hoveredIncident.type || "TELEMETRY"}
          </span>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
            style={{ backgroundColor: `${color}25`, color, border: `1px solid ${color}50` }}
          >
            {hoveredIncident.severity}
          </span>
        </div>

        <p className="font-sans text-xs font-bold text-slate-100 truncate mb-2">
          {hoveredIncident.title || "Active Incident"}
        </p>

        <div className="space-y-1 text-[11px] text-slate-400">
          <div className="flex items-center justify-between">
            <span>District:</span>
            <span className="text-cyan-300 font-bold">{hoveredIncident.district || "Karnataka Sector"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Incident ID:</span>
            <span className="text-slate-300 font-mono">{hoveredIncident.id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Time:</span>
            <span className="text-slate-300">
              {hoveredIncident.timestamp ? new Date(hoveredIncident.timestamp).toLocaleTimeString() : "Recent"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (hoveredDistrict) {
    return (
      <div
        className="fixed z-50 pointer-events-none rounded-xl p-2.5 bg-slate-950/95 border border-cyan-500/40 text-white shadow-xl backdrop-blur-md font-mono text-xs animate-in fade-in duration-100"
        style={{
          left: `${hoverPosition.x + 15}px`,
          top: `${hoverPosition.y - 15}px`,
        }}
      >
        <span className="text-cyan-400 font-bold">DISTRICT:</span> {hoveredDistrict}
      </div>
    );
  }

  return null;
}
