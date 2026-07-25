/**
 * Karnataka District GeoJSON Data
 * Contains district boundaries with risk scores for the globe visualization
 */

export interface KarnatakaDistrictProperties {
  name: string;
  district: string;
  riskScore: "Critical" | "High" | "Medium" | "Low";
  incidents: number;
  population: number;
}

export interface KarnatakaGeoJSONFeature extends GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, KarnatakaDistrictProperties> {}

export interface KarnatakaGeoJSON extends GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, KarnatakaDistrictProperties> {}

/**
 * Karnataka district boundaries with risk data
 * Coordinates are simplified for performance - in production, use full GeoJSON from a proper source
 */
export function getKarnatakaGeoJSON(): KarnatakaGeoJSON {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          name: "Bengaluru Urban",
          district: "Bengaluru Urban",
          riskScore: "Critical",
          incidents: 234,
          population: 9621551,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [77.45, 12.85], [77.75, 12.85], [77.75, 13.15], [77.45, 13.15], [77.45, 12.85]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Mysuru",
          district: "Mysuru",
          riskScore: "High",
          incidents: 156,
          population: 3001127,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.45, 12.15], [76.85, 12.15], [76.85, 12.45], [76.45, 12.45], [76.45, 12.15]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Belagavi",
          district: "Belagavi",
          riskScore: "High",
          incidents: 134,
          population: 4779661,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [74.25, 15.65], [74.75, 15.65], [74.75, 16.05], [74.25, 16.05], [74.25, 15.65]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Dharwad",
          district: "Dharwad",
          riskScore: "Medium",
          incidents: 89,
          population: 1847023,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [74.85, 15.3], [75.15, 15.3], [75.15, 15.6], [74.85, 15.6], [74.85, 15.3]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Dakshina Kannada",
          district: "Dakshina Kannada",
          riskScore: "High",
          incidents: 112,
          population: 2089649,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [74.65, 12.7], [75.05, 12.7], [75.05, 13.1], [74.65, 13.1], [74.65, 12.7]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Kalaburagi",
          district: "Kalaburagi",
          riskScore: "Critical",
          incidents: 178,
          population: 2566326,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.65, 17.15], [77.05, 17.15], [77.05, 17.55], [76.65, 17.55], [76.65, 17.15]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Shivamogga",
          district: "Shivamogga",
          riskScore: "Medium",
          incidents: 76,
          population: 1752753,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.35, 13.75], [75.75, 13.75], [75.75, 14.15], [75.35, 14.15], [75.35, 13.75]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Ballari",
          district: "Ballari",
          riskScore: "High",
          incidents: 123,
          population: 2452595,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.7, 14.95], [77.1, 14.95], [77.1, 15.35], [76.7, 15.35], [76.7, 14.95]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Tumakuru",
          district: "Tumakuru",
          riskScore: "Medium",
          incidents: 98,
          population: 2678980,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.95, 13.15], [77.35, 13.15], [77.35, 13.55], [76.95, 13.55], [76.95, 13.15]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Chikkamagaluru",
          district: "Chikkamagaluru",
          riskScore: "Low",
          incidents: 34,
          population: 1137961,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.55, 13.15], [75.95, 13.15], [75.95, 13.55], [75.55, 13.55], [75.55, 13.15]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Kodagu",
          district: "Kodagu",
          riskScore: "Low",
          incidents: 21,
          population: 554519,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.55, 12.25], [75.95, 12.25], [75.95, 12.65], [75.55, 12.65], [75.55, 12.25]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Udupi",
          district: "Udupi",
          riskScore: "Low",
          incidents: 45,
          population: 1177361,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [74.55, 13.15], [74.95, 13.15], [74.95, 13.55], [74.55, 13.55], [74.55, 13.15]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Uttara Kannada",
          district: "Uttara Kannada",
          riskScore: "Low",
          incidents: 56,
          population: 1437169,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [74.45, 14.6], [74.95, 14.6], [74.95, 15.0], [74.45, 15.0], [74.45, 14.6]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Bidar",
          district: "Bidar",
          riskScore: "Medium",
          incidents: 67,
          population: 1703300,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [77.35, 17.75], [77.75, 17.75], [77.75, 18.15], [77.35, 18.15], [77.35, 17.75]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Vijayapura",
          district: "Vijayapura",
          riskScore: "High",
          incidents: 101,
          population: 2177331,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.55, 16.65], [75.95, 16.65], [75.95, 17.05], [75.55, 17.05], [75.55, 16.65]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Bagalkot",
          district: "Bagalkot",
          riskScore: "Medium",
          incidents: 78,
          population: 1889752,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.55, 16.15], [75.95, 16.15], [75.95, 16.55], [75.55, 16.55], [75.55, 16.15]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Haveri",
          district: "Haveri",
          riskScore: "Medium",
          incidents: 65,
          population: 1597668,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.25, 14.6], [75.65, 14.6], [75.65, 15.0], [75.25, 15.0], [75.25, 14.6]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Gadag",
          district: "Gadag",
          riskScore: "Low",
          incidents: 42,
          population: 1064570,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.55, 15.25], [75.95, 15.25], [75.95, 15.65], [75.55, 15.65], [75.55, 15.25]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Koppal",
          district: "Koppal",
          riskScore: "Medium",
          incidents: 58,
          population: 1389920,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.05, 15.25], [76.45, 15.25], [76.45, 15.65], [76.05, 15.65], [76.05, 15.25]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Raichur",
          district: "Raichur",
          riskScore: "High",
          incidents: 112,
          population: 1928812,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.95, 15.95], [77.45, 15.95], [77.45, 16.35], [76.95, 16.35], [76.95, 15.95]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Yadgir",
          district: "Yadgir",
          riskScore: "Medium",
          incidents: 54,
          population: 1174271,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.95, 16.55], [77.35, 16.55], [77.35, 16.95], [76.95, 16.95], [76.95, 16.55]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Chitradurga",
          district: "Chitradurga",
          riskScore: "Medium",
          incidents: 72,
          population: 1659456,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.25, 14.05], [76.65, 14.05], [76.65, 14.45], [76.25, 14.45], [76.25, 14.05]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Davanagere",
          district: "Davanagere",
          riskScore: "Medium",
          incidents: 81,
          population: 1945497,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.75, 14.3], [76.15, 14.3], [76.15, 14.7], [75.75, 14.7], [75.75, 14.3]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Ramanagara",
          district: "Ramanagara",
          riskScore: "Medium",
          incidents: 56,
          population: 1082636,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [77.15, 12.55], [77.45, 12.55], [77.45, 12.95], [77.15, 12.95], [77.15, 12.55]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Chikkaballapura",
          district: "Chikkaballapura",
          riskScore: "Low",
          incidents: 38,
          population: 1255104,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [77.55, 13.25], [77.95, 13.25], [77.95, 13.65], [77.55, 13.65], [77.55, 13.25]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Kolar",
          district: "Kolar",
          riskScore: "Low",
          incidents: 41,
          population: 1536401,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [77.95, 12.95], [78.35, 12.95], [78.35, 13.35], [77.95, 13.35], [77.95, 12.95]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Mandya",
          district: "Mandya",
          riskScore: "Medium",
          incidents: 69,
          population: 1805769,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.75, 12.45], [77.15, 12.45], [77.15, 12.85], [76.75, 12.85], [76.75, 12.45]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Hassan",
          district: "Hassan",
          riskScore: "Low",
          incidents: 48,
          population: 1776421,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [75.95, 12.85], [76.35, 12.85], [76.35, 13.25], [75.95, 13.25], [75.95, 12.85]
          ]],
        },
      },
      {
        type: "Feature",
        properties: {
          name: "Chamarajanagar",
          district: "Chamarajanagar",
          riskScore: "Low",
          incidents: 32,
          population: 1020791,
        },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [76.75, 11.85], [77.15, 11.85], [77.15, 12.25], [76.75, 12.25], [76.75, 11.85]
          ]],
        },
      },
    ],
  };
}

