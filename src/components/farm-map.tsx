"use client";
import { useEffect, useRef } from "react";
import type * as L from "leaflet";

export interface MapZone {
  id: string;
  name: string;
  polygon: [number, number][];
  color: string;
  label?: string;
  dashed?: boolean;
}

interface Props {
  center: [number, number];
  boundary?: [number, number][];
  zones?: MapZone[];
  selectedId?: string | null;
  onZoneClick?: (id: string) => void;
  onMapClick?: (latlng: [number, number]) => void;
  draft?: [number, number][];
  height?: number | string;
  zoom?: number;
  interactive?: boolean;
  fitKey?: string;
}

/** Leaflet satellite map with zone polygons coloured by status. */
export default function FarmMap({ center, boundary, zones = [], selectedId, onZoneClick, onMapClick, draft, height = 420, zoom = 17, interactive = true, fitKey }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const lib = useRef<typeof L | null>(null);
  const clickRef = useRef(onMapClick);
  const zoneClickRef = useRef(onZoneClick);
  useEffect(() => {
    clickRef.current = onMapClick;
    zoneClickRef.current = onZoneClick;
  });
  const fitted = useRef<string | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const roRef = useRef<ResizeObserver | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const Lm = (await import("leaflet")).default;
      if (cancelled || !el.current || map.current) return;
      lib.current = Lm;
      const m = Lm.map(el.current, { center, zoom, zoomControl: interactive, attributionControl: true, scrollWheelZoom: interactive, dragging: interactive, doubleClickZoom: interactive && !clickRef.current });
      Lm.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        attribution: "Imagery © Esri, Maxar, Earthstar Geographics | © OpenStreetMap contributors",
      }).addTo(m);
      m.on("click", (e: L.LeafletMouseEvent) => clickRef.current?.([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]));
      layer.current = Lm.layerGroup().addTo(m);
      map.current = m;
      // Containers can resize after mount (skeletons, grids); keep Leaflet in sync and refit once sized.
      const ro = new ResizeObserver(() => {
        m.invalidateSize();
        if (fitted.current === "pending") {
          fitted.current = null;
          drawRef.current();
        }
      });
      ro.observe(el.current);
      roRef.current = ro;
      drawRef.current();
    })();
    return () => {
      cancelled = true;
      roRef.current?.disconnect();
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = () => {
    const Lm = lib.current, m = map.current, g = layer.current;
    if (!Lm || !m || !g) return;
    g.clearLayers();
    const all: [number, number][] = [];
    if (boundary?.length) {
      Lm.polygon(boundary, { color: "#a3e635", weight: 2, fill: false, dashArray: "6 6" }).addTo(g);
      all.push(...boundary);
    }
    for (const z of zones) {
      const sel = z.id === selectedId;
      const poly = Lm.polygon(z.polygon, { color: sel ? "#ffffff" : z.color, weight: sel ? 3 : 1.5, fillColor: z.color, fillOpacity: sel ? 0.55 : 0.4, dashArray: z.dashed ? "4 4" : undefined });
      poly.on("click", (e) => {
        Lm.DomEvent.stopPropagation(e);
        zoneClickRef.current?.(z.id);
      });
      poly.bindTooltip(`<b>${z.name}</b>${z.label ? "<br/>" + z.label : ""}`, { sticky: true });
      poly.addTo(g);
      all.push(...z.polygon);
    }
    if (draft?.length) {
      Lm.polyline(draft.length > 2 ? [...draft, draft[0]] : draft, { color: "#a3e635", weight: 2 }).addTo(g);
      draft.forEach((p) => Lm.circleMarker(p, { radius: 5, color: "#143d29", fillColor: "#a3e635", fillOpacity: 1, weight: 2 }).addTo(g));
    }
    const key = fitKey ?? JSON.stringify(boundary ?? zones.map((z) => z.id));
    if (all.length >= 3 && fitted.current !== key) {
      const size = m.getSize();
      if (size.x < 50 || size.y < 50) {
        fitted.current = "pending";
        return;
      }
      m.fitBounds(Lm.latLngBounds(all), { padding: [24, 24], maxZoom: 18, animate: false });
      fitted.current = key;
    }
  };

  useEffect(() => {
    drawRef.current = draw;
    draw();
  });

  useEffect(() => {
    if (map.current && !boundary?.length && !zones.length) map.current.setView(center, zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1]]);

  return <div ref={el} style={{ height }} className="w-full rounded-2xl overflow-hidden z-0" />;
}
