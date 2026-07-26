import { useEffect } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useCamera } from "../../hooks/useCamera";
import { useGlobeStore } from "../../store/globeStore";

interface CameraControllerProps {
  controls: OrbitControls;
}

export function CameraController({ controls }: CameraControllerProps) {
  const { flyTo, playIntroSequence, onInteractionStart, onInteractionEnd } = useCamera();
  const cameraFocus = useGlobeStore((state) => state.cameraFocus);

  // Bind controls event listeners
  useEffect(() => {
    if (!controls) return;

    controls.addEventListener("start", onInteractionStart);
    controls.addEventListener("end", onInteractionEnd);

    // Initial intro cinematic animation sequence
    playIntroSequence();

    return () => {
      controls.removeEventListener("start", onInteractionStart);
      controls.removeEventListener("end", onInteractionEnd);
    };
  }, [controls, onInteractionStart, onInteractionEnd, playIntroSequence]);

  // Sync state camera focus requests (e.g. search click or district selection)
  useEffect(() => {
    if (cameraFocus) {
      flyTo(cameraFocus.lat, cameraFocus.lng, cameraFocus.altitude || 2.2);
    }
  }, [cameraFocus, flyTo]);

  return null;
}
