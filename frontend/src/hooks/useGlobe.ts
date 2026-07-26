import { useMemo } from "react";
import * as THREE from "three";

export const GLOBE_RADIUS = 100;
export const KARNATAKA_CENTER = { lat: 15.3173, lng: 75.7139 };
export const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };

export function latLngToVector3(lat: number, lng: number, radius: number = GLOBE_RADIUS, altitude: number = 0): THREE.Vector3 {
  const r = radius + altitude;
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

export function vector3ToLatLng(position: THREE.Vector3): { lat: number; lng: number } {
  const norm = position.clone().normalize();
  const lat = 90 - Math.acos(norm.y) * (180 / Math.PI);
  const theta = Math.atan2(norm.z, -norm.x);
  let lng = (theta * (180 / Math.PI)) - 180;
  while (lng < -180) lng += 360;
  while (lng > 180) lng -= 360;
  return { lat, lng };
}

export function useGlobe() {
  const karnatakaPos = useMemo(
    () => latLngToVector3(KARNATAKA_CENTER.lat, KARNATAKA_CENTER.lng, GLOBE_RADIUS),
    []
  );

  return {
    radius: GLOBE_RADIUS,
    karnatakaCenter: KARNATAKA_CENTER,
    karnatakaPos,
    latLngToVector3,
    vector3ToLatLng,
  };
}
