export type GlobeSeverity = "low" | "medium" | "high" | "critical";

export interface GlobeIncident {
  id: string;
  type: string;
  location: string;
  severity: GlobeSeverity;
  status: "active" | "investigating" | "resolved" | "pending";
  time: string;
  assignedTo?: string;
  latitude?: number;
  longitude?: number;
  riskScore?: number;
}

export interface GlobePoint extends GlobeIncident {
  lat: number;
  lng: number;
  color: string;
  riskScore: number;
}