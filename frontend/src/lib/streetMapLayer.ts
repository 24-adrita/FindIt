import type { Map as LeafletMap, Layer as LeafletLayer } from "leaflet";
import type { StyleSpecification } from "maplibre-gl";

const OPENFREEMAP_LIBERTY_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

let cachedCuratedStylePromise: Promise<StyleSpecification | string> | null = null;

function curatePremiumStreetStyle(rawStyle: StyleSpecification): StyleSpecification {
  const hiddenLayerIds = new Set([
    "building-3d",
    "poi_r20",
    "highway-shield-non-us",
    "highway-shield-us-interstate",
    "road_shield_us",
    "road_one_way_arrow",
    "road_one_way_arrow_opposite",
  ]);

  const layers = rawStyle.layers
    .filter((layer) => !hiddenLayerIds.has(layer.id))
    .map((layer) => {
      const next = {
        ...layer,
        paint: layer.paint ? { ...layer.paint } : undefined,
        layout: layer.layout ? { ...layer.layout } : undefined,
      } as Record<string, unknown>;

      const paint = next.paint as Record<string, unknown> | undefined;
      const layout = next.layout as Record<string, unknown> | undefined;
      const id = layer.id;

      if (!paint) return layer;

      if (id === "background") {
        paint["background-color"] = "#F6F7F4";
      } else if (id === "natural_earth") {
        paint["raster-opacity"] = 0.25;
      } else if (id === "landuse_residential") {
        paint["fill-color"] = "#EFF1EE";
      } else if (id === "park" || id === "landcover_grass") {
        paint["fill-color"] = "#E3EFE5";
      } else if (id === "park_outline") {
        paint["line-color"] = "#CFE0D2";
      } else if (id === "landcover_wood") {
        paint["fill-color"] = "#DBE9DD";
      } else if (id === "landuse_hospital") {
        paint["fill-color"] = "#F4EAEA";
      } else if (id === "landuse_school") {
        paint["fill-color"] = "#EBF0E8";
      } else if (id === "water") {
        paint["fill-color"] = "#CFE2EE";
      } else if (id.startsWith("waterway_")) {
        if (id === "waterway_line_label") {
          paint["text-color"] = "#4A7C9B";
          paint["text-halo-color"] = "rgba(255, 255, 255, 0.9)";
        } else {
          paint["line-color"] = "#BFD8E7";
        }
      } else if (id === "building") {
        paint["fill-color"] = "#E6E9E5";
        paint["fill-outline-color"] = "#DADED9";
      } else if (id.includes("_casing")) {
        if (id.includes("motorway") || id.includes("trunk_primary")) {
          paint["line-color"] = "#E4CFA0";
        } else {
          paint["line-color"] = "#DCE0DC";
        }
      } else if (id.includes("motorway") || id.includes("trunk_primary")) {
        if (paint["line-color"]) {
          paint["line-color"] = id.includes("motorway") ? "#F7E2B3" : "#FBF0D2";
        }
      } else if (
        id.includes("secondary_tertiary") ||
        id.includes("minor") ||
        id === "bridge_street" ||
        id.includes("link")
      ) {
        if (paint["line-color"]) {
          paint["line-color"] = "#FFFFFF";
        }
      } else if (id.startsWith("boundary_")) {
        paint["line-color"] = "#CFD6D0";
      } else if (id.startsWith("highway-name-")) {
        paint["text-color"] = id.includes("major") ? "#334155" : "#475569";
        paint["text-halo-color"] = "rgba(255, 255, 255, 0.92)";
        paint["text-halo-width"] = 1.5;
      } else if (id.startsWith("label_")) {
        paint["text-color"] = "#1E293B";
        paint["text-halo-color"] = "rgba(255, 255, 255, 0.94)";
        paint["text-halo-width"] = 1.6;
      } else if (id.startsWith("water_name")) {
        paint["text-color"] = "#3B7496";
        paint["text-halo-color"] = "rgba(255, 255, 255, 0.9)";
      } else if (id.startsWith("poi_") || id === "airport") {
        paint["text-color"] = "#334155";
        paint["text-halo-color"] = "rgba(255, 255, 255, 0.92)";
        paint["text-halo-width"] = 1.4;
        if (layout && id === "poi_r7") {
          layout["text-size"] = 10.5;
        }
      }

      return next as StyleSpecification["layers"][number];
    });

  return {
    ...rawStyle,
    layers,
  };
}

