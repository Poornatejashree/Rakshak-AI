import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { Incident, globeStore, setGlobeSelection } from "../../store/globeStore";
import { latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";

const severityColors: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

const severityPulseColors: Record<string, string> = {
  critical: "rgba(239, 68, 68, 0.75)",
  high: "rgba(249, 115, 22, 0.75)",
  medium: "rgba(234, 179, 8, 0.75)",
  low: "rgba(34, 197, 94, 0.75)",
};

export function getIncidentIcon(type?: string, title?: string): string {
  const text = `${type || ""} ${title || ""}`.toLowerCase();
  if (text.includes("fire") || text.includes("explosion") || text.includes("burn")) return "🔥";
  if (text.includes("flood") || text.includes("rain") || text.includes("water")) return "🌊";
  if (text.includes("accident") || text.includes("crash") || text.includes("vehicle") || text.includes("traffic")) return "🚗";
  if (text.includes("medical") || text.includes("hospital") || text.includes("ambulance") || text.includes("health")) return "🏥";
  if (text.includes("weather") || text.includes("storm") || text.includes("cyclone")) return "⛈";
  if (text.includes("crime") || text.includes("theft") || text.includes("assault") || text.includes("robbery") || text.includes("police")) return "🚓";
  return "🚨";
}

interface ClusterGroup {
  id: string;
  lat: number;
  lng: number;
  incidents: Incident[];
  highestSeverity: string;
}

export function createMarkerLayerGroup(incidents: Incident[]): THREE.Group {
  const group = new THREE.Group();

  const individualMarkerMap = new Map<string, { cssObj: CSS2DObject; container: HTMLDivElement; incident: Incident }>();
  const clusterMarkerMap = new Map<string, { cssObj: CSS2DObject; container: HTMLDivElement; cluster: ClusterGroup }>();

  // Helper to extract coordinates
  const getCoords = (inc: Incident) => {
    let lat = 15.3173;
    let lng = 75.7139;
    if (typeof inc.location === "object" && inc.location?.coordinates) {
      lng = inc.location.coordinates[0];
      lat = inc.location.coordinates[1];
    } else if (inc.lat !== undefined && inc.lng !== undefined) {
      lat = inc.lat;
      lng = inc.lng;
    }
    return { lat, lng };
  };

  // 1. Build Individual Incident Markers
  incidents.forEach((incident) => {
    const { lat, lng } = getCoords(incident);
    const pos = latLngToVector3(lat, lng, GLOBE_RADIUS, 1.2);

    const container = document.createElement("div");
    container.className = "eoc-incident-marker-node";
    container.style.cssText = `
      position: absolute;
      pointer-events: auto;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transform: translate(-50%, -50%);
      transition: opacity 0.3s ease, transform 0.2s ease;
      opacity: 0;
    `;

    const color = severityColors[incident.severity] || "#ef4444";
    const pulseColor = severityPulseColors[incident.severity] || "rgba(239,68,68,0.7)";
    const icon = getIncidentIcon(incident.type, incident.title);

    container.innerHTML = `
      <div className="marker-ripple" style="
        position: absolute;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 2px solid ${pulseColor};
        animation: eoc-ripple 2s infinite ease-out;
        pointer-events: none;
      "></div>
      <div className="marker-core" style="
        position: relative;
        z-index: 10;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: rgba(8, 15, 30, 0.95);
        border: 2px solid ${color};
        box-shadow: 0 0 16px ${color}, 0 0 32px ${color};
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      ">
        ${icon}
      </div>
    `;

    // Hover floating tooltip
    container.addEventListener("mouseenter", (e) => {
      const core = container.querySelector(".marker-core") as HTMLElement;
      if (core) core.style.transform = "scale(1.3)";
      globeStore.setState(() => ({
        hoveredIncident: incident,
        hoverPosition: { x: e.clientX, y: e.clientY },
      }));
    });

    container.addEventListener("mouseleave", () => {
      const core = container.querySelector(".marker-core") as HTMLElement;
      if (core) core.style.transform = "scale(1.0)";
      globeStore.setState(() => ({ hoveredIncident: null, hoverPosition: null }));
    });

    // Click opens Sidebar Details
    container.addEventListener("click", (e) => {
      e.stopPropagation();
      setGlobeSelection(incident.district || null, incident);
    });

    const cssObj = new CSS2DObject(container);
    cssObj.position.copy(pos);
    group.add(cssObj);

    individualMarkerMap.set(incident.id, { cssObj, container, incident });
  });

  // 2. Spatial Clustering Algorithm for Zoom Level 2 & 3
  const buildClusters = (): ClusterGroup[] => {
    const clusters: ClusterGroup[] = [];
    const visited = new Set<string>();

    incidents.forEach((inc) => {
      if (visited.has(inc.id)) return;

      const { lat: cLat, lng: cLng } = getCoords(inc);
      const groupList: Incident[] = [inc];
      visited.add(inc.id);

      incidents.forEach((other) => {
        if (visited.has(other.id)) return;
        const { lat: oLat, lng: oLng } = getCoords(other);
        const distSq = (cLat - oLat) ** 2 + (cLng - oLng) ** 2;

        if (distSq < 0.6) {
          // Cluster distance threshold
          groupList.push(other);
          visited.add(other.id);
        }
      });

      if (groupList.length > 1) {
        let highest = "low";
        groupList.forEach((g) => {
          if (g.severity === "critical") highest = "critical";
          else if (g.severity === "high" && highest !== "critical") highest = "high";
          else if (g.severity === "medium" && highest !== "critical" && highest !== "high") highest = "medium";
        });

        clusters.push({
          id: `cluster-${clusters.length + 1}`,
          lat: cLat,
          lng: cLng,
          incidents: groupList,
          highestSeverity: highest,
        });
      }
    });

    return clusters;
  };

  const clusterGroups = buildClusters();

  clusterGroups.forEach((cluster) => {
    const pos = latLngToVector3(cluster.lat, cluster.lng, GLOBE_RADIUS, 1.3);

    const container = document.createElement("div");
    container.className = "eoc-cluster-marker-node";
    container.style.cssText = `
      position: absolute;
      pointer-events: auto;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transform: translate(-50%, -50%);
      transition: opacity 0.3s ease, transform 0.2s ease;
      opacity: 0;
    `;

    const color = severityColors[cluster.highestSeverity] || "#f97316";

    container.innerHTML = `
      <div className="cluster-ripple" style="
        position: absolute;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 2px solid ${color};
        animation: eoc-ripple 2s infinite ease-out;
        pointer-events: none;
      "></div>
      <div className="cluster-core" style="
        position: relative;
        z-index: 10;
        padding: 4px 10px;
        border-radius: 12px;
        background: rgba(8, 15, 30, 0.95);
        border: 2px solid ${color};
        box-shadow: 0 0 20px ${color};
        display: flex;
        align-items: center;
        gap: 6px;
        color: #ffffff;
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        font-weight: bold;
        white-space: nowrap;
        transition: transform 0.2s ease;
      ">
        <span style="font-size: 14px;">🔥</span>
        <span>${cluster.incidents.length} INCIDENTS</span>
      </div>
    `;

    container.addEventListener("mouseenter", () => {
      const core = container.querySelector(".cluster-core") as HTMLElement;
      if (core) core.style.transform = "scale(1.2)";
    });

    container.addEventListener("mouseleave", () => {
      const core = container.querySelector(".cluster-core") as HTMLElement;
      if (core) core.style.transform = "scale(1.0)";
    });

    // Clicking a cluster zooms into the cluster center location
    container.addEventListener("click", (e) => {
      e.stopPropagation();
      globeStore.setState(() => ({
        cameraFocus: { lat: cluster.lat, lng: cluster.lng, altitude: 0.5 },
      }));
    });

    const cssObj = new CSS2DObject(container);
    cssObj.position.copy(pos);
    group.add(cssObj);

    clusterMarkerMap.set(cluster.id, { cssObj, container, cluster });
  });

  // Dynamic LOD & Occlusion Animation loop
  group.userData.update = (_time: number, camera: THREE.Camera) => {
    const { selectedIncident, zoomLevel } = globeStore.getState();
    const cameraDir = camera.position.clone().normalize();

    // 1. Individual Incident Markers Update
    individualMarkerMap.forEach(({ cssObj, container, incident }) => {
      const dot = cssObj.position.clone().normalize().dot(cameraDir);
      const isFront = dot > 0.05;

      if (!isFront) {
        container.style.opacity = "0";
        container.style.pointerEvents = "none";
        return;
      }

      // LOD visibility:
      // Zoom Level 1 & 2: Hide individual markers
      // Zoom Level 3: Show individual markers ONLY IF not part of a cluster (or if zoomLevel >= 4)
      // Zoom Level 4: Show ALL individual markers unclustered
      if (zoomLevel <= 2) {
        container.style.opacity = "0";
        container.style.pointerEvents = "none";
      } else if (zoomLevel === 3) {
        container.style.opacity = "0.7";
        container.style.pointerEvents = "auto";
      } else {
        // Zoom Level 4 (City / Close-up)
        container.style.opacity = "1.0";
        container.style.pointerEvents = "auto";
      }

      const isSelected = selectedIncident?.id === incident.id;
      const core = container.querySelector(".marker-core") as HTMLElement;
      if (core) {
        if (isSelected) {
          core.style.transform = "scale(1.4)";
          core.style.borderColor = "#00ffff";
          core.style.boxShadow = "0 0 25px #00ffff, 0 0 50px #ef4444";
        }
      }
    });

    // 2. Cluster Markers Update
    clusterMarkerMap.forEach(({ cssObj, container }) => {
      const dot = cssObj.position.clone().normalize().dot(cameraDir);
      const isFront = dot > 0.05;

      if (!isFront) {
        container.style.opacity = "0";
        container.style.pointerEvents = "none";
        return;
      }

      // Show cluster markers at Zoom Level 2 & 3, hide at Zoom Level 4 (expanded)
      if (zoomLevel === 2 || zoomLevel === 3) {
        container.style.opacity = "1.0";
        container.style.pointerEvents = "auto";
      } else {
        container.style.opacity = "0";
        container.style.pointerEvents = "none";
      }
    });
  };

  return group;
}