/**
 * Get district risk color for visualization
 */
export function getDistrictRiskColor(riskScore: KarnatakaDistrictProperties["riskScore"]): string {
  const colors: Record<KarnatakaDistrictProperties["riskScore"], string> = {
    Critical: "#f43f5e",
    High: "#fb923c",
    Medium: "#facc15",
    Low: "#34d399",
  };
  return colors[riskScore] || "#38bdf8";
}

/**
 * Get district risk color with opacity for polygon fill
 */
export function getDistrictRiskColorFill(riskScore: KarnatakaDistrictProperties["riskScore"]): string {
  const colors: Record<KarnatakaDistrictProperties["riskScore"], string> = {
    Critical: "rgba(244, 63, 94, 0.35)",
    High: "rgba(251, 146, 60, 0.3)",
    Medium: "rgba(250, 204, 21, 0.25)",
    Low: "rgba(52, 211, 153, 0.2)",
  };
  return colors[riskScore] || "rgba(56, 189, 248, 0.2)";
}

/**
 * Get district risk color for polygon stroke
 */
export function getDistrictRiskColorStroke(riskScore: KarnatakaDistrictProperties["riskScore"]): string {
  const colors: Record<KarnatakaDistrictProperties["riskScore"], string> = {
    Critical: "#f43f5e",
    High: "#fb923c",
    Medium: "#facc15",
    Low: "#34d399",
  };
  return colors[riskScore] || "#38bdf8";
}

