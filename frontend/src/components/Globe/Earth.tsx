import * as THREE from "three";
import { GLOBE_RADIUS } from "../../hooks/useGlobe";

const globeTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-blue-marble.jpg";
const topologyTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-topology.png";
const nightLightsTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-night-lights.png";
const specularTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-water.png";

export function createEarthMesh(): { mesh: THREE.Mesh; lightsGroup: THREE.Group } {
  const geometry = new THREE.SphereGeometry(GLOBE_RADIUS, 128, 128);
  const textureLoader = new THREE.TextureLoader();

  // MeshPhongMaterial with balanced specular ocean shine and rich color contrast
  const earthMaterial = new THREE.MeshPhongMaterial({
    shininess: 30,
    specular: new THREE.Color(0x3388ff), // Subdued ocean specular reflection
    bumpScale: 0.04,                     // Natural terrain depth
  });

  // 1. High-Resolution Blue Marble Surface Texture
  textureLoader.load(globeTextureUrl, (texture) => {
    texture.anisotropy = 16;
    earthMaterial.map = texture;
    earthMaterial.needsUpdate = true;
  });

  // 2. Elevation / Topography Bump Map
  textureLoader.load(topologyTextureUrl, (texture) => {
    texture.anisotropy = 16;
    earthMaterial.bumpMap = texture;
    earthMaterial.needsUpdate = true;
  });

  // 3. City Night Lights Emissive Map
  textureLoader.load(nightLightsTextureUrl, (texture) => {
    texture.anisotropy = 16;
    earthMaterial.emissiveMap = texture;
    earthMaterial.emissive = new THREE.Color(0xffaa22);
    earthMaterial.emissiveIntensity = 0.25;
    earthMaterial.needsUpdate = true;
  });

  // 4. Ocean Specular Water Mask
  textureLoader.load(specularTextureUrl, (texture) => {
    texture.anisotropy = 16;
    earthMaterial.specularMap = texture;
    earthMaterial.needsUpdate = true;
  });

  const earthMesh = new THREE.Mesh(geometry, earthMaterial);
  earthMesh.name = "EarthMesh";

  // Balanced Lighting Rig for Rich Contrast & Natural Colors (No Overexposure)
  const lightsGroup = new THREE.Group();

  // 1. Front Key Sunlight
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.1);
  sunLight.position.set(100, 80, 200);
  sunLight.castShadow = true;
  lightsGroup.add(sunLight);

  // 2. Soft Ambient Fill Light
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  lightsGroup.add(ambientLight);

  // 3. Subtle Blue Space Fill Light
  const fillLight = new THREE.DirectionalLight(0x0066ff, 0.25);
  fillLight.position.set(-150, -50, -150);
  lightsGroup.add(fillLight);

  return { mesh: earthMesh, lightsGroup };
}
