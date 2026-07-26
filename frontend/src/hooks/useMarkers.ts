import { useMemo, useState, useEffect } from "react";
import { Incident, useGlobeStore } from "../store/globeStore";

export function useMarkers(incidents: Incident[]) {
  const timelineFilter = useGlobeStore((state) => state.timelineFilter);
  const searchQuery = useGlobeStore((state) => state.searchQuery);
  const selectedDistrict = useGlobeStore((state) => state.selectedDistrict);

  // Track newly arrived incidents for drop animation
  const [animatedIncidentIds, setAnimatedIncidentIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Detect new incidents added to list
    const currentIds = new Set(incidents.map((i) => i.id));
    setAnimatedIncidentIds((prev) => {
      const updated = new Set(prev);
      currentIds.forEach((id) => updated.add(id));
      return updated;
    });
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    const now = Date.now();
    return incidents.filter((incident) => {
      // 1. Timeline filter
      if (incident.timestamp) {
        const time = new Date(incident.timestamp).getTime();
        const diffHours = (now - time) / (1000 * 60 * 60);

        if (timelineFilter === "hour" && diffHours > 1) return false;
        if (timelineFilter === "today" && diffHours > 24) return false;
        if (timelineFilter === "yesterday" && (diffHours < 24 || diffHours > 48)) return false;
        if (timelineFilter === "week" && diffHours > 24 * 7) return false;
        if (timelineFilter === "month" && diffHours > 24 * 30) return false;
      }

      // 2. District filter if selected
      if (selectedDistrict && incident.district && incident.district.toLowerCase() !== selectedDistrict.toLowerCase()) {
        return false;
      }

      // 3. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = incident.title?.toLowerCase().includes(q);
        const matchType = incident.type?.toLowerCase().includes(q);
        const matchDistrict = incident.district?.toLowerCase().includes(q);
        const matchId = incident.id.toLowerCase().includes(q);
        if (!matchTitle && !matchType && !matchDistrict && !matchId) return false;
      }

      return true;
    });
  }, [incidents, timelineFilter, selectedDistrict, searchQuery]);

  const stats = useMemo(() => {
    const total = filteredIncidents.length;
    const critical = filteredIncidents.filter((i) => i.severity === "critical").length;
    const high = filteredIncidents.filter((i) => i.severity === "high").length;
    const medium = filteredIncidents.filter((i) => i.severity === "medium").length;
    const low = filteredIncidents.filter((i) => i.severity === "low").length;
    return { total, critical, high, medium, low };
  }, [filteredIncidents]);

  return {
    filteredIncidents,
    stats,
    animatedIncidentIds,
  };
}
