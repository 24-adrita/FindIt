"use client";

import React, { useEffect, useRef, useState } from "react";
import type {
  Map as LeafletMap,
  Marker as LeafletMarker,
  LayerGroup as LeafletLayerGroup,
  PopupEvent,
  CircleMarker as LeafletCircleMarker,
} from "leaflet";
import { Crosshair, RotateCcw } from "lucide-react";
import {
  StoredItemReport,
  CAMPUS_LOCATIONS,
  resolveCampusLocation,
  formatItemCategory,
} from "../../types/item";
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

const SYLHET_METRO_CENTER: [number, number] = [24.8949, 91.8687];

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
  const markersMapRef = useRef<{ [key: string]: { marker: LeafletMarker; latLng: [number, number] } }>({});
  const userMarkerRef = useRef<LeafletCircleMarker | null>(null);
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
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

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
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }

      const map = L.map(container, {
        center: SYLHET_METRO_CENTER,
        zoom: 13,
        scrollWheelZoom: true,
        zoomControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      mapInstanceRef.current = map;
      leafletModuleRef.current = L;

      void attachStreetMapLayer(
        L,
        map,
        () => isSubscribed && mapInstanceRef.current === map,
        "FindIt Sylhet"
      );

      CAMPUS_LOCATIONS.forEach((loc) => {
        if (!loc.lat || !loc.lng) return;

        const zoneCircle = L.circle([loc.lat, loc.lng], {
          color: "#245B45",
          fillColor: "#245B45",
          fillOpacity: 0.07,
          radius: 120,
          weight: 1.5,
          dashArray: "3, 3",
        }).addTo(map);

        zoneCircle.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px;">
             <b style="color: #1E2420;">${loc.name.split(" (")[0]}</b><br/>
             <span style="font-size: 10px; color: #245B45;">${loc.zone} · Click to filter</span>
           </div>`,
          {
            permanent: false,
            direction: "top",
            className: "custom-leaflet-tooltip",
          }
        );

        zoneCircle.on("click", () => {
          if (onSelectZoneRef.current) {
            onSelectZoneRef.current(loc.id);
          }
          try {
            map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.7 });
          } catch {
            // ignore
          }
        });
      });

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
        } catch {
          // ignore
        }
      });

      setMapReady(true);
    });

    return () => {
      isSubscribed = false;
      if (flyToTimerRef.current) {
        clearTimeout(flyToTimerRef.current);
        flyToTimerRef.current = null;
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
      markersLayerRef.current = null;
      leafletModuleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current || !leafletModuleRef.current) return;

    const L = leafletModuleRef.current;
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    try {
      markersLayer.clearLayers();
    } catch {
      // ignore
    }

    const markersObj: { [key: string]: { marker: LeafletMarker; latLng: [number, number] } } = {};
    const validPoints: [number, number][] = [];
    const locationCounts: { [key: string]: number } = {};

    const itemsPerLocation: { [key: string]: number } = {};
    items.forEach((item) => {
      const resolved = resolveCampusLocation(
        item.campusLocation || item.location?.campusZone,
        item.specificLocation || item.location?.specificLocation
      );
      itemsPerLocation[resolved.id] = (itemsPerLocation[resolved.id] || 0) + 1;
    });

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
      const radius = count > 0 ? 0.00024 * Math.sqrt(count) : 0;
      const itemLat = baseLat + radius * Math.cos(angle);
      const itemLng = baseLng + radius * Math.sin(angle);
      validPoints.push([itemLat, itemLng]);

      const markerBg = isLost ? "#B89B63" : "#245B45";
      const typeLabel = isLost ? "LOST" : "FOUND";

      const locTotal = itemsPerLocation[campusLoc.id] || 1;
      const clusterBadgeHtml =
        locTotal > 1 && count === 0
          ? `<div style="
              position: absolute;
              top: -6px;
              right: -6px;
              background: #FAF8F4;
              color: #245B45;
              border: 1.5px solid #245B45;
              font-size: 9px;
              font-weight: 700;
              width: 17px;
              height: 17px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 2px 6px rgba(32,39,34,0.18);
            ">${locTotal}</div>`
          : "";

      const customIcon = L.divIcon({
        className: "custom-map-pin",
        html: `
          <div style="position: relative; cursor: pointer;">
            <div style="
              background: ${markerBg};
              width: 32px;
              height: 32px;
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
            ${clusterBadgeHtml}
          </div>
        `,
        iconSize: [32, 36],
        iconAnchor: [16, 36],
        popupAnchor: [0, -36],
      });

      const rawUrl =
        (item.imageUrls && item.imageUrls[0]) ||
        (item.images && item.images[0]?.previewUrl) ||
        null;
      const imageUrl = resolveImageUrl(rawUrl);

      const imageHtml = imageUrl
        ? `<div style="width: 100%; height: 110px; overflow: hidden; border-radius: 10px; margin-bottom: 8px; background: #ECE8DE; border: 1px solid #DDD7CB;">
             <img src="${imageUrl}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
           </div>`
        : "";

      const actionBtnHtml = isLost
        ? `<button class="btn-map-matches" data-item-id="${item._id || item.id}" style="
             display: flex; align-items: center; justify-content: center;
             width: 100%; padding: 8px 12px; margin-top: 8px; border-radius: 8px;
             background: #245B45; color: #FAF8F4; border: none;
             font-weight: 600; font-size: 12px; cursor: pointer;
           ">View Matches</button>`
        : `<button class="btn-map-claim" data-item-id="${item._id || item.id}" style="
             display: flex; align-items: center; justify-content: center;
             width: 100%; padding: 8px 12px; margin-top: 8px; border-radius: 8px;
             background: #245B45; color: #FAF8F4; border: none;
             font-weight: 600; font-size: 12px; cursor: pointer;
           ">Claim Item</button>`;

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
            ${cleanTitle(item.title)}
          </h4>
          <div style="font-size: 11px; color: #3F4742; border-top: 1px solid #DDD7CB; padding-top: 6px; margin-top: 6px; line-height: 1.4;">
            <b style="color: #1E2420;">${campusLoc.name.split(" (")[0]}</b>
            ${(item.location?.specificLocation || item.specificLocation) ? `<br/><span style="color: #545D57;">${item.location?.specificLocation || item.specificLocation}</span>` : ""}
          </div>
          ${actionBtnHtml}
        </div>
      `;

      const marker = L.marker([itemLat, itemLng], { icon: customIcon });
      marker.bindPopup(popupContent, {
        maxWidth: 245,
        className: "custom-light-popup",
      });

      marker.addTo(markersLayer);

      const itemId = item._id || item.id;
      markersObj[itemId] = { marker, latLng: [itemLat, itemLng] };
    });

    markersMapRef.current = markersObj;

    if (validPoints.length > 0) {
      try {
        const bounds = L.latLngBounds(validPoints);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      } catch {
        // ignore
      }
    }
  }, [items, mapReady]);

  useEffect(() => {
    if (flyToTimerRef.current) {
      clearTimeout(flyToTimerRef.current);
      flyToTimerRef.current = null;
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
            } catch {
              // ignore
            }
          }
        }, 850);
      } catch {
        // ignore
      }
    }

    return () => {
      if (flyToTimerRef.current) {
        clearTimeout(flyToTimerRef.current);
        flyToTimerRef.current = null;
      }
    };
  }, [focusedItemId]);

  useEffect(() => {
    if (!mapInstanceRef.current || !selectedZone || selectedZone === "all") return;
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === selectedZone);
    if (loc && loc.lat && loc.lng) {
      try {
        mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.8 });
      } catch {
        // ignore
      }
    }
  }, [selectedZone]);

  const handleResetView = () => {
    setLocationNotice(null);
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 0.8 });
      } catch {
        // ignore
      }
      if (onSelectZone) onSelectZone("all");
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationNotice("Location is not supported by your browser.");
      return;
    }
    setLocating(true);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        const map = mapInstanceRef.current;
        const L = leafletModuleRef.current;
        if (!map || !L) return;

        try {
          if (userMarkerRef.current) {
            userMarkerRef.current.remove();
          }
          userMarkerRef.current = L.circleMarker([latitude, longitude], {
            radius: 8,
            color: "#FAF8F4",
            weight: 2.5,
            fillColor: "#245B45",
            fillOpacity: 0.95,
          })
            .bindTooltip("Your Location", { direction: "top" })
            .addTo(map);
          map.flyTo([latitude, longitude], 15, { duration: 0.8 });
        } catch {
          // ignore
        }
      },
      () => {
        setLocating(false);
        setLocationNotice("Could not access your location. Allow location permission in browser.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="w-full h-full relative">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Bottom-left Map Controls */}
      <div className="absolute top-4 left-4 md:top-auto md:bottom-8 md:left-4 z-20 flex flex-col gap-2 items-start">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[12px] font-medium text-[#245B45] shadow-sm hover:bg-[#ECE8DE] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sylhet Center</span>
          </button>

          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[12px] font-medium text-[#1E2420] shadow-sm hover:bg-[#ECE8DE] transition cursor-pointer disabled:opacity-60"
          >
            <Crosshair className={`w-3.5 h-3.5 text-[#245B45] ${locating ? "animate-spin" : ""}`} />
            <span>{locating ? "Locating..." : "Near Me"}</span>
          </button>
        </div>

        {locationNotice && (
          <div className="px-3 py-1.5 rounded-lg text-[11px] bg-[#FAF8F4] text-[#996B1D] border border-[#DDD7CB] shadow-md max-w-xs">
            {locationNotice}
          </div>
        )}
      </div>
    </div>
  );
}
