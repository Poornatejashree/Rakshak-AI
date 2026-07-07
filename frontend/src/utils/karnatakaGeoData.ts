export interface DistrictProperties {
  name: string;
  totalCrimes: number;
  policeStationsCount: number;
  solvedPercentage: number;
  activeAlerts: number;
  riskScore: "Low" | "Medium" | "High" | "Critical";
}

export interface DistrictFeature {
  type: "Feature";
  properties: DistrictProperties;
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
}

export interface KarnatakaGeoJSON {
  type: "FeatureCollection";
  features: DistrictFeature[];
}

export interface Incident {
  id: string;
  category: "Theft" | "Assault" | "Narcotics" | "Cybercrime" | "Burglary";
  subcategory: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  lat: number;
  lng: number;
  timestamp: string; // ISO string
  description: string;
  district: string;
  status: "Reported" | "Under Investigation" | "Resolved";
}

export interface PoliceStation {
  id: string;
  name: string;
  district: string;
  contact: string;
  chief: string;
  lat: number;
  lng: number;
  staffCount: number;
  activePatrols: number;
  activeCases: number;
  solvedCases: number;
  status: "Active" | "Standby" | "Patrolling";
}

export const DISTRICT_SPECS = [
  { name: "Bengaluru Urban", lat: 12.9716, lng: 77.5946, rx: 0.16, ry: 0.16, seed: 1, riskScore: "Critical", totalCrimes: 1420, policeStationsCount: 48, activeAlerts: 14, solvedPercentage: 74 },
  { name: "Mysuru", lat: 12.2958, lng: 76.6394, rx: 0.22, ry: 0.22, seed: 2, riskScore: "High", totalCrimes: 580, policeStationsCount: 22, activeAlerts: 4, solvedPercentage: 81 },
  { name: "Belagavi", lat: 15.8497, lng: 74.4977, rx: 0.28, ry: 0.26, seed: 3, riskScore: "High", totalCrimes: 710, policeStationsCount: 25, activeAlerts: 6, solvedPercentage: 76 },
  { name: "Dharwad", lat: 15.4589, lng: 75.0078, rx: 0.18, ry: 0.18, seed: 4, riskScore: "Medium", totalCrimes: 490, policeStationsCount: 18, activeAlerts: 3, solvedPercentage: 79 },
  { name: "Dakshina Kannada", lat: 12.9141, lng: 74.8560, rx: 0.16, ry: 0.18, seed: 5, riskScore: "High", totalCrimes: 640, policeStationsCount: 20, activeAlerts: 5, solvedPercentage: 72 },
  { name: "Kalaburagi", lat: 17.3297, lng: 76.8343, rx: 0.26, ry: 0.24, seed: 6, riskScore: "Critical", totalCrimes: 880, policeStationsCount: 26, activeAlerts: 9, solvedPercentage: 68 },
  { name: "Shivamogga", lat: 13.9299, lng: 75.5681, rx: 0.22, ry: 0.22, seed: 7, riskScore: "Medium", totalCrimes: 380, policeStationsCount: 15, activeAlerts: 2, solvedPercentage: 83 },
  { name: "Ballari", lat: 15.1394, lng: 76.9214, rx: 0.20, ry: 0.18, seed: 8, riskScore: "High", totalCrimes: 520, policeStationsCount: 16, activeAlerts: 4, solvedPercentage: 77 },
  { name: "Tumakuru", lat: 13.3392, lng: 77.1140, rx: 0.24, ry: 0.22, seed: 9, riskScore: "Medium", totalCrimes: 410, policeStationsCount: 19, activeAlerts: 3, solvedPercentage: 80 },
  { name: "Chikkamagaluru", lat: 13.3185, lng: 75.7761, rx: 0.20, ry: 0.20, seed: 10, riskScore: "Low", totalCrimes: 220, policeStationsCount: 12, activeAlerts: 1, solvedPercentage: 88 },
  { name: "Kodagu", lat: 12.4244, lng: 75.7382, rx: 0.15, ry: 0.15, seed: 11, riskScore: "Low", totalCrimes: 140, policeStationsCount: 8, activeAlerts: 0, solvedPercentage: 92 },
  { name: "Udupi", lat: 13.3409, lng: 74.7421, rx: 0.12, ry: 0.14, seed: 12, riskScore: "Low", totalCrimes: 190, policeStationsCount: 10, activeAlerts: 1, solvedPercentage: 89 },
  { name: "Uttara Kannada", lat: 14.7937, lng: 74.6853, rx: 0.26, ry: 0.22, seed: 13, riskScore: "Low", totalCrimes: 260, policeStationsCount: 14, activeAlerts: 1, solvedPercentage: 86 },
  { name: "Bidar", lat: 17.9104, lng: 77.5097, rx: 0.16, ry: 0.16, seed: 14, riskScore: "Medium", totalCrimes: 310, policeStationsCount: 12, activeAlerts: 2, solvedPercentage: 82 },
  { name: "Vijayapura", lat: 16.8302, lng: 75.7100, rx: 0.24, ry: 0.22, seed: 15, riskScore: "High", totalCrimes: 480, policeStationsCount: 18, activeAlerts: 4, solvedPercentage: 75 }
] as const;

