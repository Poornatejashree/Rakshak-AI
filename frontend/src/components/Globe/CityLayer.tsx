import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";
import { globeStore } from "../../store/globeStore";

export const KARNATAKA_CITIES = [
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946, capital: true, major: true, population: "9.6M" },
  { name: "Mysuru", lat: 12.2958, lng: 76.6394, capital: false, major: true, population: "3.0M" },
  { name: "Hubballi", lat: 15.3647, lng: 75.1240, capital: false, major: true, population: "1.3M" },
  { name: "Belagavi", lat: 15.8497, lng: 74.4977, capital: false, major: true, population: "4.7M" },
  { name: "Mangaluru", lat: 12.9141, lng: 74.8560, capital: false, major: true, population: "2.0M" },
  { name: "Shivamogga", lat: 13.9299, lng: 75.5681, capital: false, major: true, population: "1.7M" },
  { name: "Kalaburagi", lat: 17.3297, lng: 76.8343, capital: false, major: true, population: "2.5M" },
  { name: "Tumakuru", lat: 13.3409, lng: 77.1010, capital: false, major: true, population: "2.6M" },
  { name: "Ballari", lat: 15.1394, lng: 76.9214, capital: false, major: false, population: "2.4M" },
  { name: "Udupi", lat: 13.3409, lng: 74.7421, capital: false, major: false, population: "1.2M" },
  { name: "Vijayapura", lat: 16.8302, lng: 75.7100, capital: false, major: false, population: "1.5M" },
];

export function createCityLayerGroup(): THREE.Group {
  const group = new THREE.Group();
  const cityLabelsList: { object: CSS2DObject; div: HTMLDivElement; city: typeof KARNATAKA_CITIES[0] }[] = [];

  KARNATAKA_CITIES.forEach((city) => {
    // Small glowing dot node
    const dotGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const dotMat = new THREE.MeshBasicMaterial({
      color: city.capital ? 0x00ffff : 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    });
    const dotMesh = new THREE.Mesh(dotGeo, dotMat);
    const pos = latLngToVector3(city.lat, city.lng, GLOBE_RADIUS, 0.5);
    dotMesh.position.copy(pos);
    group.add(dotMesh);

    // CSS2D City Label
    const div = document.createElement("div");
    div.className = "city-label-node";
    div.style.cssText = `
      color: ${city.capital ? "#00ffff" : "#e0f2fe"};
      font-family: 'JetBrains Mono', monospace;
      font-size: ${city.capital ? "11px" : "10px"};
      font-weight: ${city.capital ? "700" : "600"};
      background: rgba(8, 15, 30, 0.85);
      border: 1px solid ${city.capital ? "rgba(0, 255, 255, 0.5)" : "rgba(56, 189, 248, 0.3)"};
      padding: 2px 7px;
      border-radius: 6px;
      backdrop-filter: blur(8px);
      box-shadow: 0 0 12px ${city.capital ? "rgba(0, 255, 255, 0.3)" : "rgba(0,0,0,0.6)"};
      pointer-events: none;
      white-space: nowrap;
      opacity: 0;
      transition: opacity 0.3s ease, transform 0.3s ease;
    `;
    div.innerHTML = `${city.capital ? "★ " : ""}${city.name}`;

    const cssObject = new CSS2DObject(div);
    cssObject.position.copy(latLngToVector3(city.lat, city.lng, GLOBE_RADIUS, 1.2));
    group.add(cssObject);

    cityLabelsList.push({ object: cssObject, div, city });
  });

  group.userData.update = (camera: THREE.Camera) => {
    const { layers, zoomLevel, selectedDistrict } = globeStore.getState();

    group.visible = layers.cityLabels;
    if (!layers.cityLabels) return;

    const cameraDir = camera.position.clone().normalize();

    cityLabelsList.forEach(({ object, div, city }) => {
      // Frustum & front hemisphere occlusion check
      const dotProd = object.position.clone().normalize().dot(cameraDir);
      const isVisibleOnFront = dotProd > 0.1;

      if (!isVisibleOnFront) {
        div.style.opacity = "0";
        return;
      }

      // LOD visibility check:
      // Zoom Level 1 & 2: Hide city labels
      // Zoom Level 3: Show major cities only (or cities in selected district)
      // Zoom Level 4: Show major & minor cities
      if (zoomLevel <= 2) {
        div.style.opacity = "0";
      } else if (zoomLevel === 3) {
        if (city.major || (selectedDistrict && city.name.toLowerCase().includes(selectedDistrict.toLowerCase()))) {
          div.style.opacity = "0.9";
        } else {
          div.style.opacity = "0";
        }
      } else {
        // Zoom Level 4 (City View)
        div.style.opacity = "1.0";
      }
    });
  };

  return group;
}
