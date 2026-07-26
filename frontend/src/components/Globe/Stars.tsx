import * as THREE from "three";

export function createStarsGroup(): THREE.Group {
  const group = new THREE.Group();

  const starCount = 2000;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);

  for (let i = 0; i < starCount; i++) {
    const radius = 800 + Math.random() * 700;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);

    const colorType = Math.random();
    if (colorType > 0.8) {
      colors[i * 3] = 0.4;
      colors[i * 3 + 1] = 0.9;
      colors[i * 3 + 2] = 1.0;
    } else if (colorType > 0.6) {
      colors[i * 3] = 0.8;
      colors[i * 3 + 1] = 0.9;
      colors[i * 3 + 2] = 1.0;
    } else {
      colors[i * 3] = 0.9;
      colors[i * 3 + 1] = 0.95;
      colors[i * 3 + 2] = 1.0;
    }

    sizes[i] = 1.5 + Math.random() * 2.5;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.PointsMaterial({
    size: 2.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
  });

  const starPoints = new THREE.Points(geometry, material);
  group.add(starPoints);

  const shootingStarCount = 3;
  const shootingStars: { line: THREE.Line; speed: number; reset: () => void }[] = [];

  for (let s = 0; s < shootingStarCount; s++) {
    const lineGeo = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(6);
    lineGeo.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));

    const lineMat = new THREE.LineBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });

    const line = new THREE.Line(lineGeo, lineMat);
    group.add(line);

    let startVec = new THREE.Vector3();
    let dirVec = new THREE.Vector3();

    const resetShootingStar = () => {
      lineMat.opacity = 0;
      const radius = 600 + Math.random() * 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      startVec.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi)
      );
      dirVec.set(
        (Math.random() - 0.5) * 200,
        (Math.random() - 0.5) * 200,
        (Math.random() - 0.5) * 200
      ).normalize();
    };

    resetShootingStar();
    shootingStars.push({ line, speed: 4 + Math.random() * 6, reset: resetShootingStar });
  }

  group.userData.update = (time: number) => {
    starPoints.rotation.y = time * 0.01;
    material.opacity = 0.75 + Math.sin(time * 2) * 0.15;

    shootingStars.forEach((st) => {
      const lineMat = st.line.material as THREE.LineBasicMaterial;
      if (Math.random() < 0.003 && lineMat.opacity === 0) {
        st.reset();
        lineMat.opacity = 0.9;
      }
    });
  };

  return group;
}