function generateWarpedPolygon(lat: number, lng: number, rx: number, ry: number, seed: number) {
  const points: [number, number][] = [];
  const sides = 8; // octagon boundaries for high fidelity
  for (let i = 0; i < sides; i++) {
    const angle = (i * 2 * Math.PI) / sides;
    // Introduce deterministic variance
    const variance = 0.85 + Math.sin(seed * 1.5 + i) * 0.15;
    points.push([
      lat + Math.sin(angle) * rx * variance,
      lng + Math.cos(angle) * ry * variance
    ]);
  }
  points.push(points[0]); // close the polygon loop
  return [points];
}

export const getKarnatakaGeoJSON = (): KarnatakaGeoJSON => {
  return {
    type: "FeatureCollection",
    features: DISTRICT_SPECS.map((spec) => {
      const polygonCoords = generateWarpedPolygon(spec.lat, spec.lng, spec.rx, spec.ry, spec.seed);
      // GeoJSON polygon expects [lng, lat] coordinate format
      const lngLatCoords = polygonCoords.map((ring) =>
        ring.map((pt) => [pt[1], pt[0]])
      );
      return {
        type: "Feature",
        properties: {
          name: spec.name,
          totalCrimes: spec.totalCrimes,
          policeStationsCount: spec.policeStationsCount,
          solvedPercentage: spec.solvedPercentage,
          activeAlerts: spec.activeAlerts,
          riskScore: spec.riskScore as any
        },
        geometry: {
          type: "Polygon",
          coordinates: lngLatCoords
        }
      };
    })
  };
};

const CATEGORIES = ["Theft", "Assault", "Narcotics", "Cybercrime", "Burglary"] as const;
const STATUSES = ["Reported", "Under Investigation", "Resolved"] as const;

const SUBCATEGORIES: Record<string, string[]> = {
  Theft: ["Chain Snatching", "Vehicle Theft", "Pickpocketing", "Mobile Snatching"],
  Assault: ["Street Brawl", "Domestic Dispute", "Physical Assault", "Armed Clash"],
  Narcotics: ["Drug Peddling", "Contraband Possession", "Narcotics Smuggling", "Illegal Warehouse Storage"],
  Cybercrime: ["Phishing Attack", "Credit Card Fraud", "Ransomware Attack", "Identity Theft"],
  Burglary: ["Residential Break-in", "Commercial Burgle", "Warehouse Break-in", "Shop Looting"]
};

