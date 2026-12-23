import type { Map as LeafletMap, Layer as LeafletLayer } from "leaflet";

/**
 * Attaches crisp OpenStreetMap raster tiles (styled subtly via .leaflet-tile-pane CSS
 * to match the warm editorial ivory theme without requiring third-party WebGL or API keys).
 */
export async function attachStreetMapLayer(
  L: typeof import("leaflet"),
  map: LeafletMap,
  isActive: () => boolean,
  attributionSuffix = "FindIt Sylhet"
): Promise<LeafletLayer | null> {
  if (!isActive()) return null;

  const osmDetailedLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: `&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors | ${attributionSuffix}`,
    maxZoom: 19,
  }).addTo(map);

  return osmDetailedLayer;
}
