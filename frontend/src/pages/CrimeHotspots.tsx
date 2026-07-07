import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  MapContainer, 
  TileLayer, 
  Polygon, 
  Marker, 
  Popup, 
  Tooltip, 
  useMap, 
  useMapEvents 
} from "react-leaflet";
import L from "leaflet";
import { 
  Shield, 
  ShieldAlert, 
  AlertTriangle, 
  MapPin, 
  Clock, 
  Filter, 
  Navigation, 
  Activity, 
  Phone, 
  User, 
  Calendar,
  Layers,
  Sparkles
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { 
  getKarnatakaGeoJSON, 
  generateDummyIncidents, 
  generatePoliceStations, 
  DISTRICT_SPECS, 
  Incident
} from "../utils/karnatakaGeoData";

// --- CUSTOM MAP CONTROLLER & EVENT HANDLING ---

interface MapControllerProps {
  target: { center: [number, number]; zoom: number; trigger: number } | null;
  onZoomChange: (zoom: number) => void;
  onPopupClose: () => void;
}

const MapController: React.FC<MapControllerProps> = ({ target, onZoomChange, onPopupClose }) => {
  const map = useMap();

  // Watch for zoom/move events
  useMapEvents({
    zoomend: () => {
      onZoomChange(map.getZoom());
    },
    popupclose: () => {
      onPopupClose();
    }
  });

  // Watch for target changes to pan/zoom
  useEffect(() => {
    if (target) {
      map.setView(target.center, target.zoom, {
        animate: true,
        duration: 1.2
      });
    }
  }, [map, target]);

  return null;
};

// --- DYNAMIC SCRIPT LOADER FOR LEAFLET HEATMAP ---

const useLeafletHeat = () => {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // If L.heatLayer already exists, return true immediately
    if ((L as any).heatLayer) {
      setLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet.heat/0.2.0/leaflet-heat.js";
    script.async = true;
    script.onload = () => setLoaded(true);
    document.body.appendChild(script);

    return () => {
      // Keep script in document to avoid multiple loads if user navigates back
    };
  }, []);

  return loaded;
};

// --- HEATMAP LAYER WRAPPER ---

interface HeatmapLayerProps {
  points: [number, number, number][]; // [lat, lng, intensity]
}

const HeatmapLayer: React.FC<HeatmapLayerProps> = ({ points }) => {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);

  useEffect(() => {
    const LAny = L as any;
    if (!LAny.heatLayer) return;

    // Remove old layer if exists
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    // Add new heatmap layer
    heatLayerRef.current = LAny.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 13,
      max: 1.0,
      gradient: {
        0.3: "rgba(0, 191, 255, 0.6)", // Sky Blue
        0.5: "rgba(0, 255, 127, 0.7)", // Spring Green
        0.7: "rgba(255, 215, 0, 0.8)",  // Gold
        0.9: "rgba(255, 127, 80, 0.9)",  // Coral
        1.0: "rgba(239, 68, 68, 1.0)"   // Red
      }
    }).addTo(map);

    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [map, points]);

  return null;
};

// --- CUSTOM SVG DIV ICONS FOR HIGH FIDELITY RENDER ---

const createPoliceIcon = () => {
  return L.divIcon({
    className: "custom-police-icon-wrapper",
    html: `
      <div class="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 border-2 border-cyan-400 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.8)] transition hover:scale-110">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14]
  });
};

const createIncidentIcon = (severity: "Low" | "Medium" | "High" | "Critical") => {
  const styles = {
    Critical: { bg: "bg-rose-500", glow: "shadow-[0_0_10px_rgba(244,63,94,0.8)]" },
    High: { bg: "bg-orange-500", glow: "shadow-[0_0_10px_rgba(249,115,22,0.8)]" },
    Medium: { bg: "bg-amber-500", glow: "shadow-[0_0_10px_rgba(245,158,11,0.8)]" },
    Low: { bg: "bg-emerald-500", glow: "shadow-[0_0_10px_rgba(16,185,129,0.8)]" }
  };
  const config = styles[severity] || styles.Medium;

  return L.divIcon({
    className: "custom-incident-icon-wrapper",
    html: `
      <div class="relative w-4.5 h-4.5 flex items-center justify-center">
        <div class="absolute inset-0 rounded-full ${config.bg} opacity-35 animate-ping"></div>
        <div class="relative w-3.5 h-3.5 rounded-full ${config.bg} border-2 border-slate-900 ${config.glow}"></div>
      </div>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -9]
  });
};

