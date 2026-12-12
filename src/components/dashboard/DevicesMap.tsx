'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';

export type MapDevice = {
  id: string;
  publicName: string;
  serialNumber: string;
  city: string | null;
  status: string;
  latitude: number | null;
  longitude: number | null;
  currentTempC: number | null;
  currentLevelL: number | null;
  tankCapacityL: number;
};

const STATUS_COLOR: Record<string, string> = {
  ONLINE: '#10b981',
  ALERT: '#ef4444',
  OUT_OF_STOCK: '#ef4444',
  MAINTENANCE: '#f59e0b',
  OFFLINE: '#64748b',
};

function buildPopupHtml(d: MapDevice) {
  const temp = d.currentTempC != null ? `${d.currentTempC.toFixed(1)} °C` : '—';
  const lvl = d.currentLevelL != null ? `${Math.round(d.currentLevelL)} / ${d.tankCapacityL} L` : '—';
  return `
    <div style="min-width:180px;font-family:system-ui,sans-serif;padding:2px">
      <div style="font-weight:700;font-size:13px;color:#0f172a">${d.publicName}</div>
      <div style="font-size:11px;color:#64748b;margin-top:1px">${d.serialNumber}${d.city ? ` · ${d.city}` : ''}</div>
      <div style="margin-top:8px;padding-top:6px;border-top:1px solid #f1f5f9;font-size:12px;color:#334155">
        Temp: <b>${temp}</b> · Lapte: <b>${lvl}</b>
      </div>
      <a href="/cont/automate/${d.id}" style="display:inline-block;margin-top:8px;color:#2563eb;font-weight:600;font-size:12px;text-decoration:none">
        Gestionează automatul →
      </a>
    </div>
  `;
}

export default function DevicesMap({ devices }: { devices: MapDevice[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: mapboxgl.Marker; el: HTMLDivElement; popup: mapboxgl.Popup }>>(new Map());
  const [liveDevices, setLiveDevices] = useState<MapDevice[]>(devices);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  // 1. Inițializează harta O SINGURĂ DATĂ
  useEffect(() => {
    if (!containerRef.current || !token || mapRef.current) return;

    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [24.9668, 45.9432],
      zoom: 6.5,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    mapRef.current = map;

    const initialValid = devices.filter((d) => d.latitude != null && d.longitude != null);
    if (initialValid.length === 1) {
      map.setCenter([Number(initialValid[0].longitude), Number(initialValid[0].latitude)]);
      map.setZoom(14);
    } else if (initialValid.length > 1) {
      const bounds = new mapboxgl.LngLatBounds();
      initialValid.forEach((d) => bounds.extend([Number(d.longitude), Number(d.latitude)]));
      map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // 2. Polling silențios în fundal la 10 secunde (fără page refresh)
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/admin/devices-live', { cache: 'no-store' });
        if (res.ok) {
          const fresh: MapDevice[] = await res.json();
          setLiveDevices(fresh);
        }
      } catch {
        // Ignoră erorile temporare de rețea
      }
    }, 10000);

    return () => clearInterval(timer);
  }, []);

  // 3. Actualizează pin-urile existent pe hartă fără a mișca zoom-ul
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const valid = liveDevices.filter((d) => d.latitude != null && d.longitude != null);
    const activeIds = new Set(valid.map((d) => d.id));

    markersRef.current.forEach((entry, id) => {
      if (!activeIds.has(id)) {
        entry.marker.remove();
        markersRef.current.delete(id);
      }
    });

    valid.forEach((d) => {
      const lng = Number(d.longitude);
      const lat = Number(d.latitude);
      const color = STATUS_COLOR[d.status] ?? '#2563eb';
      const existing = markersRef.current.get(d.id);

      if (existing) {
        existing.marker.setLngLat([lng, lat]);
        existing.el.style.backgroundColor = color;
        existing.popup.setHTML(buildPopupHtml(d));
      } else {
        const el = document.createElement('div');
        el.style.width = '20px';
        el.style.height = '20px';
        el.style.borderRadius = '9999px';
        el.style.backgroundColor = color;
        el.style.border = '3px solid #ffffff';
        el.style.boxShadow = '0 3px 10px rgba(0,0,0,0.3)';
        el.style.cursor = 'pointer';

        const popup = new mapboxgl.Popup({ offset: 14 }).setHTML(buildPopupHtml(d));
        const marker = new mapboxgl.Marker(el).setLngLat([lng, lat]).setPopup(popup).addTo(map);
        markersRef.current.set(d.id, { marker, el, popup });
      }
    });
  }, [liveDevices]);

  if (!token) {
    return (
      <div className="p-6 text-center text-sm text-amber-700 bg-amber-50 rounded-b-2xl">
        Adaugă <b>NEXT_PUBLIC_MAPBOX_TOKEN</b> în variabilele de mediu pentru a afișa harta.
      </div>
    );
  }

  return <div ref={containerRef} className="h-[420px] w-full rounded-b-2xl" />;
}
