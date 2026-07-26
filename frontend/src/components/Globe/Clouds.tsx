import * as THREE from "three";
import { GLOBE_RADIUS } from "../../hooks/useGlobe";

const cloudTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-clouds.png";

export function createCloudsMesh(): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(GLOBE_RADIUS * 1.01, 128, 128);
  const textureLoader = new THREE.TextureLoader();

  const material = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.4,
    blending: THREE.NormalBlending,
    depthWrite: false,
    shininess: 15,
  });

  textureLoader.load(cloudTextureUrl, (texture) => {
    texture.anisotropy = 16;
    material.map = texture;
    material.alphaMap = texture;
    material.needsUpdate = true;
  });

  const cloudsMesh = new THREE.Mesh(geometry, material);

  cloudsMesh.userData.update = (time: number) => {
    cloudsMesh.rotation.y = time * 0.005; // Slow natural cloud motion
  };

  return cloudsMesh;
}
