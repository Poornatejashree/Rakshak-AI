"use client";

import React, { useRef, useEffect, useState, useCallback, useMemo, Suspense } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { getKarnatakaGeoJSON } from "../../utils/karnatakaGeoData";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Separator } from "../ui/Separator";
import { ScrollArea } from "../ui/ScrollArea";
import { Maximize2, Minimize2, MapPin, AlertTriangle, AlertCircle, AlertOctagon, CheckCircle, Clock, AlertTriangle as AlertTriangleIcon, Shield, Globe as GlobeIcon, Target, Zap, RotateCw as RotateCwIcon, Minus, Plus, MapPin as MapPinLucide } from "lucide-react";
import { cn } from "../../lib/utils";

type IncidentSeverity = "critical" | "high" | "medium" | "low";

interface Incident {
  id: string;
  title?: string;
  description?: string;
  type?: string;
  severity: IncidentSeverity;
  timestamp?: string;
  location?: {
    address?: string;
    coordinates?: [number, number];
  } | string;
  coordinates?: [number, number];
}

interface IncidentGlobeProps {
  incidents: Incident[];
  onIncidentSelect?: (incident: Incident | null) => void;
  selectedIncident?: Incident | null;
  className?: string;
}

const karnatakaGeoJson = getKarnatakaGeoJSON();

const severityColors: Record<IncidentSeverity, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

const severityLabels: Record<IncidentSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const severityIcons: Record<IncidentSeverity, React.ComponentType<{ className?: string }>> = {
  critical: AlertOctagon,
  high: AlertTriangle,
  medium: AlertCircle,
  low: CheckCircle,
};

const severityPulseColors: Record<IncidentSeverity, string> = {
  critical: "rgba(239, 68, 68, 0.6)",
  high: "rgba(249, 115, 22, 0.6)",
  medium: "rgba(234, 179, 8, 0.6)",
  low: "rgba(34, 197, 94, 0.6)",
};

const globeTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-blue-marble.jpg";
const topologyTextureUrl = "https://cdn.jsdelivr.net/npm/three-globe@2.38.0/example/img/earth-topology.png";
const karnatakaCenter = { lat: 15.3173, lng: 75.7139 };
const indiaCenter = { lat: 20.5937, lng: 78.9629 };
const globeRadius = 100;
const initialPointOfView = { lat: 15.3173, lng: 75.7139, altitude: 1.8 };

const getIncidentCoordinates = (incident: Incident) => {
  if (incident.coordinates) {
    return incident.coordinates;
  }
  if (typeof incident.location === "object" && incident.location && "coordinates" in incident.location && incident.location.coordinates) {
    return incident.location.coordinates;
  }
  return undefined;
};

const getIncidentLocationLabel = (incident: Incident) => {
  if (typeof incident.location === "string") {
    return incident.location;
  }
  if (typeof incident.location === "object" && incident.location && "address" in incident.location && incident.location.address) {
    return incident.location.address;
  }
  return undefined;
};

const getSpherePosition = (lat: number, lng: number, radius: number) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
};

type GlobeControlsApi = {
  zoomIn: () => void;
  zoomOut: () => void;
  toggleRotation: () => void;
  resetView: () => void;
};

const karnatakaBounds = {
  north: 18.5,
  south: 11.5,
  east: 78.5,
  west: 74.0,
};

const indiaBounds = {
  north: 37.0,
  south: 6.0,
  east: 97.5,
  west: 68.0,
};

