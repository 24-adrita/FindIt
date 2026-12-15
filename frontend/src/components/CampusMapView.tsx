"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type {
  Map as LeafletMap,
  LayerGroup as LeafletLayerGroup,
  Circle as LeafletCircle,
  PopupEvent,
} from "leaflet";
import { StoredItemReport, CAMPUS_LOCATIONS } from "../types/item";
import { resolveImageUrl } from "../services/api";
import { attachStreetMapLayer } from "../lib/streetMapLayer";
import { MapPin, Layers } from "lucide-react";

interface CampusMapViewProps {
  items: StoredItemReport[];
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
}

const SYLHET_METRO_CENTER: [number, number] = [24.8960, 91.9050];

const emptySubscribe = () => () => {};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export default function CampusMapView({
  items,
  onFindMatches,
  onClaimItem,
}: CampusMapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletModuleRef = useRef<typeof import("leaflet") | null>(null);
  const zoneCirclesRef = useRef<Record<string, LeafletCircle>>({});

  const itemsRef = useRef(items);
  const onFindMatchesRef = useRef(onFindMatches);
  const onClaimItemRef = useRef(onClaimItem);
  useEffect(() => {
    itemsRef.current = items;
    onFindMatchesRef.current = onFindMatches;
    onClaimItemRef.current = onClaimItem;
  }, [items, onFindMatches, onClaimItem]);

  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [mapReady, setMapReady] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!mounted || !mapContainerRef.current) return;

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
      });

      mapInstanceRef.current = map;
      leafletModuleRef.current = L;

      void attachStreetMapLayer(
        L,
        map,
        () => isSubscribed && mapInstanceRef.current === map,
        "FindIt Sylhet"
      );

      const zoneCircles: Record<string, LeafletCircle> = {};

      CAMPUS_LOCATIONS.forEach((loc) => {
        if (!loc.lat || !loc.lng || loc.id === "other") return;

        const buildingCircle = L.circle([loc.lat, loc.lng], {
          color: "#059669",
          opacity: 0.28,
          fillColor: "#10B981",
          fillOpacity: 0.03,
          radius: 165,
          weight: 1,
          dashArray: "4, 4",
        }).addTo(map);

        buildingCircle.bindTooltip(
          `<div style="font-family:inherit;font-size:11px;line-height:1.35;"><div style="font-weight:600;color:#0F172A;">${escapeHtml(loc.name)}</div><div style="font-size:10px;color:#059669;margin-top:1px;">${escapeHtml(loc.zone)}</div></div>`,
          {
            permanent: false,
            direction: "top",
            offset: [0, -6],
            className: "custom-leaflet-tooltip",
          }
        );

        const hubAnchorIcon = L.divIcon({
          className: "sylhet-hub-anchor",
          html: `<div style="width:10px;height:10px;border-radius:9999px;background:#FFFFFF;border:2px solid #059669;box-shadow:0 1px 4px rgba(15,23,42,0.22);cursor:pointer;"></div>`,
          iconSize: [10, 10],
          iconAnchor: [5, 5],
        });

        const hubMarker = L.marker([loc.lat, loc.lng], {
          icon: hubAnchorIcon,
          zIndexOffset: -100,
        }).addTo(map);

        hubMarker.bindTooltip(
          `<div style="font-family:inherit;font-size:11px;line-height:1.35;"><div style="font-weight:600;color:#0F172A;">${escapeHtml(loc.name)}</div><div style="font-size:10px;color:#059669;margin-top:1px;">${escapeHtml(loc.zone)}</div></div>`,
          {
            permanent: false,
            direction: "top",
            offset: [0, -6],
            className: "custom-leaflet-tooltip",
          }
        );

        hubMarker.on("click", () => {
          setSelectedBuilding(loc.id);
          map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.9 });
        });

        zoneCircles[loc.id] = buildingCircle;
      });

      zoneCirclesRef.current = zoneCircles;

      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;

      map.on("popupopen", (e: PopupEvent) => {
        const popupEl = e.popup.getElement();
        if (!popupEl) return;

        const matchBtn = popupEl.querySelector(".btn-find-matches");
        if (matchBtn) {
          matchBtn.addEventListener("click", () => {
            const itemId = matchBtn.getAttribute("data-item-id");
            const target = itemsRef.current.find((i) => (i._id || i.id) === itemId);
            if (target && onFindMatchesRef.current) {
              onFindMatchesRef.current(target);
            }
          });
        }

        const claimBtn = popupEl.querySelector(".btn-claim-item");
        if (claimBtn) {
          claimBtn.addEventListener("click", () => {
            const itemId = claimBtn.getAttribute("data-item-id");
            const target = itemsRef.current.find((i) => (i._id || i.id) === itemId);
            if (target && onClaimItemRef.current) {
              onClaimItemRef.current(target);
            }
          });
        }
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
      setMapReady(false);
    };
  }, [mounted]);

  useEffect(() => {
    Object.entries(zoneCirclesRef.current).forEach(([zoneId, circle]) => {
      const isSelected = selectedBuilding === zoneId;
      circle.setStyle({
        opacity: isSelected ? 0.85 : 0.28,
        fillOpacity: isSelected ? 0.12 : 0.03,
        weight: isSelected ? 2 : 1,
      });
    });
  }, [selectedBuilding]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current || !leafletModuleRef.current)
      return;

    const L = leafletModuleRef.current;
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    try {
      markersLayer.clearLayers();
    } catch {}

    const locationCounts: { [key: string]: number } = {};
    const itemsPerLocation: { [key: string]: number } = {};
    const validPoints: [number, number][] = [];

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

      const markerBg = isLost ? "#F59E0B" : "#059669";
      const markerRing = isLost ? "rgba(245, 158, 11, 0.22)" : "rgba(5, 150, 105, 0.22)";
      const statusLabel = isLost ? "Lost" : "Found";

      const customIcon = L.divIcon({
        className: "custom-map-pin",
        html: `
          <div style="width:24px;height:24px;border-radius:9999px;background:${markerRing};display:flex;align-items:center;justify-content:center;cursor:pointer;">
            <div style="width:15px;height:15px;border-radius:9999px;background:${markerBg};border:2.5px solid #FFFFFF;box-shadow:0 3px 10px rgba(15,23,42,0.26);"></div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -14],
      });

      const rawUrl =
        item.imageUrls?.[0] || (item.images?.[0] ? item.images[0].previewUrl : null);
      const imageUrl = resolveImageUrl(rawUrl);

      const safeTitle = escapeHtml(item.title || "Item");
      const safeDesc = escapeHtml(item.description || "");
      const safeCategory = escapeHtml(item.category?.replace("_", " ") || "General");
      const safeLocName = escapeHtml(campusLoc.name.split(" (")[0]);
      const safeSpecific = item.specificLocation ? escapeHtml(item.specificLocation) : "";
      const safeId = escapeHtml(String(item._id || item.id));

      const imageHtml = imageUrl
        ? `<div style="width:100%;height:98px;overflow:hidden;border-radius:8px;margin-bottom:10px;background:#F1F5F9;">
             <img src="${escapeHtml(imageUrl)}" alt="${safeTitle}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none'" />
           </div>`
        : "";

      const actionBtnHtml = isLost
        ? `<button class="btn-find-matches" data-item-id="${safeId}" style="width:100%;padding:7px 12px;margin-top:10px;border-radius:8px;background:#0F172A;color:#FFFFFF;border:none;font-weight:600;font-size:11px;cursor:pointer;">
             View AI Matches
           </button>`
        : `<button class="btn-claim-item" data-item-id="${safeId}" style="width:100%;padding:7px 12px;margin-top:10px;border-radius:8px;background:#059669;color:#FFFFFF;border:none;font-weight:600;font-size:11px;cursor:pointer;">
             Claim This Item
           </button>`;

      const popupContent = `
        <div style="font-family:inherit;width:224px;padding:4px;color:#0F172A;">
          ${imageHtml}
          <div style="display:flex;align-items:center;gap:6px;font-size:11px;margin-bottom:4px;">
            <span style="font-weight:600;color:${isLost ? "#D97706" : "#059669"};">
              ${statusLabel}
            </span>
            <span style="color:#CBD5E1;">&middot;</span>
            <span style="color:#64748B;text-transform:capitalize;">
              ${safeCategory}
            </span>
          </div>
          <h4 style="font-size:13px;font-weight:600;color:#0F172A;margin:0 0 4px 0;line-height:1.35;">
            ${safeTitle}
          </h4>
          <p style="font-size:11px;color:#475569;margin:0 0 8px 0;line-height:1.4;max-height:34px;overflow:hidden;">
            ${safeDesc}
          </p>
          <div style="font-size:11px;color:#475569;border-top:1px solid #E2E8F0;padding-top:6px;">
            <div style="font-weight:500;color:#0F172A;">${safeLocName}</div>
            ${safeSpecific ? `<div style="font-size:10px;color:#64748B;margin-top:1px;">${safeSpecific}</div>` : ""}
          </div>
          ${actionBtnHtml}
        </div>
      `;

      const marker = L.marker([itemLat, itemLng], {
        icon: customIcon,
        zIndexOffset: 200,
      }).addTo(markersLayer);
      marker.bindPopup(popupContent, {
        maxWidth: 244,
        className: "findit-map-popup",
      });
    });

    if (validPoints.length > 0) {
      try {
        const bounds = L.latLngBounds(validPoints);
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
      } catch {}
    }
  }, [items, mapReady]);

  const handlePanToBuilding = (buildingId: string) => {
    setSelectedBuilding(buildingId);
    if (!mapInstanceRef.current) return;

    if (buildingId === "all") {
      mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 1.0 });
    } else {
      const loc = CAMPUS_LOCATIONS.find((l) => l.id === buildingId);
      if (loc && loc.lat && loc.lng) {
        mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 1.0 });
      }
    }
  };

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.filter((i) => (i.type || i.reportType) === "found").length;

  return (
    <div className="w-full bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden flex flex-col">
      <div className="p-4 bg-[#161B18] border-b border-[#252E27] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-lg bg-[#101311] border border-[#252E27] text-[#45B58A]">
            <MapPin className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F3F4EF]">
              Sylhet Metropolitan &amp; Campus Map
            </h3>
            <p className="text-xs text-[#9AA49C]">
              Interactive map of lost and found reports across Sylhet
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#9AA49C] hidden sm:inline">Jump to hub:</span>
          <select
            value={selectedBuilding}
            onChange={(e) => handlePanToBuilding(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#252E27] bg-[#101311] text-[#F3F4EF] text-xs linear-input-focus cursor-pointer"
          >
            <option value="all">Full Sylhet &amp; Campus View</option>
            {CAMPUS_LOCATIONS.filter((l) => l.id !== "other").map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="relative w-full h-[460px] sm:h-[520px] bg-[#F6F7F4]">
        {!mounted ? (
          <div className="w-full h-full flex items-center justify-center text-slate-600 text-sm">
            Loading interactive Sylhet map...
          </div>
        ) : (
          <div ref={mapContainerRef} className="absolute inset-0 z-0" />
        )}

        <div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-200/90 shadow-md flex flex-wrap items-center gap-3.5 text-xs tabular-nums">
          <span className="font-semibold text-slate-900 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            Legend
          </span>
          <span className="h-3 w-px bg-slate-200" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span className="text-slate-700">Lost ({lostCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            <span className="text-slate-700">Found ({foundCount})</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-2.5 bg-[#121614] border-t border-[#252E27] flex items-center justify-between text-xs text-[#9AA49C]">
        <span>Sylhet coverage: Amberkhana, Zindabazar, Surma Riverfront, Bateshwar</span>
        <span className="font-medium text-[#F3F4EF] tabular-nums">
          {items.length} Mapped Reports
        </span>
      </div>
    </div>
  );
}
