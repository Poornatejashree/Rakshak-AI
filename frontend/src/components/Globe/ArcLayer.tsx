import * as THREE from "three";
import { latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";
import { globeStore } from "../../store/globeStore";

export interface EmergencyRouteArc {
  id: string;
  type: "police" | "ambulance" | "fire" | "rescue";
  from: { lat: number; lng: number; name: string };
  to: { lat: number; lng: number; name: string };
}

const SAMPLE_ROUTES: EmergencyRouteArc[] = [
  {
    id: "arc-1",
    type: "police",
    from: { lat: 12.9716, lng: 77.5946, name: "Bengaluru HQ" },
    to: { lat: 12.2958, lng: 76.6394, name: "Mysuru Sector" },
  },
  {
    id: "arc-2",
    type: "ambulance",
    from: { lat: 15.3647, lng: 75.1240, name: "Hubballi Medical Base" },
    to: { lat: 15.8497, lng: 74.4977, name: "Belagavi General Hospital" },
  },
  {
    id: "arc-3",
    type: "fire",
    from: { lat: 12.9141, lng: 74.8560, name: "Mangaluru Fire Station" },
    to: { lat: 13.9299, lng: 75.5681, name: "Shivamogga Post" },
  },
  {
    id: "arc-4",
    type: "rescue",
    from: { lat: 17.3297, lng: 76.8343, name: "Kalaburagi NDRF" },
    to: { lat: 15.1394, lng: 76.9214, name: "Ballari Sector" },
  },
];

const arcColors: Record<string, number> = {
  police: 0x00aaff,   // Electric Blue
  ambulance: 0x00ff88, // Neon Emerald
  fire: 0xff4400,      // Fiery Orange Red
  rescue: 0xffaa00,    // Amber Gold
};

export function createArcLayerGroup(): THREE.Group {
  const group = new THREE.Group();

  SAMPLE_ROUTES.forEach((route) => {
    const startVec = latLngToVector3(route.from.lat, route.from.lng, GLOBE_RADIUS, 0.5);
    const endVec = latLngToVector3(route.to.lat, route.to.lng, GLOBE_RADIUS, 0.5);

    // Calculate mid-point pulled outward from sphere center to form 3D quadratic arc
    const midVec = startVec.clone().add(endVec).multiplyScalar(0.5);
    const distance = startVec.distanceTo(endVec);
    midVec.normalize().multiplyScalar(GLOBE_RADIUS + distance * 0.35);

    const curve = new THREE.QuadraticBezierCurve3(startVec, midVec, endVec);
    const points = curve.getPoints(50);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    const color = arcColors[route.type] || 0x00ffff;
    const material = new THREE.LineDashedMaterial({
      color,
      dashSize: 3,
      gapSize: 2,
      linewidth: 2.5,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    const line = new THREE.Line(geometry, material);
    line.computeLineDistances();
    group.add(line);
  });

  group.userData.update = (time: number) => {
    const { layers } = globeStore.getState();
    group.visible = layers.arcs;

    if (!layers.arcs) return;

    // Animate line dash offset continuously for energy flow effect
    group.children.forEach((child) => {
      if (child instanceof THREE.Line) {
        const mat = child.material as THREE.LineDashedMaterial;
        mat.dashSize = 2 + Math.sin(time * 4) * 0.8;
      }
    });
  };

  return group;
}
