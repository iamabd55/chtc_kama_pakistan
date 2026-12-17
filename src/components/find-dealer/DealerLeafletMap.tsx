"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Dealer } from "@/lib/supabase/types";
import { escapeHtml } from "./escapeHtml";

// Leaflet needs a raw colour value; this is the site blue.
const MARKER_COLOR = "#1466C4";

interface DealerLeafletMapProps {
    mapCenter: [number, number];
    dealers: Dealer[];
}

export default function DealerLeafletMap({ mapCenter, dealers }: DealerLeafletMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<any>(null);
    const layerRef = useRef<any>(null);
    const leafletRef = useRef<any>(null);

    const paintDealers = (L: any, currentDealers: Dealer[], center: [number, number]) => {
        if (!mapRef.current || !layerRef.current) return;

        layerRef.current.clearLayers();

        currentDealers.forEach((dealer) => {
            const lat = Number(dealer.lat);
            const lng = Number(dealer.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

            const marker = L.circleMarker([lat, lng], {
                radius: 7,
                color: MARKER_COLOR,
                fillColor: MARKER_COLOR,
                fillOpacity: 0.85,
            }).addTo(layerRef.current);

            marker.bindPopup(
                `<div style="font-size:14px;line-height:1.5"><strong>${escapeHtml(dealer.name)}</strong><br/>${escapeHtml(dealer.city)}, ${escapeHtml(dealer.province)}<br/>${escapeHtml(dealer.phone)}<br/><a href="/find-dealer/${encodeURIComponent(dealer.id)}">View details</a></div>`
            );
        });

        mapRef.current.setView(center, mapRef.current.getZoom(), { animate: false });
    };

    useEffect(() => {
        let cancelled = false;

        const initMap = async () => {
            if (!containerRef.current) return;

            const L = await import("leaflet");
            if (cancelled || !containerRef.current) return;

            const container = containerRef.current as any;

            // HMR can preserve DOM nodes between mounts; clear any stale Leaflet id.
            if (container._leaflet_id) {
                delete container._leaflet_id;
            }

            leafletRef.current = L;

            // Leave room for both Karachi and Punjab in the shorter mobile map.
            const initialZoom = container.clientHeight < 500 ? 5 : 6;
            mapRef.current = L.map(container, { zoomControl: true, scrollWheelZoom: false }).setView(mapCenter, initialZoom);

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            }).addTo(mapRef.current);

            // The wheel only zooms once the map is clicked, so scrolling the page never gets stuck on it.
            const map = mapRef.current;
            map.on("click focus", () => map.scrollWheelZoom.enable());
            map.on("mouseout blur", () => map.scrollWheelZoom.disable());

            layerRef.current = L.layerGroup().addTo(mapRef.current);
            paintDealers(L, dealers, mapCenter);
        };

        initMap();

        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
            layerRef.current = null;
            leafletRef.current = null;

            if (containerRef.current) {
                const container = containerRef.current as any;
                if (container._leaflet_id) {
                    delete container._leaflet_id;
                }
            }
        };
    }, []);

    useEffect(() => {
        let cancelled = false;

        const updateMap = async () => {
            if (!mapRef.current || !layerRef.current) return;

            const L = leafletRef.current ?? (await import("leaflet"));
            if (cancelled || !mapRef.current || !layerRef.current) return;

            leafletRef.current = L;
            paintDealers(L, dealers, mapCenter);
        };

        updateMap();

        return () => {
            cancelled = true;
        };
    }, [dealers, mapCenter]);

    return <div ref={containerRef} className="h-full w-full z-0" role="region" aria-label="Dealer map" />;
}
