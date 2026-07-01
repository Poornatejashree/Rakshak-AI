import React, { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import L from "leaflet";
import { Navigation, Info } from "lucide-react";

interface Hotspot {
  id: number;
  lat: number;
  lng: number;
  intensity: number;
  label: string;
  riskScore: string;
  incidents: number;
}

export const CrimeHotspots: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const { data: hotspots, isLoading, error } = useQuery<Hotspot[]>({
    queryKey: ["hotspots"],
    queryFn: () => api.get("/analytics/hotspots").then((res) => res.data),
  });

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Centered around coordinate reference CP (28.6139, 77.2090)
    const map = L.map(mapContainerRef.current, {
      center: [28.6139, 77.2090],
      zoom: 13,
      zoomControl: false,
    });

    // Dark Matter tile layer for Palantir-like theme style
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 18,
    }).addTo(map);

    // Zoom controls at bottom-right
    L.control.zoom({ position: "bottomright" }).addTo(map);

    mapRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update Hotspot overlay markers when data is loaded
  useEffect(() => {
    if (!mapRef.current || !markersLayerRef.current || !hotspots) return;

    // Clear old layers
    markersLayerRef.current.clearLayers();

    hotspots.forEach((spot) => {
      // Risk Color determinations
      const color =
        spot.riskScore === "Critical"
          ? "#ef4444" // Crimson
          : spot.riskScore === "High"
          ? "#f97316" // Orange
          : "#eab308"; // Amber

      // Draw risk circles
      const circle = L.circle([spot.lat, spot.lng], {
        color: color,
        fillColor: color,
        fillOpacity: 0.25,
        radius: 250 + spot.intensity * 200,
        weight: 1.5,
      });

      // Bind detailed popup
      circle.bindPopup(`
        <div style="color: #f8fafc; font-family: sans-serif; padding: 4px;">
          <h4 style="margin: 0 0 6px 0; font-size: 13px; font-weight: 600; border-bottom: 1px solid #334155; padding-bottom: 4px;">
            ${spot.label}
          </h4>
          <div style="font-size: 11px; margin-bottom: 2px;">
            <strong>Risk Grade:</strong> 
            <span style="color: ${color}; font-weight: bold; text-transform: uppercase;">
              ${spot.riskScore}
            </span>
          </div>
          <div style="font-size: 11px;">
            <strong>Incidents (Q2):</strong> ${spot.incidents}
          </div>
        </div>
      `, {
        className: "custom-leaflet-popup",
      });

      markersLayerRef.current?.addLayer(circle);
    });

    // Adjust view to contain all markers
    if (hotspots.length > 0) {
      const group = L.featureGroup(
        hotspots.map((spot) => L.marker([spot.lat, spot.lng]))
      );
      mapRef.current.fitBounds(group.getBounds().pad(0.1));
    }
  }, [hotspots]);

  return (
    <div className="flex-1 flex flex-col space-y-6 min-h-0">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
            Geospatial Hotspots
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            HEAT DENSITY & PATTERN VECTOR LAYER
          </p>
        </div>

        <div className="flex items-center space-x-2 font-mono text-[10px] text-slate-500">
          <Navigation className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>GRID COORDINATE SCANNER READY</span>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        {/* Left Side Info panel */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 lg:col-span-1 flex flex-col space-y-5">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <Info className="w-4 h-4 text-cyan-400" />
            <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
              Hotspot Indicators
            </h3>
          </div>

          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <span className="text-xs text-slate-500">Loading metrics...</span>
            </div>
          ) : error ? (
            <div className="text-xs text-red-400">Failed to load hotspot data.</div>
          ) : (
            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              {hotspots?.map((spot) => (
                <div
                  key={spot.id}
                  onClick={() => {
                    if (mapRef.current) {
                      mapRef.current.setView([spot.lat, spot.lng], 14);
                    }
                  }}
                  className="p-3 bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-lg hover:border-cyan-500/40 transition cursor-pointer"
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-bold text-slate-500">
                      ID #{spot.id}0
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded font-mono ${
                        spot.riskScore === "Critical"
                          ? "bg-rose-500/10 text-rose-400"
                          : spot.riskScore === "High"
                          ? "bg-orange-500/10 text-orange-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {spot.riskScore}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-2 truncate">
                    {spot.label}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-mono mt-1">
                    {spot.incidents} Incidents Flagged
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side Map Canvas */}
        <div className="lg:col-span-3 h-[65vh] lg:h-auto rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 relative shadow-inner">
          <div ref={mapContainerRef} className="absolute inset-0 z-10" />

          {/* Leaflet Custom Style Overrides Injection */}
          <style>{`
            .custom-leaflet-popup .leaflet-popup-content-wrapper {
              background: #0f172a !important;
              border: 1px solid #1e293b !important;
              border-radius: 8px !important;
            }
            .custom-leaflet-popup .leaflet-popup-tip {
              background: #0f172a !important;
              border: 1px solid #1e293b !important;
            }
            .leaflet-bar a {
              background: #0f172a !important;
              border-color: #1e293b !important;
              color: #94a3b8 !important;
            }
            .leaflet-bar a:hover {
              background: #1e293b !important;
              color: #f8fafc !important;
            }
          `}</style>
        </div>
      </div>
    </div>
  );
};
