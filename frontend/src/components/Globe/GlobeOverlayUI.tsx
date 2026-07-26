import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Layers,
  Flame,
  CloudRain,
  Wind,
  Activity,
  Maximize2,
  Minimize2,
  RotateCw,
  Target,
  X,
  ShieldAlert,
  Clock,
  MapPin,
  Radio,
  Cpu,
  ChevronRight,
  Building2,
  Cross,
  Map,
  FileText,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import {
  Incident,
  TimelineFilter,
  useGlobeStore,
  globeStore,
  setGlobeSelection,
  toggleGlobeLayer,
} from "../../store/globeStore";
import { KARNATAKA_CITIES } from "./CityLayer";
import { getKarnatakaGeoJSON, generatePoliceStations } from "../../utils/karnatakaGeoData";

interface SearchItem {
  id: string;
  type: "District" | "City" | "Police Station" | "Hospital" | "Incident";
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  district?: string;
  incidentRef?: Incident;
}

const SAMPLE_HOSPITALS = [
  { id: "hosp-1", name: "Victoria Hospital", district: "Bengaluru Urban", lat: 12.9634, lng: 77.5746 },
  { id: "hosp-2", name: "Bowring & Lady Curzon Hospital", district: "Bengaluru Urban", lat: 12.9812, lng: 77.6034 },
  { id: "hosp-3", name: "Mysuru KR Hospital", district: "Mysuru", lat: 12.3114, lng: 76.6501 },
  { id: "hosp-4", name: "KIMS Hospital", district: "Dharwad", lat: 15.3580, lng: 75.1320 },
  { id: "hosp-5", name: "KLE Hospital", district: "Belagavi", lat: 15.8620, lng: 74.5120 },
  { id: "hosp-6", name: "Wenlock District Hospital", district: "Dakshina Kannada", lat: 12.8700, lng: 74.8400 },
  { id: "hosp-7", name: "GIMS Hospital", district: "Kalaburagi", lat: 17.3350, lng: 76.8410 },
];

interface GlobeOverlayUIProps {
  incidents: Incident[];
  stats: { total: number; critical: number; high: number; medium: number; low: number };
  onResetView: () => void;
  onToggleRotation: () => void;
  isRotating: boolean;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
}