const createClusterIcon = (count: number, riskScore: "Low" | "Medium" | "High" | "Critical") => {
  const styles = {
    Critical: "bg-rose-950/80 border-rose-500 text-rose-400 shadow-[0_0_14px_rgba(244,63,94,0.5)]",
    High: "bg-orange-950/80 border-orange-500 text-orange-400 shadow-[0_0_14px_rgba(249,115,22,0.5)]",
    Medium: "bg-amber-950/80 border-amber-500 text-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.5)]",
    Low: "bg-emerald-950/80 border-emerald-500 text-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.5)]"
  };
  const styleClass = styles[riskScore] || styles.Medium;

  return L.divIcon({
    className: "custom-cluster-icon-wrapper",
    html: `
      <div class="flex flex-col items-center justify-center w-10 h-10 rounded-full border-2 ${styleClass} font-mono font-bold text-xs select-none">
        <span>${count}</span>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20]
  });
};

// --- MAIN CRIME HOTSPOTS COMPONENT ---

export const CrimeHotspots: React.FC = () => {
  const { theme } = useTheme();

  // Wait for dynamic CDN script and mounting state to prevent "Map container is already initialized" error in StrictMode/React 19
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  // Load datasets
  const karnatakaGeoJSON = useMemo(() => getKarnatakaGeoJSON(), []);
  const allIncidents = useMemo(() => generateDummyIncidents(180), []);
  const policeStations = useMemo(() => generatePoliceStations(), []);

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("6m");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("All");

  // Layer States
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showPoliceStations, setShowPoliceStations] = useState(true);
  const [showDistrictBoundaries, setShowDistrictBoundaries] = useState(true);
  const [showCrimeClusters, setShowCrimeClusters] = useState(true);

  // Map Navigation State
  const [mapTarget, setMapTarget] = useState<{ center: [number, number]; zoom: number; trigger: number } | null>(null);
  const [currentZoom, setCurrentZoom] = useState(7.5);
  const [activePopupIncidentId, setActivePopupIncidentId] = useState<string | null>(null);

  // Load Leaflet Heat script CDN
  const heatLoaded = useLeafletHeat();

  // Filtered Incidents Memo
  const filteredIncidents = useMemo(() => {
    return allIncidents.filter(inc => {
      // Category filter
      if (selectedCategory !== "All" && inc.category !== selectedCategory) {
        return false;
      }
      // Severity filter
      if (selectedSeverity !== "All" && inc.severity !== selectedSeverity) {
        return false;
      }
      
      // Time filter (relative to July 5, 2026)
      const incDate = new Date(inc.timestamp).getTime();
      const baseDate = new Date("2026-07-05T21:33:42+05:30").getTime();
      const diffMs = baseDate - incDate;
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      if (selectedTimeRange === "24h" && diffDays > 1) return false;
      if (selectedTimeRange === "7d" && diffDays > 7) return false;
      if (selectedTimeRange === "30d" && diffDays > 30) return false;
      if (selectedTimeRange === "6m" && diffDays > 180) return false;

      return true;
    });
  }, [allIncidents, selectedCategory, selectedTimeRange, selectedSeverity]);

  // Statistics Computations
  const stats = useMemo(() => {
    const total = filteredIncidents.length;
    const critical = filteredIncidents.filter(i => i.severity === "Critical").length;
    const high = filteredIncidents.filter(i => i.severity === "High").length;
    const medium = filteredIncidents.filter(i => i.severity === "Medium").length;
    const low = filteredIncidents.filter(i => i.severity === "Low").length;

    const resolved = filteredIncidents.filter(i => i.status === "Resolved").length;
    const active = filteredIncidents.filter(i => i.status === "Under Investigation").length;
    const reported = filteredIncidents.filter(i => i.status === "Reported").length;

    const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return { total, critical, high, medium, low, resolved, active, reported, resolutionRate: rate };
  }, [filteredIncidents]);

  // District Leaderboard Memo
  const districtStandings = useMemo(() => {
    const counts: Record<string, number> = {};
    DISTRICT_SPECS.forEach(d => {
      counts[d.name] = 0;
    });

    filteredIncidents.forEach(inc => {
      if (counts[inc.district] !== undefined) {
        counts[inc.district]++;
      }
    });

    return Object.keys(counts)
      .map(name => {
        const spec = DISTRICT_SPECS.find(d => d.name === name)!;
        return {
          name,
          count: counts[name],
          riskScore: spec.riskScore,
          solvedPercentage: spec.solvedPercentage,
          lat: spec.lat,
          lng: spec.lng
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [filteredIncidents]);

  // Category Breakdown Percentage List
  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = {
      Theft: 0,
      Assault: 0,
      Narcotics: 0,
      Cybercrime: 0,
      Burglary: 0
    };

    filteredIncidents.forEach(inc => {
      if (counts[inc.category] !== undefined) {
        counts[inc.category]++;
      }
    });

    const total = filteredIncidents.length || 1;
    return Object.keys(counts).map(name => ({
      name,
      count: counts[name],
      percent: Math.round((counts[name] / total) * 100)
    })).sort((a, b) => b.count - a.count);
  }, [filteredIncidents]);

  // Map Tile layer according to Theme Context
  const tileUrl = theme === "dark" 
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

  // Prepare Heatmap Points Array [[lat, lng, intensity]]
  const heatmapPoints = useMemo(() => {
    return filteredIncidents.map(inc => {
      const intensity = inc.severity === "Critical" ? 1.0 : inc.severity === "High" ? 0.75 : inc.severity === "Medium" ? 0.5 : 0.25;
      return [inc.lat, inc.lng, intensity] as [number, number, number];
    });
  }, [filteredIncidents]);

  // Group Incidents by District for Cluster Markers (used when zoomed out)
  const districtClusters = useMemo(() => {
    const clusters: Record<string, { lat: number; lng: number; count: number; riskScore: "Low" | "Medium" | "High" | "Critical" }> = {};
    
    districtStandings.forEach(d => {
      if (d.count > 0) {
        clusters[d.name] = {
          lat: d.lat,
          lng: d.lng,
          count: d.count,
          riskScore: d.riskScore
        };
      }
    });
    
    return clusters;
  }, [districtStandings]);

  // Function to pan to specific coordinates and force open popup
  const panToIncident = (inc: Incident) => {
    setActivePopupIncidentId(inc.id);
    setMapTarget({
      center: [inc.lat, inc.lng],
      zoom: 12,
      trigger: Date.now()
    });
  };

  const panToDistrict = (dst: typeof DISTRICT_SPECS[number] | any) => {
    setMapTarget({
      center: [dst.lat, dst.lng],
      zoom: 10,
      trigger: Date.now()
    });
  };

  return (
    <div className="flex-1 flex flex-col space-y-5 min-h-0">
      {/* --- HEADER BANNER --- */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-cyan-400 animate-pulse" />
            Karnataka Crime Hotspots
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            GEOSPATIAL INTELLIGENCE VECTOR OVERLAYS // STATE VECTOR SHIELD
          </p>
        </div>

        <div className="flex items-center space-x-3 font-mono text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
          <Navigation className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>GRID COORDINATE SCANNER ONLINE // SYNCED</span>
        </div>
      </div>

      {/* --- FILTER CONTROL BAR --- */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-xl">
        {/* Category Filters */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1">
            <Filter className="w-3 h-3" /> Crime Category
          </label>
          <div className="flex flex-wrap gap-1.5">
            {["All", "Theft", "Assault", "Narcotics", "Cybercrime", "Burglary"].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition border font-mono ${
                  selectedCategory === cat
                    ? "bg-cyan-500/10 border-cyan-400/50 text-cyan-400"
                    : "bg-slate-100 dark:bg-slate-950/60 hover:bg-slate-200 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Severity Filter */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Severity Filter
          </label>
          <div className="flex flex-wrap gap-1.5">
            {["All", "Low", "Medium", "High", "Critical"].map(sev => (
              <button
                key={sev}
                onClick={() => setSelectedSeverity(sev)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition border font-mono ${
                  selectedSeverity === sev
                    ? sev === "Critical" ? "bg-rose-500/15 border-rose-500/50 text-rose-400" :
                      sev === "High" ? "bg-orange-500/15 border-orange-500/50 text-orange-400" :
                      sev === "Medium" ? "bg-amber-500/15 border-amber-500/50 text-amber-400" :
                      "bg-cyan-500/10 border-cyan-400/50 text-cyan-400"
                    : "bg-slate-100 dark:bg-slate-950/60 hover:bg-slate-200 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {/* Time Filters */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1">
            <Clock className="w-3 h-3" /> Time Range
          </label>
          <div className="flex gap-1.5">
            {[
              { id: "24h", label: "24 Hours" },
              { id: "7d", label: "7 Days" },
              { id: "30d", label: "30 Days" },
              { id: "6m", label: "6 Months" },
              { id: "all", label: "All Time" }
            ].map(time => (
              <button
                key={time.id}
                onClick={() => setSelectedTimeRange(time.id)}
                className={`flex-1 px-2 py-1 text-[11px] font-medium rounded-md transition border font-mono ${
                  selectedTimeRange === time.id
                    ? "bg-cyan-500/10 border-cyan-400/50 text-cyan-400"
                    : "bg-slate-100 dark:bg-slate-950/60 hover:bg-slate-200 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                }`}
              >
                {time.label}
              </button>
            ))}
          </div>
        </div>

        {/* Layer Controls */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1">
            <Layers className="w-3 h-3" /> Map Overlays
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer font-mono select-none">
              <input 
                type="checkbox" 
                checked={showHeatmap}
                onChange={(e) => setShowHeatmap(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-800 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-transparent"
              />
              <span>Heatmap</span>
            </label>
            <label className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer font-mono select-none">
              <input 
                type="checkbox" 
                checked={showCrimeClusters}
                onChange={(e) => setShowCrimeClusters(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-800 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-transparent"
              />
              <span>Clusters</span>
            </label>
            <label className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer font-mono select-none">
              <input 
                type="checkbox" 
                checked={showPoliceStations}
                onChange={(e) => setShowPoliceStations(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-800 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-transparent"
              />
              <span>Stations</span>
            </label>
            <label className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer font-mono select-none">
              <input 
                type="checkbox" 
                checked={showDistrictBoundaries}
                onChange={(e) => setShowDistrictBoundaries(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-800 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-transparent"
              />
              <span>Boundaries</span>
            </label>
          </div>
        </div>
      </div>

      {/* --- MAIN GRID CANVAS LAYOUT --- */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 flex-1 min-h-0">
        
        {/* --- MAP CANVAS (COL SPAN 3) --- */}
        <div className="lg:col-span-3 h-[50vh] lg:h-auto rounded-xl overflow-hidden border border-slate-200 dark:border-slate-850 relative shadow-inner flex flex-col bg-slate-900">
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-955">
            {!mounted || !heatLoaded ? (
              <div className="text-cyan-400 font-mono text-sm tracking-wider animate-pulse flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-400 animate-spin" />
                SECURE SATELLITE CORE LOADING...
              </div>
            ) : (
              <MapContainer
                center={[15.3173, 75.7139]}
                zoom={currentZoom}
                style={{ width: "100%", height: "100%" }}
                zoomControl={false}
              >
              {/* Dynamic Theme TileLayer */}
              <TileLayer
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                url={tileUrl}
                maxZoom={18}
              />

              <MapController 
                target={mapTarget} 
                onZoomChange={(zoom) => setCurrentZoom(zoom)} 
                onPopupClose={() => setActivePopupIncidentId(null)}
              />

              {/* 1. Heatmap Layer */}
              {showHeatmap && heatLoaded && heatmapPoints.length > 0 && (
                <HeatmapLayer points={heatmapPoints} />
              )}

              {/* 2. District Boundaries Polygon Layer */}
              {showDistrictBoundaries && karnatakaGeoJSON.features.map((feat, idx) => {
                const name = feat.properties.name;
                const risk = feat.properties.riskScore;
                
                // Color district polygon based on active crime counts or risk score
                const colorMap = {
                  Critical: "#f43f5e", // Crimson Red
                  High: "#f97316",     // Orange
                  Medium: "#f59e0b",   // Amber
                  Low: "#10b981"       // Emerald
                };
                const color = colorMap[risk] || "#64748b";

                const standing = districtStandings.find(d => d.name === name);
                const count = standing ? standing.count : 0;

                // Setup coordinates for Polygon
                const pathOptions = {
                  color: color,
                  fillColor: color,
                  fillOpacity: 0.08,
                  weight: 1.5,
                  dashArray: "3"
                };

                return (
                  <Polygon
                    key={`dist-${name}-${idx}`}
                    positions={feat.geometry.coordinates[0].map(pt => [pt[1], pt[0]]) as [number, number][]}
                    pathOptions={pathOptions}
                    eventHandlers={{
                      mouseover: (e) => {
                        const layer = e.target;
                        layer.setStyle({
                          fillOpacity: 0.2,
                          weight: 2.5
                        });
                      },
                      mouseout: (e) => {
                        const layer = e.target;
                        layer.setStyle({
                          fillOpacity: 0.08,
                          weight: 1.5
                        });
                      },
                      click: () => {
                        panToDistrict(feat.properties);
                      }
                    }}
                  >
                    <Tooltip sticky className="custom-leaflet-tooltip">
                      <div className="font-sans text-xs p-1 select-none text-slate-100 bg-slate-900/90 rounded border border-slate-700/60">
                        <strong className="text-cyan-400 uppercase tracking-wide">{name}</strong>
                        <div className="mt-1 text-[10px] text-slate-300">
                          Risk Level: <span style={{ color }}>{risk}</span>
                        </div>
                        <div className="text-[10px] text-slate-300">
                          Active Crimes Filtered: <span className="font-bold text-white">{count}</span>
                        </div>
                      </div>
                    </Tooltip>
                  </Polygon>
                );
              })}

              {/* 3. Police Station Markers */}
              {showPoliceStations && policeStations.map((station) => (
                <Marker
                  key={station.id}
                  position={[station.lat, station.lng]}
                  icon={createPoliceIcon()}
                >
                  <Popup className="custom-leaflet-popup">
                    <div className="p-3 max-w-[240px]">
                      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 mb-2">
                        <Shield className="w-4 h-4 text-cyan-400 animate-pulse" />
                        <div>
                          <h4 className="font-semibold text-xs text-white uppercase tracking-wider">{station.name}</h4>
                          <span className="text-[9px] text-slate-400 font-mono block">{station.district}</span>
                        </div>
                      </div>
                      <div className="space-y-1.5 text-[11px] font-mono text-slate-350">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-cyan-500/80" />
                          <span>OIC: {station.chief}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-cyan-500/80" />
                          <span>{station.contact}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-800/80 text-[10px]">
                          <div>
                            <span className="block text-slate-500 font-sans uppercase text-[8px]">Patrols</span>
                            <span className="font-bold text-white">{station.activePatrols} units</span>
                          </div>
                          <div>
                            <span className="block text-slate-500 font-sans uppercase text-[8px]">Solved Rate</span>
                            <span className="font-bold text-emerald-400">
                              {Math.round((station.solvedCases / (station.activeCases + station.solvedCases || 1)) * 100)}%
                            </span>
                          </div>
                        </div>
                        <span className={`inline-block mt-2 px-1.5 py-0.5 rounded text-[9px] uppercase font-bold ${
                          station.status === "Patrolling" 
                            ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                            : station.status === "Active"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}>
                          STATUS: {station.status}
                        </span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* 4. Crime Markers & Aggregations */}
              {showCrimeClusters && (
                currentZoom < 10 ? (
                  // Zoomed Out: Render Aggregated District Cluster Markers
                  Object.keys(districtClusters).map((dName) => {
                    const cluster = districtClusters[dName];
                    return (
                      <Marker
                        key={`cluster-${dName}`}
                        position={[cluster.lat, cluster.lng]}
                        icon={createClusterIcon(cluster.count, cluster.riskScore)}
                        eventHandlers={{
                          click: () => {
                            setMapTarget({
                              center: [cluster.lat, cluster.lng],
                              zoom: 11,
                              trigger: Date.now()
                            });
                          }
                        }}
                      >
                        <Popup className="custom-leaflet-popup">
                          <div className="p-2 text-center select-none font-mono">
                            <h4 className="font-bold text-xs text-white uppercase border-b border-slate-800 pb-1 mb-1.5">
                              {dName} Sector
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Contains <strong className="text-cyan-400">{cluster.count}</strong> crimes matching active filter settings.
                            </p>
                            <button 
                              onClick={() => setMapTarget({ center: [cluster.lat, cluster.lng], zoom: 11, trigger: Date.now() })}
                              className="mt-2 text-[9px] uppercase tracking-wider text-cyan-400 font-semibold underline bg-transparent border-0 cursor-pointer"
                            >
                              Expand Sector Coordinates
                            </button>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })
                ) : (
                  // Zoomed In: Render Individual Detailed Crime Markers
                  filteredIncidents.map((inc) => (
                    <Marker
                      key={inc.id}
                      position={[inc.lat, inc.lng]}
                      icon={createIncidentIcon(inc.severity)}
                      ref={(ref: any) => {
                        if (ref && activePopupIncidentId === inc.id) {
                          if (!ref.isPopupOpen()) {
                            // Yield to thread to avoid call conflicts during map animation
                            setTimeout(() => ref.openPopup(), 100);
                          }
                        }
                      }}
                    >
                      <Popup className="custom-leaflet-popup">
                        <div className="p-3 max-w-[260px] font-sans">
                          <div className="flex justify-between items-start border-b border-slate-800 pb-2 mb-2">
                            <div>
                              <h4 className="font-semibold text-xs text-white">{inc.subcategory}</h4>
                              <span className="text-[9px] text-slate-500 font-mono block">INCIDENT #{inc.id}</span>
                            </div>
                            <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded font-mono ${
                              inc.severity === "Critical" 
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : inc.severity === "High"
                                ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                                : inc.severity === "Medium"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            }`}>
                              {inc.severity}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed mb-3 font-mono">
                            {inc.description}
                          </p>
                          <div className="space-y-1 text-[9px] font-mono text-slate-400 border-t border-slate-800/80 pt-2 flex flex-col gap-0.5">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3 h-3 text-cyan-500/70" />
                              Date: {new Date(inc.timestamp).toLocaleString("en-IN", { hour12: true })}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <MapPin className="w-3 h-3 text-cyan-500/70" />
                              Sector: {inc.district}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Activity className="w-3 h-3 text-cyan-500/70" />
                              Status: <span className={
                                inc.status === "Resolved" ? "text-emerald-400" :
                                inc.status === "Under Investigation" ? "text-cyan-400 animate-pulse" : "text-rose-400"
                              }>{inc.status}</span>
                            </span>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))
                )
              )}
             </MapContainer>
            )}
          </div>

          {/* Leaflet Theme Custom Overrides */}
          <style>{`
            .custom-leaflet-popup .leaflet-popup-content-wrapper {
              background: rgba(15, 23, 42, 0.95) !important;
              backdrop-filter: blur(10px) !important;
              border: 1px solid rgba(6, 182, 212, 0.3) !important;
              border-radius: 12px !important;
              box-shadow: 0 0 20px rgba(6, 182, 212, 0.25) !important;
            }
            .custom-leaflet-popup .leaflet-popup-tip {
              background: rgba(15, 23, 42, 0.95) !important;
              border: 1px solid rgba(6, 182, 212, 0.3) !important;
            }
            .custom-leaflet-tooltip {
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
            }
            .leaflet-bar {
              border: 1px solid rgba(6, 182, 212, 0.3) !important;
              border-radius: 8px !important;
              overflow: hidden;
            }
            .leaflet-bar a {
              background: rgba(15, 23, 42, 0.9) !important;
              border-bottom: 1px solid rgba(6, 182, 212, 0.2) !important;
              color: #94a3b8 !important;
            }
            .leaflet-bar a:hover {
              background: rgba(30, 41, 59, 0.9) !important;
              color: #22d3ee !important;
            }
          `}</style>

          {/* Floating Map Zoom Indicator Control HUD */}
          <div className="absolute bottom-4 left-4 z-20 font-mono text-[9px] bg-slate-950/80 border border-cyan-500/30 text-slate-400 px-2 py-1 rounded shadow-md pointer-events-none uppercase">
            Map Scale Zoom: {currentZoom.toFixed(1)}x // Mode: {currentZoom < 10 ? "Cluster Map" : "Incident Grid"}
          </div>
        </div>

        {/* --- STATS PANEL (COL SPAN 1) --- */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 lg:col-span-1 flex flex-col space-y-5 h-[75vh] lg:h-auto min-h-0 overflow-hidden">
          {/* Header Title */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                Telemetry Analytics
              </h3>
            </div>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          </div>

          {/* Scrollable Container for Statistics content */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-5">
            {/* 1. Statistics Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-100/50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-850 p-3 rounded-lg flex flex-col justify-between">
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider block">
                  Filtered Incidents
                </span>
                <span className="text-xl font-bold font-display text-slate-800 dark:text-slate-200 mt-2 block">
                  {stats.total}
                </span>
                <span className="text-[8.5px] font-mono text-cyan-400 mt-1 block">Active Coordinates</span>
              </div>
              <div className="bg-slate-100/50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-850 p-3 rounded-lg flex flex-col justify-between">
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider block">
                  CRITICAL ALERTS
                </span>
                <span className="text-xl font-bold font-display text-rose-500 dark:text-rose-400 mt-2 block">
                  {stats.critical}
                </span>
                <span className="text-[8.5px] font-mono text-rose-400 mt-1 block">Immediate Threat</span>
              </div>
              <div className="bg-slate-100/50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-850 p-3 rounded-lg flex flex-col justify-between">
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider block">
                  Resolved Cases
                </span>
                <span className="text-xl font-bold font-display text-slate-800 dark:text-slate-200 mt-2 block">
                  {stats.resolved}
                </span>
                <span className="text-[8.5px] font-mono text-emerald-400 mt-1 block">Closed Status</span>
              </div>
              <div className="bg-slate-100/50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-850 p-3 rounded-lg flex flex-col justify-between">
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider block">
                  Resolution rate
                </span>
                <span className="text-xl font-bold font-display text-slate-800 dark:text-slate-200 mt-2 block">
                  {stats.resolutionRate}%
                </span>
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
                  <div 
                    className="bg-cyan-400 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${stats.resolutionRate}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Crime Type Bar Graph Representation */}
            <div className="space-y-3">
              <h4 className="text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800/80 pb-1.5">
                Incident Breakdown
              </h4>
              <div className="space-y-3">
                {categoryStats.map(cat => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono text-slate-600 dark:text-slate-350">
                      <span>{cat.name}</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{cat.count} ({cat.percent}%)</span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-850 overflow-hidden relative">
                      <div 
                        className={`h-full rounded transition-all duration-500 ${
                          cat.name === "Narcotics" ? "bg-rose-500" :
                          cat.name === "Assault" ? "bg-orange-500" :
                          cat.name === "Burglary" ? "bg-amber-500" :
                          cat.name === "Cybercrime" ? "bg-cyan-500" : "bg-blue-500"
                        }`}
                        style={{ width: `${cat.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. District Hotspot Standings Leaderboard */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800/80 pb-1.5">
                Hotspot Sector Rankings
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                {districtStandings.map((dst, idx) => {
                  const colors = {
                    Critical: "text-rose-500 dark:text-rose-450",
                    High: "text-orange-500 dark:text-orange-455",
                    Medium: "text-amber-500 dark:text-amber-455",
                    Low: "text-emerald-500 dark:text-emerald-455"
                  };
                  const colorClass = colors[dst.riskScore] || "text-slate-400";
                  
                  return (
                    <div
                      key={`list-${dst.name}`}
                      onClick={() => panToDistrict(dst)}
                      className="p-2.5 bg-slate-100/30 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-800/60 hover:border-cyan-500/40 rounded-lg flex items-center justify-between cursor-pointer transition select-none group"
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-[9px] font-bold text-slate-400 bg-slate-200 dark:bg-slate-900 w-4.5 h-4.5 rounded flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-cyan-400 transition truncate max-w-[120px]">
                          {dst.name}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2.5 font-mono text-[10px]">
                        <span className="text-slate-550 dark:text-slate-400 font-bold">{dst.count} Crimes</span>
                        <span className={`text-[8.5px] uppercase font-bold ${colorClass}`}>
                          {dst.riskScore}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Real-time Incident Feed Logs */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800/80 pb-1.5">
                Live Incident Dispatch
              </h4>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                {filteredIncidents.length === 0 ? (
                  <div className="p-4 text-center font-mono text-[10px] text-slate-500 bg-slate-100/40 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-850 rounded-lg">
                    NO DISPATCH CORRELATIONS FOUND
                  </div>
                ) : (
                  filteredIncidents.map(inc => (
                    <div
                      key={`feed-${inc.id}`}
                      onClick={() => panToIncident(inc)}
                      className={`p-2.5 bg-slate-100/30 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-800/60 rounded-lg hover:border-cyan-500/40 cursor-pointer transition select-none flex flex-col space-y-1.5 ${
                        activePopupIncidentId === inc.id ? "border-cyan-400 bg-cyan-950/5 dark:bg-cyan-950/10 shadow-[0_0_10px_rgba(6,182,212,0.1)]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9px] font-bold text-slate-400">
                          {inc.id} // {inc.category.toUpperCase()}
                        </span>
                        <span className={`text-[8.5px] font-bold uppercase ${
                          inc.severity === "Critical" ? "text-rose-500" :
                          inc.severity === "High" ? "text-orange-500" :
                          inc.severity === "Medium" ? "text-amber-500" : "text-emerald-500"
                        }`}>
                          {inc.severity}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-700 dark:text-slate-300 leading-tight truncate">
                        {inc.description}
                      </p>
                      <div className="flex items-center justify-between text-[8.5px] text-slate-400 font-mono pt-1 border-t border-slate-200/50 dark:border-slate-800/40">
                        <span>{inc.district}</span>
                        <span>{new Date(inc.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
