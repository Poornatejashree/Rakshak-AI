import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { getKarnatakaGeoJSON, KarnatakaGeoJSONFeature } from "../../utils/karnatakaGeoData";
import { latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";
import { globeStore } from "../../store/globeStore";

export function createDistrictLayerGroup(): THREE.Group {
  const group = new THREE.Group();
  const geoJson = getKarnatakaGeoJSON();

  const districtLinesMap = new Map<string, THREE.Line>();
  const districtLabelsMap = new Map<string, CSS2DObject>();

  geoJson.features.forEach((feature: KarnatakaGeoJSONFeature) => {
    const districtName = feature.properties.name;
    const positions: number[] = [];

    let sumLat = 0;
    let sumLng = 0;
    let pointCount = 0;

    if (feature.geometry.type === "Polygon") {
      const coords = feature.geometry.coordinates[0];
      coords.forEach((coord: number[]) => {
        const [lng, lat] = coord;
        const vec = latLngToVector3(lat, lng, GLOBE_RADIUS, 0.3);
        positions.push(vec.x, vec.y, vec.z);

        sumLng += lng;
        sumLat += lat;
        pointCount++;
      });
    }

    // Thin semi-transparent border line geometry
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    const lineMat = new THREE.LineBasicMaterial({
      color: 0x0077cc,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });

    const line = new THREE.Line(lineGeo, lineMat);
    line.userData = { districtName, isDistrictLine: true };
    group.add(line);
    districtLinesMap.set(districtName, line);

    // CSS2D District Name Label
    if (pointCount > 0) {
      const centerLat = sumLat / pointCount;
      const centerLng = sumLng / pointCount;

      const labelDiv = document.createElement("div");
      labelDiv.className = "district-label-node";
      labelDiv.style.cssText = `
        color: rgba(148, 163, 184, 0.85);
        font-family: 'JetBrains Mono', monospace;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        text-shadow: 0 0 6px rgba(0, 255, 255, 0.4), 0 0 12px rgba(0, 0, 0, 0.9);
        pointer-events: none;
        white-space: nowrap;
        opacity: 0;
        transition: opacity 0.3s ease, color 0.3s ease, transform 0.3s ease;
      `;
      labelDiv.textContent = districtName;

      const labelObj = new CSS2DObject(labelDiv);
      const labelPos = latLngToVector3(centerLat, centerLng, GLOBE_RADIUS, 1.5);
      labelObj.position.copy(labelPos);
      group.add(labelObj);
      districtLabelsMap.set(districtName, labelObj);
    }
  });

  // Dynamic LOD & Hover/Selection animation loop
  group.userData.update = () => {
    const { selectedDistrict, hoveredDistrict, layers, zoomLevel } = globeStore.getState();

    group.visible = layers.districtBorders;
    if (!layers.districtBorders) return;

    districtLinesMap.forEach((line, name) => {
      const lineMat = line.material as THREE.LineBasicMaterial;
      const isSelected = selectedDistrict?.toLowerCase() === name.toLowerCase();
      const isHovered = hoveredDistrict?.toLowerCase() === name.toLowerCase();

      if (isSelected) {
        lineMat.color.setHex(0x00ffff); // Bright cyan outline for selected district
        lineMat.opacity = 1.0;
      } else if (isHovered) {
        lineMat.color.setHex(0x38bdf8); // Slight hover glow
        lineMat.opacity = 0.85;
      } else {
        lineMat.color.setHex(0x0066aa);
        lineMat.opacity = 0.35; // Thin semi-transparent default
      }
    });

    // LOD Label Management for District Names:
    // Zoom Level 1 (Space): Hide district names completely
    // Zoom Level 2 & 3: Show district names
    // Zoom Level 4 (City View): Fade out non-selected district names
    districtLabelsMap.forEach((labelObj, name) => {
      const isSelected = selectedDistrict?.toLowerCase() === name.toLowerCase();
      const isHovered = hoveredDistrict?.toLowerCase() === name.toLowerCase();
      const elem = labelObj.element as HTMLElement;

      if (zoomLevel === 1) {
        elem.style.opacity = "0";
      } else if (zoomLevel === 2) {
        elem.style.opacity = isSelected || isHovered ? "1.0" : "0.75";
        elem.style.color = isSelected ? "#00ffff" : isHovered ? "#38bdf8" : "#94a3b8";
      } else if (zoomLevel === 3) {
        if (selectedDistrict) {
          elem.style.opacity = isSelected ? "1.0" : "0.25";
          elem.style.color = isSelected ? "#00ffff" : "#64748b";
        } else {
          elem.style.opacity = isHovered ? "1.0" : "0.7";
          elem.style.color = isHovered ? "#38bdf8" : "#94a3b8";
        }
      } else {
        // Zoom Level 4 (Close-up City)
        elem.style.opacity = isSelected ? "0.9" : "0";
      }
    });
  };

  return group;
}