async function getDetailedStreetStyle(): Promise<StyleSpecification | string> {
  if (!cachedCuratedStylePromise) {
    cachedCuratedStylePromise = fetch(OPENFREEMAP_LIBERTY_STYLE_URL)
      .then(async (res) => {
        if (!res.ok) {
          return OPENFREEMAP_LIBERTY_STYLE_URL;
        }
        const json = (await res.json()) as StyleSpecification;
        return curatePremiumStreetStyle(json);
      })
      .catch(() => OPENFREEMAP_LIBERTY_STYLE_URL);
  }
  return cachedCuratedStylePromise;
}

function isWebGLAvailable(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function patchMaplibreLeafletLayer(
  L: typeof import("leaflet"),
  MaplibreGLCtor: unknown
): void {
  if (typeof MaplibreGLCtor !== "function") return;
  const proto = (MaplibreGLCtor as { prototype?: Record<string, unknown> }).prototype;
  if (!proto || proto.__finditLifecyclePatched) return;

  type GlLayerSelf = {
    _map?: LeafletMap | null;
    _glMap?: {
      _actualCanvas?: HTMLElement;
      once: (event: string, fn: () => void) => void;
      jumpTo: (opts: {
        center: { lng: number; lat: number } | [number, number];
        zoom: number;
      }) => void;
    } | null;
    _resizeContainer?: () => void;
    _zoomEnd?: () => void;
  };

  const guardMethod = (name: string) => {
    const original = proto[name];
    if (typeof original !== "function") return;
    proto[name] = function (this: GlLayerSelf, ...args: unknown[]) {
      if (!this._map || !this._glMap) return;
      return (original as (...a: unknown[]) => unknown).apply(this, args);
    };
  };

  guardMethod("_update");
  guardMethod("_transformGL");
  guardMethod("_pinchZoom");
  guardMethod("_animateZoom");
  guardMethod("_zoomEnd");
  guardMethod("_resize");

  if (typeof proto._transitionEnd === "function") {
    proto._transitionEnd = function (this: GlLayerSelf) {
      if (!this._map || !this._glMap) return;
      L.Util.requestAnimFrame(() => {
        if (!this._map || !this._glMap) return;
        const zoom = this._map.getZoom();
        const center = this._map.getCenter();
        const offset = this._map.latLngToContainerPoint(
          this._map.getBounds().getNorthWest()
        );
        if (typeof this._resizeContainer === "function") {
          this._resizeContainer();
        }
        if (this._glMap._actualCanvas) {
          L.DomUtil.setTransform(this._glMap._actualCanvas, offset, 1);
        }
        this._glMap.once("moveend", () => {
          if (!this._map || !this._glMap) return;
          if (typeof this._zoomEnd === "function") {
            this._zoomEnd();
          }
        });
        this._glMap.jumpTo({
          center,
          zoom: zoom - 1,
        });
      });
    };
  }

  const originalOnRemove = proto.onRemove;
  if (typeof originalOnRemove === "function") {
    proto.onRemove = function (this: GlLayerSelf, map: LeafletMap) {
      if (!this._map || !this._glMap) return;
      return (originalOnRemove as (m: LeafletMap) => unknown).call(this, map);
    };
  }

  proto.__finditLifecyclePatched = true;
}

export async function attachStreetMapLayer(
  L: typeof import("leaflet"),
  map: LeafletMap,
  isActive: () => boolean,
  attributionSuffix = "FindIt Sylhet"
): Promise<LeafletLayer | null> {
  if (isWebGLAvailable()) {
    try {
      const [style, maplibreModule, glModule] = await Promise.all([
        getDetailedStreetStyle(),
        import("maplibre-gl"),
        import("@maplibre/maplibre-gl-leaflet"),
      ]);

      if (!isActive()) return null;

      if (typeof maplibreModule.setWorkerUrl === "function" && typeof window !== "undefined") {
        maplibreModule.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.mjs`);
      }

      patchMaplibreLeafletLayer(L, glModule.MaplibreGL);

      const maplibreFactory = glModule.maplibreGL || glModule.default;
      const glLayer = maplibreFactory({
        style,
        interactive: false,
        attributionControl: false,
      });

      if (!isActive()) return null;

      glLayer.addTo(map);
      if (map.attributionControl) {
        map.attributionControl.addAttribution(
          `&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &copy; <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> | ${attributionSuffix}`
        );
      }
      return glLayer;
    } catch {
      // Fall through to standard detailed OpenStreetMap raster tiles if WebGL fails
    }
  }

  if (!isActive()) return null;

  const osmDetailedLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: `&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors | ${attributionSuffix}`,
    maxZoom: 19,
  }).addTo(map);

  return osmDetailedLayer;
}
