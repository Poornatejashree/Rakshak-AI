import * as THREE from "three";
import { Incident, globeStore } from "../../store/globeStore";
import { GLOBE_RADIUS } from "../../hooks/useGlobe";

export function createHeatmapGroup(incidents: Incident[]): THREE.Group {
  const group = new THREE.Group();

  // Create dynamic canvas for 2D density heatmap
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Dark transparent base
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, 1024, 512);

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

      // Convert lat/lng to UV canvas coordinates
      const x = ((lng + 180) / 360) * 1024;
      const y = ((90 - lat) / 180) * 512;

      const radius = 35;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, inc.severity === "critical" ? "rgba(255,0,0,0.8)" : "rgba(255,165,0,0.7)");
      gradient.addColorStop(0.5, "rgba(255,255,0,0.5)");
      gradient.addColorStop(1, "rgba(0,255,0,0)");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;

  const geometry = new THREE.SphereGeometry(GLOBE_RADIUS * 1.008, 64, 64);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  group.add(mesh);

  group.userData.update = () => {
    const { layers } = globeStore.getState();
    group.visible = layers.heatmap;
  };

  return group;
}