export function GlobeOverlayUI({
  incidents,
  stats,
  onResetView,
  onToggleRotation,
  isRotating,
  onToggleFullscreen,
  isFullscreen,
}: GlobeOverlayUIProps) {
  const navigate = useNavigate();

  const selectedIncident = useGlobeStore((state) => state.selectedIncident);
  const layers = useGlobeStore((state) => state.layers);
  const timelineFilter = useGlobeStore((state) => state.timelineFilter);
  const searchQuery = useGlobeStore((state) => state.searchQuery);
  const zoomLevel = useGlobeStore((state) => state.zoomLevel);

  const [showLayersMenu, setShowLayersMenu] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [showReportModal, setShowReportModal] = useState(false);
  const [dispatchToast, setDispatchToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Build searchable index across Districts, Cities, Police Stations, Hospitals, Incidents
  const searchIndex: SearchItem[] = useMemo(() => {
    const items: SearchItem[] = [];

    // 1. Districts (All 31 Karnataka Districts)
    const geoJson = getKarnatakaGeoJSON();
    geoJson.features.forEach((f) => {
      let lat = 15.3173;
      let lng = 75.7139;
      if (f.geometry.type === "Polygon") {
        const coords = f.geometry.coordinates[0];
        lng = coords.reduce((acc, c) => acc + c[0], 0) / coords.length;
        lat = coords.reduce((acc, c) => acc + c[1], 0) / coords.length;
      }
      items.push({
        id: `district-${f.properties.name}`,
        type: "District",
        title: f.properties.name,
        subtitle: `Risk: ${f.properties.riskScore} • Pop: ${(f.properties.population / 1000000).toFixed(1)}M`,
        lat,
        lng,
        district: f.properties.name,
      });
    });

    // 2. Important Cities & Taluks
    KARNATAKA_CITIES.forEach((c) => {
      items.push({
        id: `city-${c.name}`,
        type: "City",
        title: c.name,
        subtitle: `Population: ${c.population}`,
        lat: c.lat,
        lng: c.lng,
      });
    });

    // 3. Police Stations
    const policeStations = generatePoliceStations();
    policeStations.forEach((ps) => {
      items.push({
        id: ps.id,
        type: "Police Station",
        title: ps.name,
        subtitle: `District: ${ps.district} • Contact: ${ps.contact}`,
        lat: ps.lat,
        lng: ps.lng,
        district: ps.district,
      });
    });

    // 4. Hospitals
    SAMPLE_HOSPITALS.forEach((h) => {
      items.push({
        id: h.id,
        type: "Hospital",
        title: h.name,
        subtitle: `Emergency Base • ${h.district}`,
        lat: h.lat,
        lng: h.lng,
        district: h.district,
      });
    });

    // 5. Active Incidents
    incidents.forEach((inc) => {
      let lat = 15.3173;
      let lng = 75.7139;
      if (typeof inc.location === "object" && inc.location?.coordinates) {
        lng = inc.location.coordinates[0];
        lat = inc.location.coordinates[1];
      } else if (inc.lat !== undefined && inc.lng !== undefined) {
        lat = inc.lat;
        lng = inc.lng;
      }

      items.push({
        id: inc.id,
        type: "Incident",
        title: inc.title || inc.id,
        subtitle: `${inc.severity.toUpperCase()} • ${inc.district || "Karnataka Sector"}`,
        lat,
        lng,
        district: inc.district,
        incidentRef: inc,
      });
    });

    return items;
  }, [incidents]);

  // Filter search results dynamically with partial case-insensitive string matching
  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return searchIndex
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q) ||
          (item.district && item.district.toLowerCase().includes(q)) ||
          item.id.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, searchIndex]);

  // Reset selected keyboard index when results change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [filteredResults]);

  // Execute selection of a search result item
  const handleSelectResult = (item: SearchItem) => {
    globeStore.setState(() => ({
      searchQuery: item.title,
      searchBeacon: { lat: item.lat, lng: item.lng, name: item.title, type: item.type },
      cameraFocus: { lat: item.lat, lng: item.lng, altitude: 0.6 },
    }));

    if (item.type === "Incident" && item.incidentRef) {
      setGlobeSelection(item.district || null, item.incidentRef);
    } else if (item.district) {
      setGlobeSelection(item.district, null);
    }

    setSearchFocused(false);
  };

  // Keyboard Navigation: ArrowDown, ArrowUp, Enter, Escape
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchFocused || filteredResults.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredResults.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < filteredResults.length) {
        handleSelectResult(filteredResults[selectedIndex]);
      } else if (filteredResults.length > 0) {
        handleSelectResult(filteredResults[0]);
      }
    } else if (e.key === "Escape") {
      setSearchFocused(false);
    }
  };

  const handleDispatch = () => {
    setDispatchToast(`Emergency response units dispatched to ${selectedIncident?.district || "Sector"}`);
    setTimeout(() => setDispatchToast(null), 4000);
  };

  const getBadgeStyle = (type: SearchItem["type"]) => {
    switch (type) {
      case "District":
        return "bg-cyan-500/20 text-cyan-300 border-cyan-500/40";
      case "City":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
      case "Police Station":
        return "bg-blue-500/20 text-blue-300 border-blue-500/40";
      case "Hospital":
        return "bg-purple-500/20 text-purple-300 border-purple-500/40";
      case "Incident":
        return "bg-red-500/20 text-red-300 border-red-500/40";
      default:
        return "bg-slate-500/20 text-slate-300 border-slate-500/40";
    }
  };

  const getTypeIcon = (type: SearchItem["type"]) => {
    switch (type) {
      case "District":
        return <Map className="w-3.5 h-3.5 text-cyan-400" />;
      case "City":
        return <Building2 className="w-3.5 h-3.5 text-emerald-400" />;
      case "Police Station":
        return <Radio className="w-3.5 h-3.5 text-blue-400" />;
      case "Hospital":
        return <Cross className="w-3.5 h-3.5 text-purple-400" />;
      case "Incident":
        return <ShieldAlert className="w-3.5 h-3.5 text-red-400" />;
      default:
        return <MapPin className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const getLodBadge = (zoom: number) => {
    switch (zoom) {
      case 1:
        return "LOD 1: SPACE";
      case 2:
        return "LOD 2: KARNATAKA";
      case 3:
        return "LOD 3: DISTRICT";
      case 4:
        return "LOD 4: CITY DETAIL";
      default:
        return "LOD 2";
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 overflow-hidden">
      {/* Dispatch Toast Notification */}
      {dispatchToast && (
        <div className="pointer-events-auto absolute top-20 left-1/2 -translate-x-1/2 z-50 p-3.5 rounded-xl bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 backdrop-blur-xl shadow-2xl flex items-center gap-3 font-mono text-xs animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span>{dispatchToast}</span>
        </div>
      )}

      {/* 1. TOP HEADER & AUTOCOMPLETE SEARCH BAR */}
      <div className="flex items-start justify-between gap-4">
        {/* Left EOC Title */}
        <div className="pointer-events-auto bg-slate-950/85 border border-cyan-500/30 rounded-2xl p-3.5 backdrop-blur-xl shadow-2xl flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono text-sm font-bold tracking-widest text-cyan-300 uppercase">
                KARNATAKA COMMAND CENTER
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                {getLodBadge(zoomLevel)}
              </span>
            </div>
            <p className="font-mono text-[10px] text-slate-400">
              RAKSHAK-AI EOC INTELLIGENCE TELEMETRY
            </p>
          </div>
        </div>

        {/* Center Search Bar with Autocomplete */}
        <div className="pointer-events-auto relative w-96 max-w-lg">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 w-4 h-4 text-cyan-400 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => globeStore.setState(() => ({ searchQuery: e.target.value }))}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 250)}
              onKeyDown={handleKeyDown}
              placeholder="Search District, City, Police Station, Hospital..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950/90 border border-cyan-500/40 text-xs font-mono text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 backdrop-blur-xl shadow-2xl transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => globeStore.setState(() => ({ searchQuery: "", searchBeacon: null }))}
                className="absolute right-3 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 rounded-2xl bg-slate-950/95 border border-cyan-500/40 p-1.5 backdrop-blur-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              {filteredResults.length > 0 ? (
                <div className="space-y-1 max-h-80 overflow-y-auto">
                  {filteredResults.map((item, index) => {
                    const isHighlighted = index === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectResult(item)}
                        className={`w-full px-3 py-2.5 rounded-xl text-left transition-all flex items-center justify-between gap-3 ${
                          isHighlighted
                            ? "bg-cyan-500/25 border border-cyan-400/60 shadow-[0_0_15px_rgba(0,255,255,0.2)]"
                            : "hover:bg-cyan-500/10 border border-transparent"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 flex-shrink-0">
                            {getTypeIcon(item.type)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-bold text-slate-100 truncate">{item.title}</div>
                            <div className="font-mono text-[10px] text-slate-400 truncate">{item.subtitle}</div>
                          </div>
                        </div>
                        <span
                          className={`font-mono text-[9px] font-bold px-2 py-0.5 rounded border uppercase flex-shrink-0 ${getBadgeStyle(
                            item.type
                          )}`}
                        >
                          {item.type}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-center font-mono text-xs text-slate-400">
                  No results found for "<span className="text-cyan-400">{searchQuery}</span>"
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Floating Quick Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setShowLayersMenu(!showLayersMenu)}
            title="Layer Overlays"
            className={`p-2.5 rounded-xl border backdrop-blur-xl transition-all ${
              showLayersMenu
                ? "bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_20px_rgba(0,255,255,0.3)]"
                : "bg-slate-950/80 border-cyan-500/30 text-slate-300 hover:border-cyan-400 hover:text-cyan-400"
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleRotation}
            title={isRotating ? "Pause Auto-Rotate" : "Resume Auto-Rotate"}
            className={`p-2.5 rounded-xl border backdrop-blur-xl transition-all ${
              isRotating
                ? "bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_20px_rgba(0,255,255,0.3)]"
                : "bg-slate-950/80 border-cyan-500/30 text-slate-300 hover:border-cyan-400 hover:text-cyan-400"
            }`}
          >
            <RotateCw className={`w-4 h-4 ${isRotating ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={onResetView}
            title="Reset Camera (Karnataka)"
            className="p-2.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 text-slate-300 hover:border-cyan-400 hover:text-cyan-400 backdrop-blur-xl transition-all"
          >
            <Target className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            className="p-2.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 text-slate-300 hover:border-cyan-400 hover:text-cyan-400 backdrop-blur-xl transition-all"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* LAYERS DRAWER MENU */}
      {showLayersMenu && (
        <div className="pointer-events-auto absolute top-20 right-4 w-64 rounded-2xl bg-slate-950/90 border border-cyan-500/30 p-4 backdrop-blur-2xl shadow-2xl space-y-3 z-30 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="font-mono text-xs font-bold text-cyan-400 uppercase tracking-wider border-b border-slate-800 pb-2">
            INTELLIGENCE OVERLAYS
          </div>
          <div className="space-y-2 font-mono text-xs text-slate-200">
            <label className="flex items-center justify-between cursor-pointer p-1.5 rounded hover:bg-slate-900">
              <span className="flex items-center gap-2"><Flame className="w-4 h-4 text-orange-400" /> Heatmap Density</span>
              <input type="checkbox" checked={layers.heatmap} onChange={() => toggleGlobeLayer("heatmap")} className="accent-cyan-400" />
            </label>
            <label className="flex items-center justify-between cursor-pointer p-1.5 rounded hover:bg-slate-900">
              <span className="flex items-center gap-2"><Activity className="w-4 h-4 text-cyan-400" /> Emergency Arcs</span>
              <input type="checkbox" checked={layers.arcs} onChange={() => toggleGlobeLayer("arcs")} className="accent-cyan-400" />
            </label>
            <label className="flex items-center justify-between cursor-pointer p-1.5 rounded hover:bg-slate-900">
              <span className="flex items-center gap-2"><CloudRain className="w-4 h-4 text-sky-400" /> Rain Overlay</span>
              <input type="checkbox" checked={layers.weatherRain} onChange={() => toggleGlobeLayer("weatherRain")} className="accent-cyan-400" />
            </label>
            <label className="flex items-center justify-between cursor-pointer p-1.5 rounded hover:bg-slate-900">
              <span className="flex items-center gap-2"><Wind className="w-4 h-4 text-emerald-400" /> Wind Vectors</span>
              <input type="checkbox" checked={layers.weatherWind} onChange={() => toggleGlobeLayer("weatherWind")} className="accent-cyan-400" />
            </label>
            <label className="flex items-center justify-between cursor-pointer p-1.5 rounded hover:bg-slate-900">
              <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-purple-400" /> City Labels</span>
              <input type="checkbox" checked={layers.cityLabels} onChange={() => toggleGlobeLayer("cityLabels")} className="accent-cyan-400" />
            </label>
          </div>
        </div>
      )}

      {/* 2. RIGHT SIDE INCIDENT DETAILS PANEL */}
      {selectedIncident && (
        <div className="pointer-events-auto absolute right-4 top-20 bottom-24 w-96 rounded-2xl bg-slate-950/95 border border-cyan-500/40 p-5 backdrop-blur-2xl shadow-2xl flex flex-col justify-between z-30 animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="space-y-4 overflow-y-auto pr-1">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-500 animate-pulse" />
                <span className="font-mono text-xs font-bold text-red-400 uppercase tracking-widest">
                  INCIDENT TELEMETRY
                </span>
              </div>
              <button
                onClick={() => setGlobeSelection(null, null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[10px] text-slate-400 uppercase">INCIDENT ID: {selectedIncident.id}</span>
                <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                  selectedIncident.severity === "critical"
                    ? "bg-red-500/20 text-red-400 border border-red-500/40"
                    : selectedIncident.severity === "high"
                    ? "bg-orange-500/20 text-orange-400 border border-orange-500/40"
                    : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40"
                }`}>
                  {selectedIncident.severity}
                </span>
              </div>
              <h2 className="font-sans text-base font-bold text-white">
                {selectedIncident.title || selectedIncident.type || "Active Incident"}
              </h2>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">District:</span>
                <span className="text-cyan-400 font-bold">{selectedIncident.district || "Karnataka Sector"}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Timestamp:</span>
                <span>{selectedIncident.timestamp ? new Date(selectedIncident.timestamp).toLocaleTimeString() : "Recent"}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Status:</span>
                <span className="text-emerald-400 font-semibold">{selectedIncident.status || "Under Action"}</span>
              </div>
            </div>

            {selectedIncident.description && (
              <div>
                <h4 className="font-mono text-xs font-semibold text-slate-300 mb-1">Description:</h4>
                <p className="font-sans text-xs text-slate-400 leading-relaxed bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
                  {selectedIncident.description}
                </p>
              </div>
            )}

            {/* View Full Incident Report Button */}
            <button
              onClick={() => setShowReportModal(true)}
              className="w-full py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 hover:bg-cyan-500/25 text-cyan-300 font-mono text-xs font-bold transition flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,255,255,0.1)]"
            >
              <FileText className="w-4 h-4 text-cyan-400" /> VIEW FULL INCIDENT REPORT
            </button>

            {/* AI Risk Score & Recommendation */}
            <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400" /> AI RISK SCORE
                </span>
                <span className="font-mono text-sm font-bold text-cyan-300">
                  {selectedIncident.aiRiskScore || 94}/100
                </span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-cyan-500 to-red-500 h-full w-[94%]" />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800">
            <button
              onClick={handleDispatch}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 font-mono text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition-all flex items-center justify-center gap-2"
            >
              DISPATCH EMERGENCY RESPONSE TEAM <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. FULL INCIDENT REPORT DOSSIER MODAL */}
      {showReportModal && selectedIncident && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl rounded-2xl bg-slate-950 border border-cyan-500/40 p-6 shadow-2xl space-y-5 text-white max-h-[90vh] overflow-y-auto font-mono">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400">
                  <FileText className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <span className="text-[10px] text-red-400 font-bold uppercase tracking-widest block">
                    OFFICIAL INCIDENT DOSSIER // RAKSHAK-AI EOC
                  </span>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {selectedIncident.title || selectedIncident.type || "INCIDENT REPORT"}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Incident Core Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">INCIDENT ID</span>
                <span className="font-bold text-cyan-400">{selectedIncident.id}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">SEVERITY</span>
                <span className={`font-bold uppercase ${
                  selectedIncident.severity === "critical" ? "text-red-400" : selectedIncident.severity === "high" ? "text-orange-400" : "text-yellow-400"
                }`}>{selectedIncident.severity}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">DISTRICT</span>
                <span className="font-bold text-white">{selectedIncident.district || "Karnataka Sector"}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">STATUS</span>
                <span className="font-bold text-emerald-400">{selectedIncident.status || "Active"}</span>
              </div>
            </div>

            {/* Situation & Description */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Field Situation & Description</h4>
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                {selectedIncident.description || "Field officers and telemetry units are actively monitoring emergency indicators at the scene."}
              </div>
            </div>

            {/* AI Tactical Recommendations */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">AI Recommended Tactical Actions</h4>
              <div className="space-y-1.5 text-xs">
                {(selectedIncident.recommendedActions || [
                  "Deploy nearest police patrol unit (QRT)",
                  "Notify district command center & emergency services",
                  "Lock traffic feeds & set 500m perimeter isolation",
                ]).map((act, i) => (
                  <div key={i} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-500/20 text-cyan-300">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span>{act}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setShowReportModal(false);
                  navigate("/reports");
                }}
                className="px-4 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/30 text-xs font-bold transition flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" /> GO TO REPORTS ARCHIVE
              </button>
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
              >
                CLOSE DOSSIER
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. BOTTOM TIMELINE SLIDER BAR */}
      <div className="pointer-events-auto flex items-center justify-between gap-4 bg-slate-950/80 border border-cyan-500/30 rounded-2xl p-3 backdrop-blur-xl shadow-2xl">
        <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-400">
          <Clock className="w-4 h-4 text-cyan-400" /> TIMELINE:
        </div>
        <div className="flex items-center gap-1 font-mono text-xs">
          {(["all", "hour", "today", "yesterday", "week", "month"] as TimelineFilter[]).map((tf) => (
            <button
              key={tf}
              onClick={() => globeStore.setState(() => ({ timelineFilter: tf }))}
              className={`px-3 py-1.5 rounded-lg transition-all capitalize ${
                timelineFilter === tf
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 font-bold shadow-[0_0_12px_rgba(0,255,255,0.3)]"
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-slate-300">
          <span>ACTIVE: <strong className="text-cyan-400">{stats.total}</strong></span>
          <span className="text-red-400">CRIT: <strong>{stats.critical}</strong></span>
          <span className="text-orange-400">HIGH: <strong>{stats.high}</strong></span>
        </div>
      </div>
    </div>
  );
}
