import * as THREE from "three";
import { getKarnatakaGeoJSON, KarnatakaGeoJSONFeature } from "../../utils/karnatakaGeoData";
import { latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";

export function createKarnatakaHighlightGroup(): THREE.Group {
  const group = new THREE.Group();
  const geoJson = getKarnatakaGeoJSON();

  const positions: number[] = [];

  geoJson.features.forEach((feature: KarnatakaGeoJSONFeature) => {
    if (feature.geometry.type === "Polygon") {
      feature.geometry.coordinates.forEach((ring: number[][]) => {
        ring.forEach((coord: number[]) => {
          const [lng, lat] = coord;
          const vec = latLngToVector3(lat, lng, GLOBE_RADIUS, 0.4);
          positions.push(vec.x, vec.y, vec.z);
        });
      });
    } else if (feature.geometry.type === "MultiPolygon") {
      feature.geometry.coordinates.forEach((poly: number[][][]) => {
        poly.forEach((ring: number[][]) => {
          ring.forEach((coord: number[]) => {
            const [lng, lat] = coord;
            const vec = latLngToVector3(lat, lng, GLOBE_RADIUS, 0.4);
            positions.push(vec.x, vec.y, vec.z);
          });
        });
      });
    }
  });

  // Glowing neon line border for Karnataka
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

  const material = new THREE.LineDashedMaterial({
    color: 0x00ffff, // Glowing Neon Cyan
    dashSize: 2,
    gapSize: 1,
    linewidth: 3,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const line = new THREE.Line(geometry, material);
  line.computeLineDistances();
  group.add(line);

  // Soft pulse ring animation
  group.userData.update = (time: number) => {
    const pulse = 0.7 + Math.sin(time * 3) * 0.3;
    material.opacity = pulse;
  };

  return group;
}
