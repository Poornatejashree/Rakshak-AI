import { useMemo } from "react";
import { GlobeScene } from "../Globe/GlobeScene";
import { Incident } from "../../store/globeStore";
import { generateDummyIncidents } from "../../utils/karnatakaGeoData";

interface IncidentGlobeProps {
  incidents?: Incident[] | any[];
  onIncidentSelect?: (incident: Incident | null) => void;
  selectedIncident?: Incident | null;
  className?: string;
}

export function IncidentGlobe({ incidents, className }: IncidentGlobeProps) {
  // Format provided incidents or fallback to Karnataka dummy dataset
  const formattedIncidents: Incident[] = useMemo(() => {
    if (incidents && incidents.length > 0) {
      return incidents.map((inc, index) => {
        let lat = 15.3173;
        let lng = 75.7139;
        if (typeof inc.location === "object" && inc.location?.coordinates) {
          lng = inc.location.coordinates[0];
          lat = inc.location.coordinates[1];
        } else if (inc.coordinates && Array.isArray(inc.coordinates)) {
          lng = inc.coordinates[0];
          lat = inc.coordinates[1];
        } else if (inc.lat !== undefined && inc.lng !== undefined) {
          lat = inc.lat;
          lng = inc.lng;
        }

        return {
          id: inc.id || `INC-${index + 1}`,
          title: inc.title || inc.category || "Active Incident",
          description: inc.description || "Emergency telemetry reported.",
          type: inc.type || inc.category || "Incident",
          severity: (inc.severity?.toLowerCase() as any) || "medium",
          timestamp: inc.timestamp || new Date().toISOString(),
          district: inc.district || "Karnataka",
          status: inc.status || "Under Investigation",
          responseTeam: inc.responseTeam || "Karnataka Police Patrol",
          aiRiskScore: inc.aiRiskScore || Math.floor(70 + Math.random() * 25),
          recommendedActions: inc.recommendedActions || [
            "Deploy nearest police patrol unit",
            "Notify district command center",
            "Monitor traffic feeds",
          ],
          lat,
          lng,
        };
      });
    }

    // Fallback to Karnataka GeoJSON dummy incidents
    const sampleList = generateDummyIncidents(18);
    return sampleList.map((inc) => ({
      id: inc.id,
      title: `${inc.category} - ${inc.subcategory}`,
      description: inc.description,
      type: inc.category,
      severity: inc.severity.toLowerCase() as any,
      timestamp: inc.timestamp,
      district: inc.district,
      status: inc.status,
      responseTeam: "Karnataka Emergency Response Unit",
      aiRiskScore: Math.floor(75 + Math.random() * 20),
      recommendedActions: [
        "Deploy quick response team (QRT)",
        "Isolate area radius 500m",
        "Coordinate with district control room",
      ],
      lat: inc.lat,
      lng: inc.lng,
    }));
  }, [incidents]);

  return <GlobeScene incidents={formattedIncidents} className={className} />;
}

export default IncidentGlobe;
