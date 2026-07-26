import { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";

import { Incident, useGlobeStore, globeStore, setGlobeSelection } from "../../store/globeStore";
import { KARNATAKA_CENTER, vector3ToLatLng, latLngToVector3, GLOBE_RADIUS } from "../../hooks/useGlobe";
import { useCamera } from "../../hooks/useCamera";
import { useMarkers } from "../../hooks/useMarkers";
import { getKarnatakaGeoJSON } from "../../utils/karnatakaGeoData";

import { createStarsGroup } from "./Stars";
import { createEarthMesh } from "./Earth";
import { createAtmosphereMesh } from "./Atmosphere";
import { createCloudsMesh } from "./Clouds";
import { createKarnatakaHighlightGroup } from "./KarnatakaLayer";
import { createDistrictLayerGroup } from "./DistrictLayer";
import { createCityLayerGroup } from "./CityLayer";
import { createMarkerLayerGroup } from "./MarkerLayer";
import { createHeatmapGroup } from "./HeatmapLayer";
import { createArcLayerGroup } from "./ArcLayer";
import { createWeatherLayerGroup } from "./WeatherLayer";
import { Tooltip } from "./Tooltip";
import { GlobeOverlayUI } from "./GlobeOverlayUI";

interface GlobeSceneProps {
  incidents: Incident[];
  className?: string;
}

export function GlobeScene({ incidents, className }: GlobeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const beaconRingRef = useRef<THREE.Mesh | null>(null);
  const lastHoveredRef = useRef<string | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const isAutoRotating = useGlobeStore((state) => state.isAutoRotating);
  const searchBeacon = useGlobeStore((state) => state.searchBeacon);

  const { filteredIncidents, stats } = useMarkers(incidents);
  const {
    cameraRef,
    controlsRef,
    flyTo,
    playIntroSequence,
    onInteractionStart,
    onInteractionEnd,
    updateCameraFrame,
  } = useCamera();

  // Handle document fullscreen change events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Initialize WebGL Scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    // 1. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x020617, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;

    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.top = "0";
    renderer.domElement.style.left = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.zIndex = "1";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.pointerEvents = "auto";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 2. CSS2D Renderer for labels
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(width, height);
    labelRenderer.domElement.style.position = "absolute";
    labelRenderer.domElement.style.top = "0";
    labelRenderer.domElement.style.left = "0";
    labelRenderer.domElement.style.width = "100%";
    labelRenderer.domElement.style.height = "100%";
    labelRenderer.domElement.style.pointerEvents = "none";
    labelRenderer.domElement.style.zIndex = "10";
    container.appendChild(labelRenderer.domElement);
    labelRendererRef.current = labelRenderer;

    // 3. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 3000);
    cameraRef.current = camera;

    // 4. OrbitControls bound to renderer.domElement with immediate capture
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableRotate = true;
    controls.rotateSpeed = 1.2;
    controls.enableZoom = true;
    controls.zoomSpeed = 1.2;
    controls.enablePan = true;
    controls.panSpeed = 0.8;
    controls.minDistance = 110;
    controls.maxDistance = 1000;
    controls.minPolarAngle = 0.001;
    controls.maxPolarAngle = Math.PI - 0.001; // Completely unrestricted 360-degree rotation
    controlsRef.current = controls;

    controls.addEventListener("start", onInteractionStart);
    controls.addEventListener("end", onInteractionEnd);

    // Capture touch/pointer/mouse down IMMEDIATELY on capture phase
    const handleDownCapture = () => {
      onInteractionStart();
    };

    container.addEventListener("pointerdown", handleDownCapture, { capture: true });
    container.addEventListener("mousedown", handleDownCapture, { capture: true });
    container.addEventListener("wheel", handleDownCapture, { capture: true, passive: true });
    container.addEventListener("pointerup", onInteractionEnd);
    container.addEventListener("mouseup", onInteractionEnd);

    // 5. Add 3D Components
    const starsGroup = createStarsGroup();
    scene.add(starsGroup);

    const { mesh: earthMesh, lightsGroup } = createEarthMesh();
    scene.add(earthMesh);
    scene.add(lightsGroup);

    const atmosphereMesh = createAtmosphereMesh();
    scene.add(atmosphereMesh);

    const cloudsMesh = createCloudsMesh();
    scene.add(cloudsMesh);

    const karnatakaHighlight = createKarnatakaHighlightGroup();
    scene.add(karnatakaHighlight);

    const districtLayer = createDistrictLayerGroup();
    scene.add(districtLayer);

    const cityLayer = createCityLayerGroup();
    scene.add(cityLayer);

    const markerLayer = createMarkerLayerGroup(filteredIncidents);
    scene.add(markerLayer);

    const heatmapLayer = createHeatmapGroup(filteredIncidents);
    scene.add(heatmapLayer);

    const arcLayer = createArcLayerGroup();
    scene.add(arcLayer);

    const weatherLayer = createWeatherLayerGroup();
    scene.add(weatherLayer);

    // 6. Search Beacon 3D Glowing Ring Mesh
    const beaconGeo = new THREE.RingGeometry(1.5, 3.5, 32);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    beaconMesh.visible = false;
    scene.add(beaconMesh);
    beaconRingRef.current = beaconMesh;

    // 7. Throttled Raycasting for district hover (skips during drag)
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerMove = (e: PointerEvent) => {
      if (globeStore.getState().userInteracting) return;

      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(earthMesh);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        const { lat, lng } = vector3ToLatLng(point);

        if (lat >= 11.5 && lat <= 18.5 && lng >= 74.0 && lng <= 78.5) {
          const geoJson = getKarnatakaGeoJSON();
          let matchedDistrict: string | null = null;

          geoJson.features.forEach((f) => {
            if (f.geometry.type === "Polygon") {
              const coords = f.geometry.coordinates[0];
              const minLng = Math.min(...coords.map((c) => c[0]));
              const maxLng = Math.max(...coords.map((c) => c[0]));
              const minLat = Math.min(...coords.map((c) => c[1]));
              const maxLat = Math.max(...coords.map((c) => c[1]));
              if (lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat) {
                matchedDistrict = f.properties.name;
              }
            }
          });

          if (matchedDistrict !== lastHoveredRef.current) {
            lastHoveredRef.current = matchedDistrict;
            if (matchedDistrict) {
              globeStore.setState(() => ({
                hoveredDistrict: matchedDistrict,
                hoverPosition: { x: e.clientX, y: e.clientY },
              }));
            } else {
              globeStore.setState(() => ({ hoveredDistrict: null, hoverPosition: null }));
            }
          }
        } else if (lastHoveredRef.current !== null) {
          lastHoveredRef.current = null;
          globeStore.setState(() => ({ hoveredDistrict: null, hoverPosition: null }));
        }
      } else if (lastHoveredRef.current !== null) {
        lastHoveredRef.current = null;
        globeStore.setState(() => ({ hoveredDistrict: null, hoverPosition: null }));
      }
    };

    const handlePointerClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(earthMesh);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        const { lat, lng } = vector3ToLatLng(point);

        if (lat >= 11.5 && lat <= 18.5 && lng >= 74.0 && lng <= 78.5) {
          const geoJson = getKarnatakaGeoJSON();
          geoJson.features.forEach((f) => {
            if (f.geometry.type === "Polygon") {
              const coords = f.geometry.coordinates[0];
              const minLng = Math.min(...coords.map((c) => c[0]));
              const maxLng = Math.max(...coords.map((c) => c[0]));
              const minLat = Math.min(...coords.map((c) => c[1]));
              const maxLat = Math.max(...coords.map((c) => c[1]));
              if (lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat) {
                setGlobeSelection(f.properties.name, null);
              }
            }
          });
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("click", handlePointerClick);

    // Initial cinematic intro animation sequence
    playIntroSequence();

    // 8. Animation Loop (60 FPS)
    const clock = new THREE.Clock();
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Component updates
      if (starsGroup.userData.update) starsGroup.userData.update(elapsedTime);
      if (atmosphereMesh.userData.update) atmosphereMesh.userData.update(camera);
      if (cloudsMesh.userData.update) cloudsMesh.userData.update(elapsedTime);
      if (karnatakaHighlight.userData.update) karnatakaHighlight.userData.update(elapsedTime);
      if (districtLayer.userData.update) districtLayer.userData.update();
      if (cityLayer.userData.update) cityLayer.userData.update(camera);
      if (markerLayer.userData.update) markerLayer.userData.update(elapsedTime, camera);
      if (heatmapLayer.userData.update) heatmapLayer.userData.update();
      if (arcLayer.userData.update) arcLayer.userData.update(elapsedTime);
      if (weatherLayer.userData.update) weatherLayer.userData.update(elapsedTime);

      // Animate search beacon ring if active
      if (beaconRingRef.current && beaconRingRef.current.visible) {
        const pulseScale = 1 + Math.sin(elapsedTime * 6) * 0.3;
        beaconRingRef.current.scale.set(pulseScale, pulseScale, 1);
        (beaconRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.7 + Math.sin(elapsedTime * 6) * 0.3;
      }

      // Camera position lerp & orbital controls frame update
      updateCameraFrame();

      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate();

    // 9. Resize Observer
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current || !labelRendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      if (!w || !h) return;

      rendererRef.current.setSize(w, h);
      labelRenderer.setSize(w, h);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      container.removeEventListener("pointerdown", handleDownCapture, { capture: true });
      container.removeEventListener("mousedown", handleDownCapture, { capture: true });
      container.removeEventListener("wheel", handleDownCapture, { capture: true });
      container.removeEventListener("pointerup", onInteractionEnd);
      container.removeEventListener("mouseup", onInteractionEnd);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("click", handlePointerClick);
      controls.removeEventListener("start", onInteractionStart);
      controls.removeEventListener("end", onInteractionEnd);
      controls.dispose();

      // Safely remove only WebGL and CSS2D canvases (DO NOT destroy React UI children with container.innerHTML = "")
      if (renderer.domElement) renderer.domElement.remove();
      if (labelRenderer.domElement) labelRenderer.domElement.remove();
      renderer.dispose();
    };
  }, []);

  // Update 3D Search Beacon ring position when searchBeacon changes in store
  useEffect(() => {
    if (!beaconRingRef.current) return;

    if (searchBeacon) {
      const pos = latLngToVector3(searchBeacon.lat, searchBeacon.lng, GLOBE_RADIUS, 1.2);
      beaconRingRef.current.position.copy(pos);
      beaconRingRef.current.lookAt(pos.clone().multiplyScalar(2));
      beaconRingRef.current.visible = true;
    } else {
      beaconRingRef.current.visible = false;
    }
  }, [searchBeacon]);

  const handleResetView = useCallback(() => {
    globeStore.setState(() => ({ searchBeacon: null, searchQuery: "" }));
    flyTo(KARNATAKA_CENTER.lat, KARNATAKA_CENTER.lng, 2.3);
  }, [flyTo]);

  const handleToggleRotation = useCallback(() => {
    globeStore.setState((state) => ({ isAutoRotating: !state.isAutoRotating }));
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch (e) {
      // Fallback toggle for browsers restricting requestFullscreen
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={`bg-slate-950 overflow-hidden cursor-grab active:cursor-grabbing ${
        isFullscreen ? "fixed inset-0 z-50 w-screen h-screen" : "relative w-full h-full min-h-[600px]"
      } ${className || ""}`}
    >
      <Tooltip />
      <GlobeOverlayUI
        incidents={filteredIncidents}
        stats={stats}
        onResetView={handleResetView}
        onToggleRotation={handleToggleRotation}
        isRotating={isAutoRotating}
        onToggleFullscreen={handleToggleFullscreen}
        isFullscreen={isFullscreen}
      />
    </div>
  );
}
