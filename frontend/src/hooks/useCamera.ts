import { useRef, useCallback, useEffect } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { latLngToVector3, KARNATAKA_CENTER, GLOBE_RADIUS } from "./useGlobe";
import { globeStore, ZoomLevel } from "../store/globeStore";

export function useCamera() {
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const targetPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookRef = useRef<THREE.Vector3 | null>(null);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Instantly cancel any ongoing camera flyTo/lerp animation
  const stopFlyTo = useCallback(() => {
    targetPosRef.current = null;
    targetLookRef.current = null;
  }, []);

  // Focus camera smoothly on (lat, lng, distanceMultiplier)
  const flyTo = useCallback((lat: number, lng: number, distanceMultiplier: number = 2.3) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const endPos = latLngToVector3(lat, lng, GLOBE_RADIUS * distanceMultiplier);
    const endTarget = new THREE.Vector3(0, 0, 0);

    targetPosRef.current = endPos;
    targetLookRef.current = endTarget;

    // Pause auto-rotation during camera flyTo animation
    if (controlsRef.current) {
      controlsRef.current.autoRotate = false;
    }
    globeStore.setState(() => ({ isAutoRotating: false }));
  }, []);

  // Intro fly-in sequence: Earth in space -> 2s -> fly to Karnataka
  const playIntroSequence = useCallback(() => {
    if (!cameraRef.current || !controlsRef.current) return;

    // Position camera far in space initially
    const spacePos = latLngToVector3(15.0, 45.0, GLOBE_RADIUS * 4.2);
    cameraRef.current.position.copy(spacePos);
    cameraRef.current.lookAt(0, 0, 0);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();

    globeStore.setState(() => ({ isAutoRotating: true }));

    // Fly to Karnataka after 2 seconds
    setTimeout(() => {
      // Only flyTo if user hasn't already started dragging
      if (!globeStore.getState().userInteracting) {
        flyTo(KARNATAKA_CENTER.lat, KARNATAKA_CENTER.lng, 2.3);
      }
    }, 2000);
  }, [flyTo]);

  // When user begins dragging or interacting (pointerdown, wheel, touch), CANCEL active lerps & autoRotate IMMEDIATELY
  const onInteractionStart = useCallback(() => {
    stopFlyTo();

    if (controlsRef.current) {
      controlsRef.current.autoRotate = false;
    }

    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    globeStore.setState(() => ({ isAutoRotating: false, userInteracting: true }));
  }, [stopFlyTo]);

  // When user releases drag, wait 5 seconds, then resume auto rotation smoothly
  const onInteractionEnd = useCallback(() => {
    globeStore.setState(() => ({ userInteracting: false }));

    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      globeStore.setState(() => ({ isAutoRotating: true }));
    }, 5000);
  }, []);

  // Frame update logic executed inside 60 FPS animation loop
  const updateCameraFrame = useCallback(() => {
    if (!cameraRef.current || !controlsRef.current) return;

    const distance = cameraRef.current.position.length();

    // Determine LOD Zoom Level dynamically
    let newZoom: ZoomLevel = 2;
    if (distance > 320) {
      newZoom = 1; // Earth in space
    } else if (distance > 200) {
      newZoom = 2; // Karnataka state view
    } else if (distance > 140) {
      newZoom = 3; // District view
    } else {
      newZoom = 4; // City / POI close-up view
    }

    const state = globeStore.getState();
    if (state.zoomLevel !== newZoom || Math.abs(state.cameraDistance - distance) > 2) {
      globeStore.setState(() => ({ zoomLevel: newZoom, cameraDistance: distance }));
    }

    // Lerp camera position toward target if target exists and user is NOT dragging
    if (targetPosRef.current && !state.userInteracting) {
      const curPos = cameraRef.current.position;
      curPos.lerp(targetPosRef.current, 0.08);

      if (curPos.distanceTo(targetPosRef.current) < 1.0) {
        targetPosRef.current = null;
      }
    } else if (state.userInteracting) {
      targetPosRef.current = null;
    }

    if (targetLookRef.current && !state.userInteracting) {
      const curLook = controlsRef.current.target;
      curLook.lerp(targetLookRef.current, 0.08);

      if (curLook.distanceTo(targetLookRef.current) < 0.1) {
        targetLookRef.current = null;
      }
    } else if (state.userInteracting) {
      targetLookRef.current = null;
    }

    // Auto rotate only when idle and not interacting
    if (state.isAutoRotating && !state.userInteracting && !targetPosRef.current) {
      controlsRef.current.autoRotate = true;
      controlsRef.current.autoRotateSpeed = 0.4;
    } else {
      controlsRef.current.autoRotate = false;
    }

    controlsRef.current.update();
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  return {
    cameraRef,
    controlsRef,
    flyTo,
    stopFlyTo,
    playIntroSequence,
    onInteractionStart,
    onInteractionEnd,
    updateCameraFrame,
  };
}
