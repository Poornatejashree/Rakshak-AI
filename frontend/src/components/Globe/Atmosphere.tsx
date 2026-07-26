import * as THREE from "three";
import { GLOBE_RADIUS } from "../../hooks/useGlobe";

export function createAtmosphereMesh(): THREE.Mesh {
  const atmosphereGeometry = new THREE.SphereGeometry(GLOBE_RADIUS * 1.025, 64, 64);
  const atmosphereMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor1: { value: new THREE.Color(0x0088ff) }, // Sky Blue
      uColor2: { value: new THREE.Color(0x70c5ff) }, // Cyan Glow Halo
      uViewVector: { value: new THREE.Vector3() },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      uniform vec3 uViewVector;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      void main() {
        vec3 viewDir = normalize(uViewVector - vWorldPosition);
        float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.8);
        vec3 color = mix(uColor1, uColor2, fresnel);
        gl_FragColor = vec4(color, fresnel * 0.55);
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);

  atmosphereMesh.userData.update = (camera: THREE.Camera) => {
    (atmosphereMaterial.uniforms.uViewVector.value as THREE.Vector3).setFromMatrixPosition(camera.matrixWorld);
  };

  return atmosphereMesh;
}
