import { useMemo } from "react";
import { getKarnatakaGeoJSON, KarnatakaGeoJSONFeature } from "../utils/karnatakaGeoData";
import { useGlobeStore } from "../store/globeStore";

export function useDistricts() {
  const geoJson = useMemo(() => getKarnatakaGeoJSON(), []);
  const selectedDistrict = useGlobeStore((state) => state.selectedDistrict);
  const hoveredDistrict = useGlobeStore((state) => state.hoveredDistrict);

  const districtNames = useMemo(() => {
    return geoJson.features.map((f: KarnatakaGeoJSONFeature) => f.properties.name);
  }, [geoJson]);

  const selectedFeature = useMemo(() => {
    if (!selectedDistrict) return null;
    return geoJson.features.find(
      (f: KarnatakaGeoJSONFeature) => f.properties.name.toLowerCase() === selectedDistrict.toLowerCase()
    );
  }, [geoJson, selectedDistrict]);

  return {
    geoJson,
    districtNames,
    selectedDistrict,
    hoveredDistrict,
    selectedFeature,
  };
}
