import * as THREE from "three";
import { latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";
import { globeStore } from "../../store/globeStore";

export function createWeatherLayerGroup(): THREE.Group {
  const group = new THREE.Group();

  // 1. Rain Particles Sub-group
  const rainCount = 600;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    // Distribute rain droplets around Karnataka region
    const lat = 11.5 + Math.random() * 7;
    const lng = 74.0 + Math.random() * 4.5;
    const alt = Math.random() * 15;
    const vec = latLngToVector3(lat, lng, GLOBE_RADIUS, alt);
    rainPos[i * 3] = vec.x;
    rainPos[i * 3 + 1] = vec.y;
    rainPos[i * 3 + 2] = vec.z;
  }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 1.5,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
  });
  const rainGroup = new THREE.Points(rainGeo, rainMat);
  group.add(rainGroup);

  // 2. Wind Vector Arrows Sub-group
  const windGroup = new THREE.Group();
  const windLocations = [
    { lat: 13.0, lng: 75.0 },
    { lat: 14.5, lng: 76.2 },
    { lat: 16.0, lng: 75.5 },
    { lat: 12.5, lng: 77.2 },
  ];
  windLocations.forEach((loc) => {
    const start = latLngToVector3(loc.lat, loc.lng, GLOBE_RADIUS, 2);
    const end = latLngToVector3(loc.lat + 0.5, loc.lng + 0.8, GLOBE_RADIUS, 2);
    const dir = end.clone().sub(start).normalize();
    const arrow = new THREE.ArrowHelper(dir, start, 12, 0x00ffff, 3, 2);
    windGroup.add(arrow);
  });
  group.add(windGroup);

  group.userData.update = () => {
    const { layers } = globeStore.getState();

    // Rain toggle
    rainGroup.visible = layers.weatherRain;
    if (layers.weatherRain) {
      const positions = rainGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        positions[i * 3 + 1] -= 0.3; // fall downward
        if (positions[i * 3 + 1] < -GLOBE_RADIUS) {
          positions[i * 3 + 1] = GLOBE_RADIUS + Math.random() * 20;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Wind toggle
    windGroup.visible = layers.weatherWind;
  };

  return group;
}
