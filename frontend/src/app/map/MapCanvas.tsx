"use client";

import React, { useEffect, useRef, useState } from "react";
import type {
  Map as LeafletMap,
  Marker as LeafletMarker,
  LayerGroup as LeafletLayerGroup,
  Circle as LeafletCircle,
  PopupEvent,
} from "leaflet";
import { RotateCcw, Layers } from "lucide-react";
import { StoredItemReport, CAMPUS_LOCATIONS } from "../../types/item";
import { resolveImageUrl } from "../../services/api";
import { attachStreetMapLayer } from "../../lib/streetMapLayer";

interface MapCanvasProps {
  items: StoredItemReport[];
  focusedItemId?: string | null;
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
  selectedZone?: string;
  onSelectZone?: (zoneId: string) => void;
}

const SYLHET_METRO_CENTER: [number, number] = [24.896, 91.905];

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export default function MapCanvas({
  items,
  focusedItemId,
  onFindMatches,
  onClaimItem,
  selectedZone = "all",
  onSelectZone,
}: MapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletModuleRef = useRef<typeof import("leaflet") | null>(null);
  const zoneCirclesRef = useRef<Record<string, LeafletCircle>>({});
  const markersMapRef = useRef<{
    [key: string]: { marker: LeafletMarker; latLng: [number, number]; isLost: boolean };
  }>({});
  const flyToTimerRef = useRef<NodeJS.Timeout | null>(null);

  const itemsRef = useRef(items);
  const onFindMatchesRef = useRef(onFindMatches);
  const onClaimItemRef = useRef(onClaimItem);
  const onSelectZoneRef = useRef(onSelectZone);
  useEffect(() => {
    itemsRef.current = items;
    onFindMatchesRef.current = onFindMatches;
    onClaimItemRef.current = onClaimItem;
    onSelectZoneRef.current = onSelectZone;
  }, [items, onFindMatches, onClaimItem, onSelectZone]);

  const [mapReady, setMapReady] = useState(false);

  const cleanTitle = (title?: string) => {
    if (!title) return "Item";
    return title.replace(/^(Found|Lost)\s*[:-]?\s*/i, "").trim();
  };

  useEffect(() => {
    let isSubscribed = true;

    import("leaflet").then((L) => {
      if (!isSubscribed || !mapContainerRef.current) return;

      const container = mapContainerRef.current as HTMLElement & { _leaflet_id?: number };
      if (container._leaflet_id) {
        delete container._leaflet_id;
      }

      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.stop();
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
      }

      const map = L.map(container, {
        center: SYLHET_METRO_CENTER,
        zoom: 13,
        scrollWheelZoom: true,
        zoomControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      void attachStreetMapLayer(
        L,
        map,
        () => isSubscribed && mapInstanceRef.current === map,
        "FindIt Sylhet"
      );

      const zoneCircles: Record<string, LeafletCircle> = {};

      CAMPUS_LOCATIONS.forEach((loc) => {
        if (!loc.lat || !loc.lng || loc.id === "other") return;

        const zoneCircle = L.circle([loc.lat, loc.lng], {
          color: "#059669",
          opacity: 0.28,
          fillColor: "#10B981",
          fillOpacity: 0.03,
          radius: 175,
          weight: 1,
          dashArray: "4, 4",
        }).addTo(map);

        zoneCircle.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px; line-height: 1.35;">
             <div style="font-weight: 600; color: #0F172A;">${escapeHtml(loc.name)}</div>
             <div style="font-size: 10px; color: #059669; margin-top: 1px;">${escapeHtml(loc.zone)}</div>
           </div>`,
          {
            permanent: false,
            direction: "top",
            offset: [0, -6],
            className: "custom-leaflet-tooltip",
          }
        );

        zoneCircle.on("click", () => {
          onSelectZoneRef.current?.(loc.id);
          map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.8 });
        });

        const hubAnchorIcon = L.divIcon({
          className: "sylhet-hub-anchor",
          html: `<div style="
            width: 10px;
            height: 10px;
            border-radius: 9999px;
            background: #FFFFFF;
            border: 2px solid #059669;
            box-shadow: 0 1px 4px rgba(15, 23, 42, 0.22);
            cursor: pointer;
          "></div>`,
          iconSize: [10, 10],
          iconAnchor: [5, 5],
        });

        const hubMarker = L.marker([loc.lat, loc.lng], {
          icon: hubAnchorIcon,
          zIndexOffset: -100,
        }).addTo(map);

        hubMarker.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px; line-height: 1.35;">
             <div style="font-weight: 600; color: #0F172A;">${escapeHtml(loc.name)}</div>
             <div style="font-size: 10px; color: #059669; margin-top: 1px;">${escapeHtml(loc.zone)}</div>
           </div>`,
          {
            permanent: false,
            direction: "top",
            offset: [0, -6],
            className: "custom-leaflet-tooltip",
          }
        );

        hubMarker.on("click", () => {
          onSelectZoneRef.current?.(loc.id);
          map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.8 });
        });

        zoneCircles[loc.id] = zoneCircle;
      });

      zoneCirclesRef.current = zoneCircles;

      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;
      leafletModuleRef.current = L;
      mapInstanceRef.current = map;

      map.on("popupopen", (e: PopupEvent) => {
        try {
          const popupEl = e.popup.getElement();
          if (!popupEl) return;

          const matchBtn = popupEl.querySelector(".btn-map-matches");
          if (matchBtn) {
            matchBtn.addEventListener("click", () => {
              const id = matchBtn.getAttribute("data-item-id");
              const target = itemsRef.current.find((i) => (i._id || i.id) === id);
              if (target && onFindMatchesRef.current) onFindMatchesRef.current(target);
            });
          }

          const claimBtn = popupEl.querySelector(".btn-map-claim");
          if (claimBtn) {
            claimBtn.addEventListener("click", () => {
              const id = claimBtn.getAttribute("data-item-id");
              const target = itemsRef.current.find((i) => (i._id || i.id) === id);
              if (target && onClaimItemRef.current) onClaimItemRef.current(target);
            });
          }
        } catch {}
      });

      setMapReady(true);

      const resizeTimer = window.setTimeout(() => {
        if (isSubscribed && mapInstanceRef.current === map) {
          map.invalidateSize();
        }
      }, 150);
      (map as LeafletMap & { __resizeTimer?: number }).__resizeTimer = resizeTimer;

      if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
        const ro = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (!isSubscribed || mapInstanceRef.current !== map) return;
          if (rect && (rect.width === 0 || rect.height === 0)) return;
          map.invalidateSize();
        });
        ro.observe(mapContainerRef.current);
        (map as LeafletMap & { __ro?: ResizeObserver }).__ro = ro;
      }
    });

    return () => {
      isSubscribed = false;
      if (flyToTimerRef.current) {
        clearTimeout(flyToTimerRef.current);
        flyToTimerRef.current = null;
      }
      if (mapInstanceRef.current) {
        try {
          const m = mapInstanceRef.current as LeafletMap & {
            __ro?: ResizeObserver;
            __resizeTimer?: number;
          };
          if (m.__resizeTimer !== undefined) window.clearTimeout(m.__resizeTimer);
          if (m.__ro) m.__ro.disconnect();
          mapInstanceRef.current.stop();
          mapInstanceRef.current.closePopup();
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
      }
      markersLayerRef.current = null;
      leafletModuleRef.current = null;
      zoneCirclesRef.current = {};
    };
  }, []);

  const createMarkerIcon = (
    L: typeof import("leaflet"),
    isLost: boolean,
    isFocused: boolean
  ) => {
    const pinColor = isLost ? "#F59E0B" : "#059669";
    const haloColor = isLost ? "rgba(245, 158, 11, 0.22)" : "rgba(5, 150, 105, 0.22)";
    return L.divIcon({
      className: "custom-map-pin",
      html: `
        <div style="
          width: ${isFocused ? "30px" : "24px"};
          height: ${isFocused ? "30px" : "24px"};
          border-radius: 9999px;
          background: ${haloColor};
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 150ms ease;
        ">
          <div style="
            width: ${isFocused ? "18px" : "15px"};
            height: ${isFocused ? "18px" : "15px"};
            border-radius: 9999px;
            background: ${pinColor};
            border: 2.5px solid #FFFFFF;
            box-shadow: 0 3px 10px rgba(15, 23, 42, 0.26);
          "></div>
        </div>
      `,
      iconSize: isFocused ? [30, 30] : [24, 24],
      iconAnchor: isFocused ? [15, 15] : [12, 12],
      popupAnchor: [0, -14],
    });
  };

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current || !leafletModuleRef.current)
      return;

    const L = leafletModuleRef.current;
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    try {
      markersLayer.clearLayers();
    } catch {}

    const markersObj: {
      [key: string]: { marker: LeafletMarker; latLng: [number, number]; isLost: boolean };
    } = {};
    const validPoints: [number, number][] = [];
    const locationCounts: { [key: string]: number } = {};
    const itemsPerLocation: { [key: string]: number } = {};

    items.forEach((item) => {
      const locId = item.campusLocation || item.location?.campusZone || "other";
      const campusLoc =
        CAMPUS_LOCATIONS.find(
          (l) => l.id === locId || l.name.toLowerCase().includes(locId.toLowerCase())
        ) || CAMPUS_LOCATIONS[CAMPUS_LOCATIONS.length - 1];
      itemsPerLocation[campusLoc.id] = (itemsPerLocation[campusLoc.id] || 0) + 1;
    });

    items.forEach((item) => {
      const itemType = (item.type || item.reportType || "lost").toLowerCase();
      const isLost = itemType === "lost";
      const locId = item.campusLocation || item.location?.campusZone || "other";
      const campusLoc =
        CAMPUS_LOCATIONS.find(
          (l) => l.id === locId || l.name.toLowerCase().includes(locId.toLowerCase())
        ) || CAMPUS_LOCATIONS[CAMPUS_LOCATIONS.length - 1];

      const baseLat = campusLoc.lat || SYLHET_METRO_CENTER[0];
      const baseLng = campusLoc.lng || SYLHET_METRO_CENTER[1];

      const locTotal = itemsPerLocation[campusLoc.id] || 1;
      const count = locationCounts[campusLoc.id] || 0;
      locationCounts[campusLoc.id] = count + 1;

      const angle = locTotal > 1 ? (2 * Math.PI * count) / locTotal - Math.PI / 2 : 0;
      const radius = locTotal > 1 ? 0.00105 : 0;
      const itemLat = baseLat + radius * Math.cos(angle);
      const itemLng = baseLng + radius * Math.sin(angle);
      validPoints.push([itemLat, itemLng]);

      const itemId = String(item._id || item.id);
      const customIcon = createMarkerIcon(L, isLost, false);

      const rawUrl =
        (item.imageUrls && item.imageUrls[0]) ||
        (item.images && item.images[0]?.previewUrl) ||
        null;
      const imageUrl = resolveImageUrl(rawUrl);

      const safeTitle = escapeHtml(cleanTitle(item.title));
      const safeId = escapeHtml(itemId);
      const safeLoc = escapeHtml(campusLoc.name.split(" (")[0]);
      const safeSpecific = item.specificLocation ? escapeHtml(item.specificLocation) : "";
      const safeCategory = escapeHtml(item.category?.replace("_", " ") || "Belonging");
      const statusLabel = isLost ? "Lost" : "Found";

      const imageHtml = imageUrl
        ? `<div style="width: 100%; height: 98px; overflow: hidden; border-radius: 8px; margin-bottom: 10px; background: #F1F5F9;">
             <img src="${escapeHtml(imageUrl)}" alt="${safeTitle}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
           </div>`
        : "";

      const actionBtnHtml = isLost
        ? `<button class="btn-map-matches" data-item-id="${safeId}" style="
             width: 100%;
             padding: 7px 12px;
             margin-top: 10px;
             border-radius: 8px;
             background: #0F172A;
             color: #FFFFFF;
             border: none;
             font-weight: 600;
             font-size: 11px;
             cursor: pointer;
           ">
             View AI Matches
           </button>`
        : `<button class="btn-map-claim" data-item-id="${safeId}" style="
             width: 100%;
             padding: 7px 12px;
             margin-top: 10px;
             border-radius: 8px;
             background: #059669;
             color: #FFFFFF;
             font-weight: 600;
             font-size: 11px;
             border: none;
             cursor: pointer;
           ">
             Claim Item
           </button>`;

      const popupContent = `
        <div style="font-family: inherit; width: 224px; padding: 4px; color: #0F172A;">
          ${imageHtml}
          <div style="display: flex; align-items: center; gap: 6px; font-size: 11px; margin-bottom: 4px;">
            <span style="font-weight: 600; color: ${isLost ? "#D97706" : "#059669"};">
              ${statusLabel}
            </span>
            <span style="color: #CBD5E1;">&middot;</span>
            <span style="color: #64748B; text-transform: capitalize;">
              ${safeCategory}
            </span>
          </div>
          <h4 style="font-size: 13px; font-weight: 600; color: #0F172A; margin: 0 0 6px 0; line-height: 1.35;">
            ${safeTitle}
          </h4>
          <div style="font-size: 11px; color: #475569; border-top: 1px solid #E2E8F0; padding-top: 6px;">
            <div style="font-weight: 500; color: #0F172A;">${safeLoc}</div>
            ${safeSpecific ? `<div style="font-size: 10px; color: #64748B; margin-top: 1px;">${safeSpecific}</div>` : ""}
          </div>
          ${actionBtnHtml}
        </div>
      `;

      const marker = L.marker([itemLat, itemLng], {
        icon: customIcon,
        zIndexOffset: 200,
      });
      marker.bindPopup(popupContent, {
        maxWidth: 244,
        className: "custom-white-popup",
      });

      marker.addTo(markersLayer);
      markersObj[itemId] = { marker, latLng: [itemLat, itemLng], isLost };
    });

    markersMapRef.current = markersObj;

    if (validPoints.length > 0) {
      try {
        const bounds = L.latLngBounds(validPoints);
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
      } catch {}
    }
  }, [items, mapReady]);

  useEffect(() => {
    Object.entries(zoneCirclesRef.current).forEach(([zoneId, circle]) => {
      const isSelected = selectedZone === zoneId;
      circle.setStyle({
        opacity: isSelected ? 0.85 : 0.28,
        fillOpacity: isSelected ? 0.12 : 0.03,
        weight: isSelected ? 2 : 1,
      });
    });

    if (!mapInstanceRef.current || !selectedZone || selectedZone === "all") return;
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === selectedZone);
    if (loc && loc.lat && loc.lng) {
      try {
        mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.8 });
      } catch {}
    }
  }, [selectedZone]);

  useEffect(() => {
    if (flyToTimerRef.current) {
      clearTimeout(flyToTimerRef.current);
      flyToTimerRef.current = null;
    }

    const L = leafletModuleRef.current;
    if (L) {
      Object.entries(markersMapRef.current).forEach(([id, entry]) => {
        const isFocused = id === focusedItemId;
        entry.marker.setIcon(createMarkerIcon(L, entry.isLost, isFocused));
        entry.marker.setZIndexOffset(isFocused ? 400 : 200);
      });
    }

    if (!focusedItemId || !mapInstanceRef.current) return;
    const itemData = markersMapRef.current[focusedItemId];
    if (itemData && mapInstanceRef.current) {
      const map = mapInstanceRef.current;
      try {
        map.flyTo(itemData.latLng, 16, { duration: 0.8 });
        flyToTimerRef.current = setTimeout(() => {
          if (mapInstanceRef.current && itemData.marker) {
            try {
              itemData.marker.openPopup();
            } catch {}
          }
        }, 850);
      } catch {}
    }

    return () => {
      if (flyToTimerRef.current) {
        clearTimeout(flyToTimerRef.current);
        flyToTimerRef.current = null;
      }
    };
  }, [focusedItemId]);

  const handleResetView = () => {
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 0.8 });
      } catch {}
      if (onSelectZone) onSelectZone("all");
    }
  };

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.filter((i) => (i.type || i.reportType) === "found").length;

  return (
    <div className="w-full h-full min-h-[420px] relative bg-[#F6F7F4]">
      <div ref={mapContainerRef} className="absolute inset-0 z-0" />

      <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/95 hover:bg-slate-50 text-slate-800 border border-slate-200/90 shadow-md backdrop-blur-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
          <span>Reset View</span>
        </button>
      </div>

      <div className="hidden sm:flex absolute bottom-4 left-4 z-20 items-center gap-3.5 px-3.5 py-2 rounded-xl bg-white/95 border border-slate-200/90 shadow-md backdrop-blur-md text-xs tabular-nums">
        <span className="font-semibold text-slate-900 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-emerald-600" />
          <span>Legend</span>
        </span>
        <span className="h-3 w-px bg-slate-200" aria-hidden="true" />
        <span className="flex items-center gap-1.5 text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          <span>Lost ({lostCount})</span>
        </span>
        <span className="flex items-center gap-1.5 text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
          <span>Found ({foundCount})</span>
        </span>
      </div>
    </div>
  );
}