function GlobeCanvasComponent({ 
  incidents, 
  onIncidentSelect, 
  selectedIncident,
  region,
  onControlsReady,
  className
}: { 
  incidents: Incident[];
  onIncidentSelect: (incident: Incident | null) => void;
  selectedIncident: Incident | null;
  region: "global" | "india" | "karnataka";
  onControlsReady?: (api: GlobeControlsApi) => void;
  className?: string;
}) {
  const globeRef = useRef<HTMLDivElement>(null);
  const globeInstance = useRef<any>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const pulsePhaseRef = useRef(0);
  const lastInteractionRef = useRef(Date.now());
  const isInteractingRef = useRef(false);
  const autoRotateRef = useRef(true);
  const targetPositionRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);
  const selectedLabelRef = useRef<CSS2DObject | null>(null);

  const stopAutoRotate = useCallback(() => {
    autoRotateRef.current = false;
    if (controlsRef.current) controlsRef.current.autoRotate = false;
    lastInteractionRef.current = Date.now();
  }, []);
  const currentRegionRef = useRef(region);
  const markersRef = useRef<Map<string, HTMLDivElement>>(new Map<string, HTMLDivElement>());
  const labelObjectsRef = useRef<Map<string, CSS2DObject>>(new Map<string, CSS2DObject>());

  const karnatakaHighlightRef = useRef<THREE.Line | null>(null);
  const indiaHighlightRef = useRef<THREE.Line | null>(null);
  const atmosphereRef = useRef<THREE.Mesh | null>(null);
  const glowRingRef = useRef<THREE.Mesh | null>(null);

  const initGlobe = useCallback(() => {
    if (!globeRef.current || globeInstance.current) return;

    const container = globeRef.current;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    // Altitude follows globe.gl's convention: distance from the center is
    // radius * (1 + altitude). Keep the controls target at the globe center
    // so the sphere stays centered instead of being cropped around its surface.
    camera.position.copy(getSpherePosition(
      initialPointOfView.lat,
      initialPointOfView.lng,
      globeRadius * (1 + initialPointOfView.altitude)
    ));
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.target.set(0, 0, 0);
    controls.minDistance = 180;
    controls.maxDistance = 500;
    controls.maxPolarAngle = Math.PI / 2 - 0.01;
    controls.minPolarAngle = 0.01;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;
    controls.enableDamping = true;
    controlsRef.current = controls;

    controls.addEventListener("start", () => {
      isInteractingRef.current = true;
      lastInteractionRef.current = Date.now();
      stopAutoRotate();
    });

    controls.addEventListener("end", () => {
      isInteractingRef.current = false;
      lastInteractionRef.current = Date.now();
    });

    container.addEventListener("pointerdown", stopAutoRotate);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(width, height);
    labelRenderer.domElement.style.position = "absolute";
    labelRenderer.domElement.style.top = "0";
    labelRenderer.domElement.style.pointerEvents = "none";
    container.appendChild(labelRenderer.domElement);
    labelRendererRef.current = labelRenderer;

    const textureLoader = new THREE.TextureLoader();
    const earthTexture = textureLoader.load(globeTextureUrl, (texture) => {
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    });
    const topologyTexture = textureLoader.load(topologyTextureUrl, (texture) => {
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    });

    const globeGeometry = new THREE.SphereGeometry(100, 128, 128);
    const globeMaterial = new THREE.MeshStandardMaterial({
      map: earthTexture,
      bumpMap: topologyTexture,
      bumpScale: 0.03,
      roughness: 0.74,
      metalness: 0.05,
      emissive: new THREE.Color(0x07111f),
      emissiveIntensity: 0.25,
    });
    const globeMesh = new THREE.Mesh(globeGeometry, globeMaterial);
    scene.add(globeMesh);
    globeInstance.current = globeMesh;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
    sunLight.position.set(100, 100, 100);
    sunLight.castShadow = true;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x4488ff, 0.3);
    fillLight.position.set(-100, -50, -100);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xff8844, 0.2);
    rimLight.position.set(0, -100, 0);
    scene.add(rimLight);

    const atmosphereGeometry = new THREE.SphereGeometry(102, 64, 64);
    const atmosphereMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uColor1: { value: new THREE.Color(0x0044ff) },
        uColor2: { value: new THREE.Color(0x0088ff) },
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
          float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 3.0);
          vec3 color = mix(uColor1, uColor2, fresnel);
          gl_FragColor = vec4(color, fresnel * 0.4);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphereMesh);
    atmosphereRef.current = atmosphereMesh;

    const ringGeometry = new THREE.RingGeometry(100.5, 103, 128);
    const ringMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x00ffff) },
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          float dist = length(vUv - vec2(0.5));
          float pulse = sin(uTime * 2.0 + dist * 20.0) * 0.5 + 0.5;
          float alpha = smoothstep(0.5, 0.45, dist) * (0.3 + pulse * 0.4) * uIntensity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowRing = new THREE.Mesh(ringGeometry, ringMaterial);
    glowRing.rotation.x = -Math.PI / 2;
    scene.add(glowRing);
    glowRingRef.current = glowRing;

    const createHighlightRing = (geoJson: any, color: number, width: number, dashArray: number[] = []) => {
      const lineMaterial = new THREE.LineDashedMaterial({
        color,
        linewidth: width,
        dashSize: dashArray[0] || 0,
        gapSize: dashArray[1] || 0,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      
      const geometry = new THREE.BufferGeometry();
      const positions: number[] = [];
      
      geoJson.features.forEach((feature: any) => {
        if (feature.geometry.type === "Polygon") {
          feature.geometry.coordinates.forEach((ring: number[][]) => {
            ring.forEach((coord: number[]) => {
              const [lng, lat] = coord;
              positions.push(...getSpherePosition(lat, lng, globeRadius + 0.5).toArray());
            });
          });
        } else if (feature.geometry.type === "MultiPolygon") {
          feature.geometry.coordinates.forEach((polygon: number[][][]) => {
            polygon.forEach((ring: number[][]) => {
              ring.forEach((coord: number[]) => {
                const [lng, lat] = coord;
                positions.push(...getSpherePosition(lat, lng, globeRadius + 0.5).toArray());
              });
            });
          });
        }
      });
      
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.computeBoundingSphere();
      const line = new THREE.Line(geometry, lineMaterial);
      line.computeLineDistances();
      return line;
    };

    const karnatakaHighlight = createHighlightRing(karnatakaGeoJson, 0x00ffff, 3, [2, 2]) as THREE.Line;
    scene.add(karnatakaHighlight);
    karnatakaHighlightRef.current = karnatakaHighlight;

    const indiaHighlight = createHighlightRing(
      { type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [[
        [68.0, 6.0], [97.5, 6.0], [97.5, 37.0], [68.0, 37.0], [68.0, 6.0]
      ]] } }] }, 
      0x00ff88, 2, [5, 5]
    ) as THREE.Line;
    scene.add(indiaHighlight);
    indiaHighlightRef.current = indiaHighlight;

    const addLabels = () => {
      const labels = [
        { name: "India", lat: indiaCenter.lat, lng: indiaCenter.lng, color: "#4fddff", size: 12, weight: 700 },
        { name: "Karnataka", lat: karnatakaCenter.lat, lng: karnatakaCenter.lng, color: "#7cffb0", size: 10, weight: 600 },
        { name: "Bengaluru", lat: 12.9716, lng: 77.5946, color: "#ffffff", size: 9, weight: 500 },
        { name: "Mysuru", lat: 12.2958, lng: 76.6394, color: "#ffffff", size: 9, weight: 500 },
        { name: "Mangaluru", lat: 12.9141, lng: 74.8560, color: "#ffffff", size: 9, weight: 500 },
        { name: "Hubballi", lat: 15.3647, lng: 75.1240, color: "#ffffff", size: 9, weight: 500 },
        { name: "Belagavi", lat: 15.8497, lng: 74.4977, color: "#ffffff", size: 9, weight: 500 },
        { name: "Kalaburagi", lat: 17.3297, lng: 76.8343, color: "#ffffff", size: 9, weight: 500 },
        { name: "Shivamogga", lat: 13.9299, lng: 75.5681, color: "#ffffff", size: 9, weight: 500 },
        { name: "Tumakuru", lat: 13.3409, lng: 77.1010, color: "#ffffff", size: 9, weight: 500 },
      ];

      labels.forEach(({ name, lat, lng, color, size, weight }) => {
        const div = document.createElement("div");
        div.className = "globe-label";
        div.textContent = name;
        div.style.cssText = `
          color: ${color};
          font-family: 'JetBrains Mono', monospace;
          font-size: ${size}px;
          font-weight: ${weight};
          text-shadow: 0 0 8px ${color}, 0 0 16px ${color};
          pointer-events: none;
          white-space: nowrap;
          opacity: 0.95;
        `;
        const label = new CSS2DObject(div);
        label.position.copy(getSpherePosition(lat, lng, 104));
        scene.add(label);
        labelObjectsRef.current.set(name, label);
      });
    };
    addLabels();

    const addIncidentMarkers = () => {
      incidents.forEach((incident) => {
        const coordinates = getIncidentCoordinates(incident);
        if (!coordinates) return;
        
        const [lng, lat] = coordinates;
        const div = document.createElement("div");
        div.className = "incident-marker-container";
        div.style.position = "absolute";
        div.style.pointerEvents = "auto";
        
        const color = severityColors[incident.severity];
        const pulseColor = severityPulseColors[incident.severity];
        const isSelected = selectedIncident?.id === incident.id;
        
        div.innerHTML = `
          <div class="marker-pulse" style="
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            width: 12px; height: 12px;
            border-radius: 50%;
            border: 2px solid ${pulseColor};
            opacity: 0.55;
            animation: pulse-ring 2s ease-out infinite;
          "></div>
          <div class="marker-core" style="
            position: relative; z-index: 10;
            width: ${isSelected ? 28 : 20}px; height: ${isSelected ? 28 : 20}px;
            border-radius: 50%;
            background: ${color};
            border: 2px solid ${isSelected ? "#fff" : color};
            display: flex; align-items: center; justify-content: center;
            box-shadow: ${isSelected ? `0 0 20px ${color}, 0 0 40px ${color}` : `0 0 10px ${color}`};
            transition: all 0.2s ease;
            cursor: pointer;
            color: #fff;
            font-size: ${isSelected ? 12 : 10}px;
            font-weight: 700;
            line-height: 1;
          ">${incident.severity === "critical" ? "!" : incident.severity === "high" ? "!" : "•"}</div>
          ${isSelected ? `<div class="marker-label" style="
            position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
            margin-bottom: 8px; padding: 4px 8px; font-size: 11px; font-weight: 500;
            color: #fff; background: rgba(15, 15, 20, 0.95); backdrop-filter: blur(8px);
            border: 1px solid rgba(255,255,255,0.1); border-radius: 4px;
            white-space: nowrap; box-shadow: 0 4px 20px rgba(0,0,0,0.5);
          ">${incident.title}</div>` : ""}
        `;
        
        div.querySelector(".marker-core")?.addEventListener("click", (e) => {
          e.stopPropagation();
          onIncidentSelect(incident);
        });
        
        const label = new CSS2DObject(div);
        label.position.copy(getSpherePosition(lat, lng, 101));
        scene.add(label);
        markersRef.current.set(incident.id, div);
        labelObjectsRef.current.set(`incident-${incident.id}`, label);
      });
    };
    addIncidentMarkers();

    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      
      const now = Date.now();
      const time = now * 0.001;
      pulsePhaseRef.current = (time % 2) / 2;
      
      if (glowRingRef.current && glowRingRef.current.material) {
        (glowRingRef.current.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
      }
      
      if (atmosphereRef.current && atmosphereRef.current.material) {
        const mat = atmosphereRef.current.material as THREE.ShaderMaterial;
        mat.uniforms.uViewVector.value.setFromMatrixPosition(camera.matrixWorld);
      }

      if (karnatakaHighlightRef.current) {
        const material = karnatakaHighlightRef.current.material as THREE.LineDashedMaterial;
        material.opacity = region === "karnataka" || region === "india" ? 0.8 : 0.3;
      }
      if (indiaHighlightRef.current) {
        const material = indiaHighlightRef.current.material as THREE.LineDashedMaterial;
        material.opacity = region === "india" || region === "global" ? 0.6 : 0.2;
      }

      if (!isInteractingRef.current && autoRotateRef.current && controlsRef.current) {
        controlsRef.current.autoRotate = true;
      } else if (controlsRef.current) {
        controlsRef.current.autoRotate = false;
      }

      if (targetPositionRef.current && cameraRef.current && controlsRef.current) {
        const target = targetPositionRef.current;
        const currentPos = cameraRef.current.position.clone();
        const currentTarget = controlsRef.current.target.clone();
        const lookAtTarget = targetLookAtRef.current ?? new THREE.Vector3(0, 0, 0);
        const lerpFactor = 0.06;
        currentPos.lerp(target, lerpFactor);
        currentTarget.lerp(lookAtTarget, lerpFactor);
        cameraRef.current.position.copy(currentPos);
        controlsRef.current.target.copy(currentTarget);
        
        if (currentPos.distanceTo(target) < 0.4 && currentTarget.distanceTo(lookAtTarget) < 0.01) {
          targetPositionRef.current = null;
          targetLookAtRef.current = null;
          // Resume autorotation after camera animation completes
          autoRotateRef.current = true;
        }
      }

      controlsRef.current?.update();
      // CSS2D labels are not depth-tested by Three.js. Hide labels and
      // markers on the far hemisphere so they cannot appear outside the globe.
      if (cameraRef.current) {
        const cameraDirection = cameraRef.current.position.clone().normalize();
        labelObjectsRef.current.forEach((label) => {
          label.element.style.visibility = label.position.clone().normalize().dot(cameraDirection) > 0.05
            ? "visible"
            : "hidden";
        });
      }
      rendererRef.current?.render(scene, camera);
      labelRendererRef.current?.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!globeRef.current || !rendererRef.current || !cameraRef.current || !labelRendererRef.current) return;
      const width = globeRef.current.clientWidth;
      const height = globeRef.current.clientHeight;
      if (!width || !height) return;
      rendererRef.current.setSize(width, height);
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      labelRendererRef.current.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const focusRegion = (targetRegion: "global" | "india" | "karnataka") => {
      currentRegionRef.current = targetRegion;
      let targetPos: THREE.Vector3;
      let targetLookAt: THREE.Vector3;
      
      switch (targetRegion) {
        case "karnataka":
          targetPos = getSpherePosition(karnatakaCenter.lat, karnatakaCenter.lng, globeRadius * (1 + initialPointOfView.altitude));
          targetLookAt = new THREE.Vector3(0, 0, 0);
          break;
        case "india":
          targetPos = getSpherePosition(indiaCenter.lat, indiaCenter.lng, 320);
          targetLookAt = new THREE.Vector3(0, 0, 0);
          break;
        case "global":
        default:
          targetPos = new THREE.Vector3(0, 0, 280);
          targetLookAt = new THREE.Vector3(0, 0, 0);
          break;
      }
      
      targetPositionRef.current = targetPos;
      targetLookAtRef.current = targetLookAt;
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLookAt);
      }
      autoRotateRef.current = false;
      lastInteractionRef.current = Date.now();
    };

    focusRegion(region);

    return () => {
      container.removeEventListener("pointerdown", stopAutoRotate);
      resizeObserver.disconnect();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      rendererRef.current?.dispose();
      controlsRef.current?.dispose();
      labelRendererRef.current?.domElement.remove();
      container.innerHTML = "";
      markersRef.current.clear();
      labelObjectsRef.current.clear();
      globeInstance.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      labelRendererRef.current = null;
    };
  }, [incidents, selectedIncident, region, onIncidentSelect]);

  useEffect(() => {
    const cleanup = initGlobe();
    return cleanup;
  }, [initGlobe]);

  useEffect(() => {
    if (!sceneRef.current) return;
    if (selectedLabelRef.current) {
      sceneRef.current.remove(selectedLabelRef.current);
      selectedLabelRef.current = null;
    }
    if (selectedIncident) {
      const coordinates = getIncidentCoordinates(selectedIncident);
      if (coordinates) {
        const [lng, lat] = coordinates;
        const div = document.createElement("div");
        div.className = "selected-incident-label";
        div.style.cssText = `
          background: rgba(8, 15, 30, 0.95);
          color: #fff;
          padding: 8px 12px;
          border-radius: 14px;
          border: 1px solid rgba(96, 165, 250, 0.35);
          box-shadow: 0 10px 32px rgba(0, 0, 0, 0.35);
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
          white-space: nowrap;
          pointer-events: none;
        `;
        div.innerHTML = `
          <strong style="display:block; margin-bottom:4px;">${selectedIncident.title ?? selectedIncident.type ?? "Incident"}</strong>
          <span style="display:block; opacity:0.8; font-size:11px;">${getIncidentLocationLabel(selectedIncident) ?? `${lat.toFixed(2)}, ${lng.toFixed(2)}`}</span>
        `;

        const label = new CSS2DObject(div);
        label.position.copy(getSpherePosition(lat, lng, globeRadius + 2.5));
        sceneRef.current.add(label);
        selectedLabelRef.current = label;
      }
      focusIncidentLocation(selectedIncident);
    }

    return () => {
      if (selectedLabelRef.current) {
        sceneRef.current?.remove(selectedLabelRef.current);
        selectedLabelRef.current = null;
      }
    };
  }, [selectedIncident, incidents]);

  useEffect(() => {
    if (globeInstance.current && incidents.length > 0) {
      const existingIds = new Set(markersRef.current.keys());
      const newIds = new Set(incidents.map(i => i.id));
      
      existingIds.forEach(id => {
        if (!newIds.has(id)) {
          const label = labelObjectsRef.current.get(`incident-${id}`);
          if (label) {
            sceneRef.current?.remove(label);
            labelObjectsRef.current.delete(`incident-${id}`);
          }
          markersRef.current.delete(id);
        }
      });
      
      incidents.forEach(incident => {
        const coordinates = getIncidentCoordinates(incident);
        if (!markersRef.current.has(incident.id) && coordinates) {
          const [lng, lat] = coordinates;
          const div = document.createElement("div");
          div.className = "incident-marker-container";
          div.style.position = "absolute";
          div.style.pointerEvents = "auto";
          
          const color = severityColors[incident.severity];
          const pulseColor = severityPulseColors[incident.severity];
          const isSelected = selectedIncident?.id === incident.id;
          
          div.innerHTML = `
            <div class="marker-pulse" style="
              position: absolute; top: 50%; left: 50%;
              transform: translate(-50%, -50%);
              width: 12px; height: 12px;
              border-radius: 50%; border: 2px solid ${pulseColor};
              opacity: 0.5; animation: pulse-ring 2s ease-out infinite;
            "></div>
            <div class="marker-core" style="
              position: relative; z-index: 10;
              width: ${isSelected ? 28 : 20}px; height: ${isSelected ? 28 : 20}px;
              border-radius: 50%; background: ${color};
              border: 2px solid ${isSelected ? "#fff" : color};
              display: flex; align-items: center; justify-content: center;
              box-shadow: ${isSelected ? `0 0 20px ${color}, 0 0 40px ${color}` : `0 0 10px ${color}`};
              transition: all 0.2s ease; cursor: pointer;
            ">
              <span style="font-size: ${isSelected ? 12 : 10}px; line-height: 1;">${incident.severity === "critical" ? "!" : incident.severity === "high" ? "!" : "•"}</span>
            </div>
            ${isSelected ? `<div class="marker-label" style="
              position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
              margin-bottom: 8px; padding: 4px 8px; font-size: 11px; font-weight: 500;
              color: #fff; background: rgba(15, 15, 20, 0.95); backdrop-filter: blur(8px);
              border: 1px solid rgba(255,255,255,0.1); border-radius: 4px;
              white-space: nowrap; box-shadow: 0 4px 20px rgba(0,0,0,0.5);
            ">${incident.title}</div>` : ""}
          `;
          
          div.querySelector(".marker-core")?.addEventListener("click", (e) => {
            e.stopPropagation();
            stopAutoRotate();
            onIncidentSelect(incident);
          });
          
          const label = new CSS2DObject(div);
          label.position.copy(getSpherePosition(lat, lng, globeRadius + 1));
          sceneRef.current?.add(label);
          markersRef.current.set(incident.id, div);
          labelObjectsRef.current.set(`incident-${incident.id}`, label);
        } else if (markersRef.current.has(incident.id)) {
          const div = markersRef.current.get(incident.id);
          const isSelected = selectedIncident?.id === incident.id;
          const color = severityColors[incident.severity];
          if (div) {
            const core = div.querySelector(".marker-core");
            if (core) {
              (core as HTMLElement).style.width = isSelected ? "28px" : "20px";
              (core as HTMLElement).style.height = isSelected ? "28px" : "20px";
              (core as HTMLElement).style.boxShadow = isSelected ? `0 0 20px ${color}, 0 0 40px ${color}` : `0 0 10px ${color}`;
              (core as HTMLElement).style.borderColor = isSelected ? "#fff" : color;
            }
            const label = div.querySelector(".marker-label");
            if (isSelected && !label) {
              const newLabel = document.createElement("div");
              newLabel.className = "marker-label";
              newLabel.style.cssText = `
                position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
                margin-bottom: 8px; padding: 4px 8px; font-size: 11px; font-weight: 500;
                color: #fff; background: rgba(15, 15, 20, 0.95); backdrop-filter: blur(8px);
                border: 1px solid rgba(255,255,255,0.1); border-radius: 4px;
                white-space: nowrap; box-shadow: 0 4px 20px rgba(0,0,0,0.5);
              `;
              newLabel.textContent = incident.title ?? incident.type ?? "Incident";
              div.appendChild(newLabel);
            } else if (!isSelected && label) {
              label.remove();
            }
          }
        }
      });
    }
  }, [incidents, selectedIncident, onIncidentSelect]);

  const handleZoomIn = useCallback(() => {
    if (cameraRef.current && controlsRef.current) {
      const direction = new THREE.Vector3().subVectors(cameraRef.current.position, controlsRef.current.target).normalize();
      const newPos = controlsRef.current.target.clone().add(direction.multiplyScalar(cameraRef.current.position.distanceTo(controlsRef.current.target) * 0.8));
      targetPositionRef.current = newPos;
      autoRotateRef.current = false;
      lastInteractionRef.current = Date.now();
    }
  }, []);

  const handleZoomOut = useCallback(() => {
    if (cameraRef.current && controlsRef.current) {
      const direction = new THREE.Vector3().subVectors(cameraRef.current.position, controlsRef.current.target).normalize();
      const newPos = controlsRef.current.target.clone().add(direction.multiplyScalar(cameraRef.current.position.distanceTo(controlsRef.current.target) * 1.25));
      targetPositionRef.current = newPos;
      autoRotateRef.current = false;
      lastInteractionRef.current = Date.now();
    }
  }, []);

  const focusIncidentLocation = useCallback((incident: Incident) => {
    const coordinates = getIncidentCoordinates(incident);
    if (!coordinates || !cameraRef.current || !controlsRef.current) return;
    const [lng, lat] = coordinates;
    const pointOnGlobe = getSpherePosition(lat, lng, globeRadius);
    const cameraTarget = pointOnGlobe.clone();
    const cameraPosition = pointOnGlobe.clone().multiplyScalar(1.6);

    targetPositionRef.current = cameraPosition;
    targetLookAtRef.current = cameraTarget;
    controlsRef.current.target.copy(cameraTarget);
    autoRotateRef.current = false;
    lastInteractionRef.current = Date.now();
  }, []);

  const handleToggleRotation = useCallback(() => {
    autoRotateRef.current = !autoRotateRef.current;
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotateRef.current;
  }, []);

  const focusRegion = useCallback((targetRegion: "global" | "india" | "karnataka") => {
    currentRegionRef.current = targetRegion;
    let targetPos: THREE.Vector3;
    let targetLookAt: THREE.Vector3;
    
    switch (targetRegion) {
      case "karnataka":
        targetPos = getSpherePosition(karnatakaCenter.lat, karnatakaCenter.lng, globeRadius * (1 + initialPointOfView.altitude));
        targetLookAt = new THREE.Vector3(0, 0, 0);
        break;
      case "india":
        targetPos = getSpherePosition(indiaCenter.lat, indiaCenter.lng, 320);
        targetLookAt = new THREE.Vector3(0, 0, 0);
        break;
      case "global":
      default:
        targetPos = new THREE.Vector3(0, 0, 280);
        targetLookAt = new THREE.Vector3(0, 0, 0);
        break;
    }
    
    targetPositionRef.current = targetPos;
    targetLookAtRef.current = targetLookAt;
    if (controlsRef.current) {
      controlsRef.current.target.copy(targetLookAt);
    }
    autoRotateRef.current = false;
    lastInteractionRef.current = Date.now();
  }, []);

  const handleResetView = useCallback(() => {
    focusRegion("karnataka");
  }, [focusRegion]);

  useEffect(() => {
    onControlsReady?.({
      zoomIn: handleZoomIn,
      zoomOut: handleZoomOut,
      toggleRotation: handleToggleRotation,
      resetView: handleResetView,
    });
  }, [handleResetView, handleToggleRotation, handleZoomIn, handleZoomOut, onControlsReady]);

  return (
    <div 
      ref={globeRef} 
      className={cn("w-full h-full relative overflow-hidden", className)}
      style={{ width: "100%", height: "100%", minHeight: "600px" }}
    >
      <style>{`
        @keyframes pulse-ring {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
          100% { transform: translate(-50%, -50%) scale(2.5); opacity: 0; }
        }
        .globe-label-country { font-size: 11px !important; }
        .globe-label-state { font-size: 10px !important; }
        .globe-label-city { font-size: 9px !important; }
      `}</style>
    </div>
  );
}

export function IncidentGlobe({ 
  incidents, 
  onIncidentSelect, 
  selectedIncident,
  className 
}: IncidentGlobeProps) {
  const [region, setRegion] = useState<"global" | "india" | "karnataka">("karnataka");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const globeShellRef = useRef<HTMLDivElement>(null);

  const regionOptions = useMemo(() => [
    { value: "karnataka", label: "Karnataka Focus" },
    { value: "india", label: "India View" },
    { value: "global", label: "Global View" }
  ], []);

  const karnatakaIncidents = useMemo(() => 
    incidents.filter(i => {
      const coordinates = getIncidentCoordinates(i);
      return coordinates && 
        coordinates[0] >= karnatakaBounds.west &&
        coordinates[0] <= karnatakaBounds.east &&
        coordinates[1] >= karnatakaBounds.south &&
        coordinates[1] <= karnatakaBounds.north;
    }), [incidents]);

  const indiaIncidents = useMemo(() => 
    incidents.filter(i => {
      const coordinates = getIncidentCoordinates(i);
      return coordinates && 
        coordinates[0] >= indiaBounds.west &&
        coordinates[0] <= indiaBounds.east &&
        coordinates[1] >= indiaBounds.south &&
        coordinates[1] <= indiaBounds.north;
    }), [incidents]);

  const stats = useMemo(() => {
    const relevantIncidents = region === "karnataka" ? karnatakaIncidents : region === "india" ? indiaIncidents : incidents;
    const total = relevantIncidents.length;
    const critical = relevantIncidents.filter(i => i.severity === "critical").length;
    const high = relevantIncidents.filter(i => i.severity === "high").length;
    const medium = relevantIncidents.filter(i => i.severity === "medium").length;
    const low = relevantIncidents.filter(i => i.severity === "low").length;
    const lastUpdated = relevantIncidents.length > 0 
      ? new Date(Math.max(...relevantIncidents.map(i => new Date(i.timestamp ?? Date.now()).getTime()))).toLocaleString()
      : "No data";
    return { total, critical, high, medium, low, lastUpdated };
  }, [incidents, karnatakaIncidents, indiaIncidents, region]);

  const handleRegionChange = useCallback((newRegion: "global" | "india" | "karnataka") => {
    setRegion(newRegion);
  }, []);

  const globeControlsRef = useRef<GlobeControlsApi | null>(null);

  useEffect(() => {
    if (selectedIncident) {
      setShowRightPanel(true);
    }
  }, [selectedIncident]);

  const handleResetView = useCallback(() => {
    globeControlsRef.current?.resetView();
    setRegion("karnataka");
    setIsRotating(false);
  }, []);

  const handleZoomIn = useCallback(() => {
    globeControlsRef.current?.zoomIn();
  }, []);
  const handleZoomOut = useCallback(() => {
    globeControlsRef.current?.zoomOut();
  }, []);
  const handleToggleRotation = useCallback(() => {
    globeControlsRef.current?.toggleRotation();
    setIsRotating(prev => !prev);
  }, []);
  const handleToggleFullscreen = useCallback(async () => {
    const shell = globeShellRef.current;
    if (!shell) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await shell.requestFullscreen();
      }
    } catch (error) {
      // Fullscreen can be denied by the browser; keep the normal globe usable.
      console.warn("Unable to change globe fullscreen mode", error);
    }
  }, []);

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(document.fullscreenElement === globeShellRef.current);
    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  const handleIncidentSelect = useCallback((incident: Incident | null) => {
    onIncidentSelect?.(incident);
  }, [onIncidentSelect]);

  const SeverityBadge = ({ severity }: { severity: IncidentSeverity }) => {
    const Icon = severityIcons[severity];
    return (
      <Badge 
        variant={severity === "critical" || severity === "high" ? "destructive" : severity === "medium" ? "warning" : "success"}
        className={cn("font-mono text-xs px-2 py-1", severity === "critical" && "animate-pulse")}
      >
        <Icon className="mr-1 h-3 w-3" />
        {severityLabels[severity]}
      </Badge>
    );
  };

  const severityIcons: Record<IncidentSeverity, React.ComponentType<{ className?: string }>> = {
    critical: AlertOctagon,
    high: AlertTriangle,
    medium: AlertCircle,
    low: CheckCircle,
  };

  return (
    <div ref={globeShellRef} className={cn("relative flex h-full w-full bg-background overflow-hidden", isFullscreen && "h-screen", className)}>
      <style>{`
        .globe-command-center {
          background: linear-gradient(180deg, rgba(10, 10, 15, 0.95) 0%, rgba(15, 15, 25, 0.98) 100%);
        }
        .panel-glass {
          background: rgba(15, 15, 25, 0.85);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(0, 255, 255, 0.1);
          box-shadow: 
            0 0 40px rgba(0, 255, 255, 0.05),
            inset 0 1px 0 rgba(255, 255, 255, 0.05);
        }
        .panel-glass:hover {
          border-color: rgba(0, 255, 255, 0.2);
          box-shadow: 
            0 0 60px rgba(0, 255, 255, 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        .globe-label { pointer-events: none; }
        .incident-marker-container { pointer-events: auto; }
        .marker-core:hover { transform: scale(1.15) !important; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(0, 255, 255, 0.3); border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(0, 255, 255, 0.5); }
      `}</style>

      <div className="absolute inset-0 z-0 globe-command-center">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/50 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(0,255,255,0.03)_0%,_transparent_70%)] pointer-events-none" />
      </div>

      <div className="relative z-10 flex h-full w-full">
        {showLeftPanel && (
          <div className="fixed left-0 top-0 z-40 h-full w-80 max-w-[380px] flex flex-col panel-glass rounded-r-2xl border-l-0 border-r border-t-0 border-b-0 transition-all duration-300">
            <div className="flex h-16 items-center justify-between px-4 border-b border-border/30">
              <div className="flex items-center gap-2">
                <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
                  <GlobeIcon className="h-4 w-4 text-primary" />
                  <div className="absolute inset-0 rounded-lg bg-primary/30 animate-ping opacity-75" />
                </div>
                <div>
                  <h2 className="font-mono text-xs font-bold tracking-widest text-primary uppercase">GLOBAL INCIDENT TELEMETRY</h2>
                  <p className="font-mono text-[10px] text-muted-foreground">RAKSHAK-AI COMMAND CENTER</p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-muted-foreground hover:text-primary"
                onClick={() => setShowLeftPanel(false)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-primary/10 border border-primary/20">
                    <Select value={region} options={regionOptions} onValueChange={handleRegionChange as any} className="w-full">
                      <SelectTrigger className="bg-transparent border-border/30 text-sm font-mono h-9">
                        <SelectValue placeholder="Select Region" options={regionOptions} />
                      </SelectTrigger>
                      <SelectContent className="bg-background border-border/50">
                        {regionOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value} className="font-mono text-sm">
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Card className="panel-glass">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-sm font-mono tracking-wider">
                        <MapPin className="h-4 w-4 text-primary" />
                        KARNATAKA OVERVIEW
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-0">
                      <div className="grid grid-cols-2 gap-3">
                        <StatCard 
                          label="TOTAL INCIDENTS" 
                          value={stats.total} 
                          icon={AlertTriangleIcon}
                          color="text-primary"
                          trend="+12%"
                        />
                        <StatCard 
                          label="LAST UPDATED" 
                          value={stats.lastUpdated.split(",")[0]} 
                          icon={Clock}
                          color="text-muted-foreground"
                          subValue={stats.lastUpdated.split(",")[1]?.trim()}
                        />
                      </div>
                      <Separator className="border-border/30" />
                      <div className="space-y-2">
                        <RiskRow label="CRITICAL" count={stats.critical} color="text-destructive" icon={AlertOctagon} max={stats.total} />
                        <RiskRow label="HIGH" count={stats.high} color="text-orange-500" icon={AlertTriangle} max={stats.total} />
                        <RiskRow label="MEDIUM" count={stats.medium} color="text-yellow-500" icon={AlertCircle} max={stats.total} />
                        <RiskRow label="LOW" count={stats.low} color="text-green-500" icon={CheckCircle} max={stats.total} />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="panel-glass">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-sm font-mono tracking-wider">
                        <Target className="h-4 w-4 text-primary" />
                        ACTIVE INCIDENTS
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ScrollArea className="max-h-64">
                        <div className="space-y-2">
                          {karnatakaIncidents.slice(0, 10).map((incident) => (
                            <IncidentRow 
                              key={incident.id} 
                              incident={incident} 
                              isSelected={selectedIncident?.id === incident.id}
                              onClick={() => handleIncidentSelect(incident)}
                            />
                          ))}
                          {karnatakaIncidents.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground text-sm">
                              No active incidents in Karnataka
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        <div className={cn("flex-1 relative", showLeftPanel ? "pl-80" : "")}>
          <Suspense fallback={
            <div className="absolute inset-0 flex items-center justify-center bg-background">
              <div className="text-center">
                <div className="relative w-24 h-24 mx-auto mb-4">
                  <div className="absolute inset-0 border-2 border-primary/30 rounded-full" />
                  <div className="absolute inset-0 border-2 border-primary rounded-full animate-spin" style={{ borderTopColor: "transparent" }} />
                  <GlobeIcon className="absolute inset-0 h-12 w-12 mx-auto my-auto text-primary/50" />
                </div>
                <p className="font-mono text-sm text-muted-foreground">INITIALIZING GLOBE TELEMETRY...</p>
                <p className="font-mono text-xs text-primary/50 mt-1">Loading high-res textures & incident data</p>
              </div>
            </div>
          }>
            <GlobeCanvasComponent
              incidents={incidents}
              onIncidentSelect={handleIncidentSelect}
              selectedIncident={selectedIncident ?? null}
              region={region}
              onControlsReady={(api) => {
                globeControlsRef.current = api;
              }}
            />
          </Suspense>

          <div className="absolute top-4 right-4 z-30 flex flex-col gap-2" role="group" aria-label="Globe controls">
            <ControlButton 
              onClick={handleZoomIn} 
              title="Zoom In" 
              icon={<Plus className="h-4 w-4" />}
            />
            <ControlButton 
              onClick={handleZoomOut} 
              title="Zoom Out" 
              icon={<Minus className="h-4 w-4" />}
            />
            <ControlButton 
              onClick={handleToggleRotation} 
              title={isRotating ? "Pause Rotation" : "Resume Rotation"} 
              icon={<RotateCwIcon className={cn("h-4 w-4", isRotating && "animate-spin")} />}
              active={isRotating}
            />
            <ControlButton 
              onClick={handleResetView} 
              title="Reset View (Karnataka)" 
              icon={<Target className="h-4 w-4" />}
            />
            <ControlButton 
              onClick={handleToggleFullscreen} 
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"} 
              icon={isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            />
          </div>

          <div className="absolute bottom-4 left-4 z-30 flex items-center gap-3 px-3 py-2 rounded-xl panel-glass border-border/30">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="font-mono text-xs text-primary">LIVE TELEMETRY</span>
            </div>
            <Separator orientation="vertical" className="h-4 border-border/30 mx-1" />
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="text-muted-foreground">INCIDENTS:</span>
              <span className="text-primary font-bold">{incidents.length}</span>
              <span className="text-muted-foreground">|</span>
              <span className="text-destructive font-bold">{stats.critical}</span>
              <span className="text-muted-foreground">CRIT</span>
            </div>
          </div>
        </div>

        {showRightPanel && selectedIncident && (
          <div className="fixed right-0 top-0 z-40 h-full w-80 max-w-[420px] flex flex-col panel-glass rounded-l-2xl border-r-0 border-l border-t-0 border-b-0 transition-all duration-300 animate-slide-in-right">
            <div className="flex h-16 items-center justify-between px-4 border-b border-border/30">
              <div className="flex items-center gap-2">
                <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/20">
                  <AlertTriangleIcon className="h-4 w-4 text-destructive" />
                </div>
                <div>
                  <h2 className="font-mono text-xs font-bold tracking-widest text-destructive uppercase">SELECTED INCIDENT</h2>
                  <p className="font-mono text-[10px] text-muted-foreground">DETAILED TELEMETRY</p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-muted-foreground hover:text-primary"
                onClick={() => handleIncidentSelect(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-4">
                  <Card className="panel-glass">
                    <CardContent className="pt-4 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-foreground truncate">{selectedIncident.title ?? selectedIncident.type ?? "Incident"}</h3>
                          <p className="text-sm text-muted-foreground mt-1 font-mono">{selectedIncident.id}</p>
                        </div>
                        <SeverityBadge severity={selectedIncident.severity} />
                      </div>

                      <Separator className="border-border/30" />

                      <div className="space-y-3">
                        <DetailRow 
                          label="LOCATION" 
                          value={getIncidentLocationLabel(selectedIncident) || `${getIncidentCoordinates(selectedIncident)?.[1]?.toFixed(4) ?? ""}, ${getIncidentCoordinates(selectedIncident)?.[0]?.toFixed(4) ?? ""}`.trim() || "Unknown location"}
                          icon={MapPinLucide}
                        />
                        <DetailRow 
                          label="INCIDENT TYPE" 
                          value={(selectedIncident.type ?? "incident").replace(/_/g, " ").toUpperCase()}
                          icon={AlertTriangleIcon}
                        />
                        <DetailRow 
                          label="TIMESTAMP" 
                          value={selectedIncident.timestamp ? new Date(selectedIncident.timestamp).toLocaleString() : "Unknown time"}
                          icon={Clock}
                        />
                        <DetailRow 
                          label="RISK LEVEL" 
                          value={severityLabels[selectedIncident.severity]}
                          icon={Shield}
                          valueClassName={cn("font-bold", selectedIncident.severity === "critical" && "text-destructive", selectedIncident.severity === "high" && "text-orange-500", selectedIncident.severity === "medium" && "text-yellow-500", selectedIncident.severity === "low" && "text-green-500")}
                        />
                        {selectedIncident.description && (
                          <DetailRow 
                            label="DESCRIPTION" 
                            value={selectedIncident.description}
                            icon={AlertCircle}
                            multiline
                          />
                        )}
                      </div>

                      <Separator className="border-border/30" />

                      <Button 
                        className="w-full bg-primary/20 border-primary/30 hover:bg-primary/30 text-primary font-mono text-xs tracking-wider"
                        onClick={() => {}}
                      >
                        <ExternalLink className="mr-2 h-3 w-3" />
                        VIEW FULL INCIDENT REPORT
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="panel-glass">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-sm font-mono tracking-wider">
                        <Zap className="h-4 w-4 text-primary" />
                        REAL-TIME METRICS
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-3">
                      <MetricRow label="RESPONSE TIME" value="< 2 min" trend="OPTIMAL" trendColor="text-green-500" />
                      <MetricRow label="PERSONNEL DEPLOYED" value="12" trend="ACTIVE" trendColor="text-primary" />
                      <MetricRow label="ASSETS ENGAGED" value="3" trend="MOBILIZED" trendColor="text-orange-500" />
                      <MetricRow label="CONTAINMENT" value="67%" trend="IN PROGRESS" trendColor="text-yellow-500" />
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {!showRightPanel && selectedIncident && (
          <Button
            className="fixed right-4 bottom-4 z-40 panel-glass border-border/30"
            onClick={() => setShowRightPanel(true)}
            variant="outline"
            size="sm"
          >
            <AlertTriangleIcon className="mr-2 h-4 w-4 text-destructive" />
            View Incident
          </Button>
        )}

        {!showLeftPanel && (
          <Button
            className="fixed left-4 top-4 z-40 panel-glass border-border/30"
            onClick={() => setShowLeftPanel(true)}
            variant="outline"
            size="sm"
          >
            <Menu className="mr-2 h-4 w-4" />
            Telemetry
          </Button>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color, trend, subValue }: { 
  label: string; 
  value: string | number; 
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  trend?: string;
  subValue?: string;
}) {
  return (
    <div className="p-3 rounded-xl bg-background/50 border border-border/30">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className={cn("font-mono text-2xl font-bold mt-1", color)}>{value}</p>
          {subValue && <p className="font-mono text-xs text-muted-foreground mt-0.5">{subValue}</p>}
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {trend && (
        <div className="mt-2 flex items-center gap-1 text-xs text-green-500 font-mono">
          <TrendingUp className="h-3 w-3" />
          {trend} vs last hour
        </div>
      )}
    </div>
  );
}

function RiskRow({ label, count, color, icon: Icon, max }: { 
  label: string; 
  count: number; 
  color: string; 
  icon: React.ComponentType<{ className?: string }>;
  max: number;
}) {
  const percentage = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-background/50">
        <Icon className={cn("h-3.5 w-3.5", color)} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-muted-foreground uppercase tracking-wider">{label}</span>
          <span className={cn("font-mono font-bold", color)}>{count}</span>
        </div>
        <div className="h-1.5 w-full bg-background/50 rounded-full overflow-hidden mt-1">
          <div 
            className="h-full rounded-full transition-all duration-500" 
            style={{ width: `${percentage}%`, backgroundColor: color.replace("text-", "") }}
          />
        </div>
      </div>
    </div>
  );
}

function IncidentRow({ incident, isSelected, onClick }: { 
  incident: Incident; 
  isSelected: boolean; 
  onClick: () => void;
}) {
  const Icon = severityIcons[incident.severity];

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left p-3 rounded-xl transition-all duration-200",
        "flex items-center gap-3",
        isSelected 
          ? "bg-primary/10 border border-primary/30" 
          : "bg-background/50 border border-border/30 hover:border-primary/30 hover:bg-primary/5"
      )}
    >
      <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg flex-shrink-0", 
        incident.severity === "critical" && "bg-destructive/20 text-destructive",
        incident.severity === "high" && "bg-orange-500/20 text-orange-500",
        incident.severity === "medium" && "bg-yellow-500/20 text-yellow-500",
        incident.severity === "low" && "bg-green-500/20 text-green-500"
      )}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-mono text-sm font-medium truncate">{incident.title ?? incident.type ?? "Incident"}</p>
        <p className="font-mono text-[10px] text-muted-foreground truncate">
          {getIncidentLocationLabel(incident) || "Unknown location"}
        </p>
      </div>
      <div className="text-right">
        <Badge variant="outline" className="font-mono text-[10px] px-2 py-0.5">
          {severityLabels[incident.severity]}
        </Badge>
        <p className="font-mono text-[10px] text-muted-foreground mt-1">
          {incident.timestamp ? new Date(incident.timestamp).toLocaleTimeString() : "Unknown time"}
        </p>
      </div>
    </button>
  );
}

function DetailRow({ label, value, icon: Icon, valueClassName, multiline }: { 
  label: string; 
  value: string; 
  icon: React.ComponentType<{ className?: string }>;
  valueClassName?: string;
  multiline?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary flex-shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
        <p className={cn("font-medium text-sm mt-0.5", valueClassName, multiline ? "whitespace-pre-wrap" : "truncate")}>{value}</p>
      </div>
    </div>
  );
}

function MetricRow({ label, value, trend, trendColor }: { 
  label: string; 
  value: string; 
  trend: string; 
  trendColor: string;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/30">
      <div>
        <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
        <p className="font-mono text-xl font-bold text-foreground">{value}</p>
      </div>
      <div className="text-right">
        <p className={cn("font-mono text-xs font-bold", trendColor)}>{trend}</p>
      </div>
    </div>
  );
}

function ControlButton({ onClick, title, icon, active }: { 
  onClick: () => void; 
  title: string; 
  icon: React.ReactNode; 
  active?: boolean;
}) {
  return (
    <Button
      onClick={onClick}
      title={title}
      variant={active ? "default" : "outline"}
      size="icon"
      className={cn(
        "h-10 w-10 rounded-xl panel-glass border-border/30 transition-all duration-200",
        "hover:border-primary/50 hover:bg-primary/10",
        active && "bg-primary/20 border-primary/30 text-primary shadow-[0_0_20px_rgba(0,255,255,0.2)]"
      )}
    >
      {icon}
    </Button>
  );
}

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/Select";
import { ChevronLeft, X, Menu, TrendingUp, ExternalLink } from "lucide-react";

export default IncidentGlobe;