export interface Incident {
  id: string;
  category: string;
  subcategory: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  status: "Reported" | "Under Investigation" | "Resolved";
  district: string;
  description: string;
  timestamp: string;
  lat: number;
  lng: number;
}

export interface PoliceStation {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  contact: string;
}

export interface DistrictSpec {
  name: string;
  riskScore: KarnatakaDistrictProperties["riskScore"];
  coordinates: [number, number];
  population: number;
}

export const DISTRICT_SPECS: DistrictSpec[] = [
  { name: "Bengaluru Urban", riskScore: "Critical", coordinates: [77.5946, 12.9716], population: 9621551 },
  { name: "Mysuru", riskScore: "High", coordinates: [76.6394, 12.2958], population: 3001127 },
  { name: "Belagavi", riskScore: "High", coordinates: [74.4977, 15.8497], population: 4779661 },
  { name: "Dharwad", riskScore: "Medium", coordinates: [75.0078, 15.4589], population: 1847023 },
  { name: "Dakshina Kannada", riskScore: "High", coordinates: [74.8560, 12.9141], population: 2089649 },
  { name: "Kalaburagi", riskScore: "Critical", coordinates: [76.8343, 17.3297], population: 2566326 },
  { name: "Shivamogga", riskScore: "Medium", coordinates: [75.5681, 13.9299], population: 1752753 },
  { name: "Ballari", riskScore: "High", coordinates: [76.9214, 15.1394], population: 2452595 },
  { name: "Tumakuru", riskScore: "Medium", coordinates: [77.1140, 13.3392], population: 2678980 },
];

export function generateDummyIncidents(count: number): Incident[] {
  const samples = [
    { category: "Theft", subcategory: "Vehicle Theft", severity: "Critical", status: "Reported", district: "Bengaluru Urban", description: "Multiple thefts reported near transit hubs.", timestamp: "2026-07-05T21:30:00+05:30", lat: 12.9716, lng: 77.5946 },
    { category: "Drug Trafficking", subcategory: "Distribution", severity: "High", status: "Under Investigation", district: "Mysuru", description: "Suspicious handoff near industrial estate.", timestamp: "2026-07-05T20:45:00+05:30", lat: 12.2958, lng: 76.6394 },
    { category: "Assault", subcategory: "Public Disturbance", severity: "Medium", status: "Resolved", district: "Belagavi", description: "Local altercation deescalated by patrols.", timestamp: "2026-07-05T19:10:00+05:30", lat: 15.8497, lng: 74.4977 },
    { category: "Fraud", subcategory: "Online Scam", severity: "Low", status: "Reported", district: "Dharwad", description: "Victim reports repeated financial fraud.", timestamp: "2026-07-04T18:05:00+05:30", lat: 15.4589, lng: 75.0078 },
    { category: "Burglary", subcategory: "Residential Break-in", severity: "High", status: "Under Investigation", district: "Dakshina Kannada", description: "Multiple residential break-ins reported.", timestamp: "2026-07-03T16:40:00+05:30", lat: 12.9141, lng: 74.8560 },
  ] as const;

  return Array.from({ length: count }, (_, index) => {
    const seed = samples[index % samples.length];
    const offset = index * 0.01;
    return {
      id: `INC-${String(index + 1).padStart(3, "0")}`,
      category: seed.category,
      subcategory: seed.subcategory,
      severity: seed.severity,
      status: seed.status,
      district: seed.district,
      description: seed.description,
      timestamp: new Date(new Date(seed.timestamp).getTime() - index * 60 * 60 * 1000).toISOString(),
      lat: seed.lat + offset,
      lng: seed.lng + offset * 0.8,
    };
  });
}

export function generatePoliceStations(): PoliceStation[] {
  return [
    { id: "PS-001", name: "Bengaluru Central Police Station", district: "Bengaluru Urban", lat: 12.9716, lng: 77.5946, contact: "080-2222-1111" },
    { id: "PS-002", name: "Mysuru City Police Station", district: "Mysuru", lat: 12.2958, lng: 76.6394, contact: "0821-222-3333" },
    { id: "PS-003", name: "Belagavi Rural Police Station", district: "Belagavi", lat: 15.8497, lng: 74.4977, contact: "0831-777-1234" },
    { id: "PS-004", name: "Dharwad Police Station", district: "Dharwad", lat: 15.4589, lng: 75.0078, contact: "0836-222-5678" },
  ];
}