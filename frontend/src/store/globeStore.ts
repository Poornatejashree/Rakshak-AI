import { useState, useEffect } from "react";

export type IncidentSeverity = "critical" | "high" | "medium" | "low";

export interface Incident {
  id: string;
  title?: string;
  description?: string;
  type?: string;
  severity: IncidentSeverity;
  timestamp?: string;
  district?: string;
  status?: string;
  responseTeam?: string;
  aiRiskScore?: number;
  recommendedActions?: string[];
  location?: {
    address?: string;
    coordinates?: [number, number]; // [lng, lat]
  } | string;
  lat?: number;
  lng?: number;
}

export type TimelineFilter = "all" | "hour" | "today" | "yesterday" | "week" | "month";
export type ZoomLevel = 1 | 2 | 3 | 4;

export interface LayerState {
  heatmap: boolean;
  weatherRain: boolean;
  weatherClouds: boolean;
  weatherTemp: boolean;
  weatherWind: boolean;
  floodRisk: boolean;
  fireRisk: boolean;
  arcs: boolean;
  cityLabels: boolean;
  districtBorders: boolean;
}

export interface SearchBeacon {
  lat: number;
  lng: number;
  name: string;
  type: string;
}

export interface GlobeState {
  selectedDistrict: string | null;
  hoveredDistrict: string | null;
  selectedIncident: Incident | null;
  hoveredIncident: Incident | null;
  hoverPosition: { x: number; y: number } | null;
  searchQuery: string;
  searchBeacon: SearchBeacon | null;
  timelineFilter: TimelineFilter;
  layers: LayerState;
  isAutoRotating: boolean;
  userInteracting: boolean;
  cameraFocus: { lat: number; lng: number; altitude: number } | null;
  zoomLevel: ZoomLevel;
  cameraDistance: number;
}

const initialState: GlobeState = {
  selectedDistrict: null,
  hoveredDistrict: null,
  selectedIncident: null,
  hoveredIncident: null,
  hoverPosition: null,
  searchQuery: "",
  searchBeacon: null,
  timelineFilter: "all",
  layers: {
    heatmap: false,
    weatherRain: false,
    weatherClouds: true,
    weatherTemp: false,
    weatherWind: false,
    floodRisk: false,
    fireRisk: false,
    arcs: true,
    cityLabels: true,
    districtBorders: true,
  },
  isAutoRotating: true,
  userInteracting: false,
  cameraFocus: null,
  zoomLevel: 2,
  cameraDistance: 230,
};

type Listener = (state: GlobeState) => void;
let globalState: GlobeState = { ...initialState };
const listeners = new Set<Listener>();

export const globeStore = {
  getState: () => globalState,
  setState: (fn: (prev: GlobeState) => Partial<GlobeState>) => {
    globalState = { ...globalState, ...fn(globalState) };
    listeners.forEach((l) => l(globalState));
  },
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  reset: () => {
    globalState = { ...initialState };
    listeners.forEach((l) => l(globalState));
  },
};

export function useGlobeStore<T>(selector: (state: GlobeState) => T): T {
  const [state, setState] = useState(() => selector(globalState));

  useEffect(() => {
    const unsub = globeStore.subscribe((newState) => {
      const selected = selector(newState);
      setState(selected);
    });
    return unsub;
  }, [selector]);

  return state;
}

export const setGlobeSelection = (district: string | null, incident: Incident | null = null) => {
  globeStore.setState(() => ({
    selectedDistrict: district,
    selectedIncident: incident,
    ...(district && !incident
      ? { cameraFocus: getDistrictCenter(district) }
      : incident
      ? { cameraFocus: getIncidentFocus(incident) }
      : {}),
  }));
};

export const toggleGlobeLayer = (layerKey: keyof LayerState) => {
  globeStore.setState((prev) => ({
    layers: {
      ...prev.layers,
      [layerKey]: !prev.layers[layerKey],
    },
  }));
};

function getDistrictCenter(districtName: string) {
  const centers: Record<string, { lat: number; lng: number; altitude: number }> = {
    "Bengaluru Urban": { lat: 12.9716, lng: 77.5946, altitude: 0.6 },
    Mysuru: { lat: 12.2958, lng: 76.6394, altitude: 0.7 },
    Belagavi: { lat: 15.8497, lng: 74.4977, altitude: 0.7 },
    Dharwad: { lat: 15.4589, lng: 75.0078, altitude: 0.7 },
    "Dakshina Kannada": { lat: 12.9141, lng: 74.856, altitude: 0.7 },
    Kalaburagi: { lat: 17.3297, lng: 76.8343, altitude: 0.7 },
    Shivamogga: { lat: 13.9299, lng: 75.5681, altitude: 0.7 },
    Ballari: { lat: 15.1394, lng: 76.9214, altitude: 0.7 },
    Tumakuru: { lat: 13.3392, lng: 77.114, altitude: 0.7 },
  };
  return centers[districtName] || { lat: 15.3173, lng: 75.7139, altitude: 0.8 };
}

function getIncidentFocus(incident: Incident) {
  let lat = 15.3173;
  let lng = 75.7139;
  if (typeof incident.location === "object" && incident.location?.coordinates) {
    lng = incident.location.coordinates[0];
    lat = incident.location.coordinates[1];
  } else if (incident.lat !== undefined && incident.lng !== undefined) {
    lat = incident.lat;
    lng = incident.lng;
  }
  return { lat, lng, altitude: 0.5 };
}