export function generateDummyIncidents(count = 180): Incident[] {
  const incidents: Incident[] = [];
  
  // Weights for districts to make crime density realistic
  const districtWeights = DISTRICT_SPECS.map(d => {
    if (d.riskScore === "Critical") return { spec: d, weight: 10 };
    if (d.riskScore === "High") return { spec: d, weight: 6 };
    if (d.riskScore === "Medium") return { spec: d, weight: 3 };
    return { spec: d, weight: 1 };
  });

  const totalWeight = districtWeights.reduce((sum, d) => sum + d.weight, 0);

  let seed = 12345;
  const rand = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  const pickDistrict = () => {
    let r = rand() * totalWeight;
    for (const dw of districtWeights) {
      r -= dw.weight;
      if (r <= 0) return dw.spec;
    }
    return districtWeights[0].spec;
  };

  for (let i = 1; i <= count; i++) {
    const districtSpec = pickDistrict();
    const cat = CATEGORIES[Math.floor(rand() * CATEGORIES.length)];
    const subs = SUBCATEGORIES[cat];
    const subcat = subs[Math.floor(rand() * subs.length)];
    
    const sevVal = rand();
    const severity = sevVal < 0.12 ? "Critical" : sevVal < 0.38 ? "High" : sevVal < 0.72 ? "Medium" : "Low";
    const status = STATUSES[Math.floor(rand() * STATUSES.length)];

    const angle = rand() * 2 * Math.PI;
    const distanceFactor = 0.15 + rand() * 0.6; // Keep spacing natural
    const latOffset = Math.sin(angle) * districtSpec.rx * distanceFactor;
    const lngOffset = Math.cos(angle) * districtSpec.ry * distanceFactor;

    const lat = districtSpec.lat + latOffset;
    const lng = districtSpec.lng + lngOffset;

    // Time: within last 180 days relative to July 5, 2026
    const baseTime = new Date("2026-07-05T21:33:42+05:30").getTime();
    const daysAgo = rand() * 180;
    const timestamp = new Date(baseTime - daysAgo * 24 * 60 * 60 * 1000).toISOString();

    const description = `${subcat} event flagged in ${districtSpec.name} sector. Local units dispatched. Action Status: ${status}.`;

    incidents.push({
      id: `INC-${10000 + i}`,
      category: cat,
      subcategory: subcat,
      severity,
      lat,
      lng,
      timestamp,
      description,
      district: districtSpec.name,
      status
    });
  }

  return incidents.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

const STATION_NAMES = [
  { district: "Bengaluru Urban", stations: ["Koramangala Police Station", "Indiranagar Police Station", "Whitefield Police Station", "MG Road Sector Head", "Jayanagar Beat 4"] },
  { district: "Mysuru", stations: ["Lashkar Division HQ", "Devaraja Police Station", "Vidyaranyapuram Sector Office"] },
  { district: "Belagavi", stations: ["Khade Bazar HQ", "Belagavi Town Station", "Camp Area Post"] },
  { district: "Dharwad", stations: ["Hubli Suburban Central", "Dharwad Town Station"] },
  { district: "Dakshina Kannada", stations: ["Pandeshwar Division HQ", "Kadri East Beat Post"] },
  { district: "Kalaburagi", stations: ["Chowk Station Office", "University Area Post"] },
  { district: "Shivamogga", stations: ["Doddapet Central Office", "Tunga Nagar Post"] },
  { district: "Ballari", stations: ["Brucepet Beat Central", "Cowl Bazar Station"] },
  { district: "Tumakuru", stations: ["Kyathasandra Police Station", "Tumakuru Town HQ"] }
];

export function generatePoliceStations(): PoliceStation[] {
  const stations: PoliceStation[] = [];
  let seed = 9999;
  const rand = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  STATION_NAMES.forEach((entry, idx) => {
    const spec = DISTRICT_SPECS.find(d => d.name === entry.district);
    if (!spec) return;

    entry.stations.forEach((name, sIdx) => {
      const angle = (sIdx * 2 * Math.PI) / entry.stations.length;
      const lat = spec.lat + Math.sin(angle) * spec.rx * 0.45;
      const lng = spec.lng + Math.cos(angle) * spec.ry * 0.45;

      const staffCount = Math.floor(30 + rand() * 40);
      const activePatrols = Math.floor(4 + rand() * 6);
      const activeCases = Math.floor(12 + rand() * 18);
      const solvedCases = Math.floor(60 + rand() * 70);
      const statusList: Array<"Active" | "Standby" | "Patrolling"> = ["Active", "Standby", "Patrolling"];
      const status = statusList[Math.floor(rand() * statusList.length)];

      const officerNames = ["ACP R. K. Patil", "Inspector Sunitha Rao", "DCP Manoj Kumar", "Inspector H. D. Gowda", "Inspector Priya Sen", "ACP Amit Hegde"];
      const chief = officerNames[Math.floor(rand() * officerNames.length)];

      stations.push({
        id: `PS-${100 + idx * 5 + sIdx}`,
        name,
        district: entry.district,
        contact: `+91 80 22${Math.floor(100000 + rand() * 899999)}`,
        chief,
        lat,
        lng,
        staffCount,
        activePatrols,
        activeCases,
        solvedCases,
        status
      });
    });
  });

  return stations;
}
