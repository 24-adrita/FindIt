"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Map as LeafletMap, LayerGroup as LeafletLayerGroup, PopupEvent } from "leaflet";
import {
  StoredItemReport,
  CAMPUS_LOCATIONS,
  resolveCampusLocation,
  formatItemCategory,
} from "../types/item";
import { resolveImageUrl } from "../services/api";
import { attachStreetMapLayer } from "../lib/streetMapLayer";
import { MapPin, Layers, Info } from "lucide-react";

interface CampusMapViewProps {
  items: StoredItemReport[];
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
}

const SYLHET_METRO_CENTER: [number, number] = [24.8949, 91.8687];
const emptySubscribe = () => () => {};

export default function CampusMapView({
  items,
  onFindMatches,
  onClaimItem,
}: CampusMapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);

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
          mapInstanceRef.current.closePopup();
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }

      const map = L.map(container, {
        center: SYLHET_METRO_CENTER,
        zoom: 13,
        scrollWheelZoom: true,
      });

      mapInstanceRef.current = map;
      leafletRef.current = L;

      void attachStreetMapLayer(
        L,
        map,
        () => isSubscribed && mapInstanceRef.current === map,
        "FindIt Sylhet"
      );

      CAMPUS_LOCATIONS.forEach((loc) => {
        if (!loc.lat || !loc.lng || loc.id === "other") return;

        const hubCircle = L.circle([loc.lat, loc.lng], {
          color: "#245B45",
          fillColor: "#245B45",
          fillOpacity: 0.08,
          radius: 120,
          weight: 1.5,
          dashArray: "3, 3",
        }).addTo(map);

        hubCircle.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px;">
             <b>${loc.name.split(" (")[0]}</b><br/>
             <span style="font-size: 10px; color: #245B45;">${loc.zone}</span>
           </div>`,
          { permanent: false, direction: "top", className: "custom-leaflet-tooltip" }
        );

        hubCircle.on("click", () => {
          setSelectedBuilding(loc.id);
          try {
            map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.8 });
          } catch {
            // ignore
          }
        });
      });

      markersLayerRef.current = L.layerGroup().addTo(map);
      leafletRef.current = L;
      mapInstanceRef.current = map;

      map.on("popupopen", (e: PopupEvent) => {
        const popupEl = e.popup.getElement();
        if (!popupEl) return;

        const matchBtn = popupEl.querySelector(".btn-find-matches");
        if (matchBtn) {
          matchBtn.addEventListener("click", () => {
            const itemId = matchBtn.getAttribute("data-item-id");
            const target = itemsRef.current.find((i) => (i._id || i.id) === itemId);
            if (target && onFindMatchesRef.current) onFindMatchesRef.current(target);
          });
        }

        const claimBtn = popupEl.querySelector(".btn-claim-item");
        if (claimBtn) {
          claimBtn.addEventListener("click", () => {
            const itemId = claimBtn.getAttribute("data-item-id");
            const target = itemsRef.current.find((i) => (i._id || i.id) === itemId);
            if (target && onClaimItemRef.current) onClaimItemRef.current(target);
          });
        }
      });

      setMapReady(true);
    });

    return () => {
      isSubscribed = false;
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.stop();
          mapInstanceRef.current.closePopup();
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }
      markersLayerRef.current = null;
      leafletRef.current = null;
    };
  }, [mounted]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current || !leafletRef.current) return;

    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    try {
      markersLayer.clearLayers();
    } catch {
      // ignore
    }

    const locationCounts: { [key: string]: number } = {};
    const validPoints: [number, number][] = [];

    items.forEach((item) => {
      const itemType = (item.type || item.reportType || "lost").toLowerCase();
      const isLost = itemType === "lost";
      const campusLoc = resolveCampusLocation(
        item.campusLocation || item.location?.campusZone,
        item.specificLocation || item.location?.specificLocation
      );

      const baseLat = campusLoc.lat || SYLHET_METRO_CENTER[0];
      const baseLng = campusLoc.lng || SYLHET_METRO_CENTER[1];

      const count = locationCounts[campusLoc.id] || 0;
      locationCounts[campusLoc.id] = count + 1;
      const angle = count * 1.35;
      const radius = count > 0 ? 0.00022 * Math.sqrt(count) : 0;
      const itemLat = baseLat + radius * Math.cos(angle);
      const itemLng = baseLng + radius * Math.sin(angle);
      validPoints.push([itemLat, itemLng]);

      const markerBg = isLost ? "#B89B63" : "#245B45";
      const typeLabel = isLost ? "LOST" : "FOUND";

      const customIcon = L.divIcon({
        className: "custom-map-pin",
        html: `
          <div style="position: relative; cursor: pointer;">
            <div style="
              background: ${markerBg};
              width: 30px;
              height: 30px;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 12px rgba(32, 39, 34, 0.25);
              border: 2.5px solid #FAF8F4;
            ">
              <span style="
                display: block;
                width: 9px;
                height: 9px;
                border-radius: 50%;
                background: #FAF8F4;
                transform: rotate(45deg);
              "></span>
            </div>
          </div>
        `,
        iconSize: [30, 34],
        iconAnchor: [15, 34],
        popupAnchor: [0, -34],
      });

      const rawUrl =
        (item.imageUrls && item.imageUrls[0]) ||
        (item.images && item.images[0]?.previewUrl) ||
        null;
      const imageUrl = resolveImageUrl(rawUrl);

      const imageHtml = imageUrl
        ? `<div style="width: 100%; height: 105px; overflow: hidden; border-radius: 10px; margin-bottom: 8px; background: #ECE8DE; border: 1px solid #DDD7CB;">
             <img src="${imageUrl}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
           </div>`
        : "";

      const actionBtnHtml = isLost
        ? `<button class="btn-find-matches" data-item-id="${item._id || item.id}" style="
             width: 100%; padding: 8px 12px; margin-top: 8px; border-radius: 8px;
             background: #245B45; color: #FAF8F4; border: none;
             font-weight: 600; font-size: 12px; cursor: pointer;
           ">View Matches</button>`
        : `<button class="btn-claim-item" data-item-id="${item._id || item.id}" style="
             width: 100%; padding: 8px 12px; margin-top: 8px; border-radius: 8px;
             background: #245B45; color: #FAF8F4; border: none;
             font-weight: 600; font-size: 12px; cursor: pointer;
           ">Claim Item</button>`;

      const specificSpot = item.location?.specificLocation || item.specificLocation;
      const popupContent = `
        <div style="font-family: inherit; min-width: 195px; max-width: 235px; background: #FAF8F4; color: #1E2420; padding: 4px; border-radius: 12px;">
          ${imageHtml}
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="
              background: ${isLost ? "#F9EBD2" : "#E2F0E4"};
              color: ${isLost ? "#3B2804" : "#0B2B1D"};
              font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 9999px;
            ">${typeLabel}</span>
            <span style="font-size: 10px; color: #3F4742; font-weight: 500;">${formatItemCategory(item.category)}</span>
          </div>
          <h4 style="font-size: 14px; font-weight: 600; color: #1E2420; margin: 4px 0; line-height: 1.35;">
            ${item.title.replace(/^(Found|Lost)\s*[:-]?\s*/i, "").trim()}
          </h4>
          <div style="font-size: 11px; color: #3F4742; border-top: 1px solid #DDD7CB; padding-top: 6px; margin-top: 6px; line-height: 1.4;">
            <b style="color: #1E2420;">${campusLoc.name.split(" (")[0]}</b>
            ${specificSpot ? `<br/><span style="color: #545D57;">${specificSpot}</span>` : ""}
          </div>
          ${actionBtnHtml}
        </div>
      `;

      L.marker([itemLat, itemLng], { icon: customIcon })
        .bindPopup(popupContent, { maxWidth: 245, className: "custom-light-popup" })
        .addTo(markersLayer);
    });

    if (validPoints.length > 0) {
      try {
        map.fitBounds(L.latLngBounds(validPoints), { padding: [40, 40], maxZoom: 14 });
      } catch {
        // ignore
      }
    }
  }, [items, mapReady]);

  const handlePanToBuilding = (buildingId: string) => {
    setSelectedBuilding(buildingId);
    if (!mapInstanceRef.current) return;

    try {
      if (buildingId === "all") {
        mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 0.9 });
      } else {
        const loc = CAMPUS_LOCATIONS.find((l) => l.id === buildingId);
        if (loc && loc.lat && loc.lng) {
          mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.9 });
        }
      }
    } catch {
      // ignore
    }
  };

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.filter((i) => (i.type || i.reportType) === "found").length;

  return (
    <div className="w-full bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] shadow-sm overflow-hidden flex flex-col">
      {/* Map Control Bar */}
      <div className="p-4 bg-[#F3F0EA] border-b border-[#DDD7CB] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E2F0E4] text-[#245B45] flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-title text-[14px] font-semibold text-[#1E2420]">
              Sylhet Lost &amp; Found Map
            </h3>
            <p className="text-[12px] text-[#3F4742]">
              Explore lost and found reports across Sylhet neighborhoods
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[12px]">
          <span className="text-[#3F4742] font-medium hidden sm:inline">Jump to Area:</span>
          <select
            value={selectedBuilding}
            onChange={(e) => handlePanToBuilding(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] text-[#1E2420] font-medium text-[12px] focus:border-[#245B45] focus:outline-none cursor-pointer"
          >
            <option value="all">All Sylhet Areas</option>
            {CAMPUS_LOCATIONS.filter((l) => l.id !== "other").map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name.split(" (")[0]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative w-full h-[480px] sm:h-[540px] bg-[#ECE8DE]">
        {!mounted ? (
          <div className="w-full h-full flex items-center justify-center text-[#3F4742] text-[14px]">
            Loading Sylhet map...
          </div>
        ) : (
          <div ref={mapContainerRef} className="w-full h-full z-0" />
        )}

        {/* Floating Legend Overlay */}
        <div className="absolute bottom-4 left-4 z-[400] bg-[#FAF8F4]/95 backdrop-blur-md px-3.5 py-2 rounded-full border border-[#DDD7CB] shadow-sm flex flex-wrap items-center gap-3 text-[12px]">
          <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#245B45]" /> Legend
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B89B63] inline-block" />
            <span className="font-medium text-[#3F4742] tabular-nums">Lost ({lostCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#245B45] inline-block" />
            <span className="font-medium text-[#3F4742] tabular-nums">Found ({foundCount})</span>
          </div>
        </div>

        {/* Tip Badge */}
        <div className="absolute top-4 right-4 z-[400] bg-[#FAF8F4]/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#DDD7CB] shadow-sm text-[11px] text-[#3F4742] hidden md:flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#245B45]" />
          Click any pin or hub circle to inspect items
        </div>
      </div>

      {/* Footer Info */}
      <div className="px-4 py-2.5 bg-[#F3F0EA] border-t border-[#DDD7CB] flex items-center justify-between text-[12px] text-[#3F4742]">
        <span>Sylhet Metropolitan Coverage (Zindabazar, Amberkhana, Bandarbazar, Upashahar, Bateshwar)</span>
        <span className="font-semibold text-[#1E2420] tabular-nums">
          {items.length} Reports Mapped
        </span>
      </div>
    </div>
  );
}
