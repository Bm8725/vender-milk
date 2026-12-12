'use client';

import { useEffect, useRef } from 'react';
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

export default function DevicesMap({ devices }: { devices: MapDevice[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const validDevices = devices.filter((d) => d.latitude != null && d.longitude != null);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  useEffect(() => {
    if (!containerRef.current || !token || validDevices.length === 0) return;

    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [24.9668, 45.9432],
      zoom: 6.5,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    const bounds = new mapboxgl.LngLatBounds();

    validDevices.forEach((d) => {
      const lng = Number(d.longitude);
      const lat = Number(d.latitude);
      bounds.extend([lng, lat]);

      const color = STATUS_COLOR[d.status] ?? '#2563eb';
      const el = document.createElement('div');
      el.style.width = '20px';
      el.style.height = '20px';
      el.style.borderRadius = '9999px';
      el.style.backgroundColor = color;
      el.style.border = '3px solid #ffffff';
      el.style.boxShadow = '0 3px 10px rgba(0,0,0,0.3)';
      el.style.cursor = 'pointer';

      const temp = d.currentTempC != null ? `${d.currentTempC.toFixed(1)} °C` : '—';
      const lvl = d.currentLevelL != null ? `${Math.round(d.currentLevelL)} / ${d.tankCapacityL} L` : '—';

      const popupHtml = `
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

      new mapboxgl.Marker(el)
        .setLngLat([lng, lat])
        .setPopup(new mapboxgl.Popup({ offset: 14 }).setHTML(popupHtml))
        .addTo(map);
    });

    if (validDevices.length === 1) {
      map.setCenter([Number(validDevices[0].longitude), Number(validDevices[0].latitude)]);
      map.setZoom(14);
    } else if (validDevices.length > 1) {
      map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
    }

    return () => map.remove();
  }, [validDevices, token]);

  if (!token) {
    return (
      <div className="p-6 text-center text-sm text-amber-700 bg-amber-50 rounded-b-2xl">
        Adaugă <b>NEXT_PUBLIC_MAPBOX_TOKEN</b> în variabilele de mediu (.env / Vercel) pentru a afișa harta Mapbox.
      </div>
    );
  }

  if (validDevices.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        Niciun automat nu are coordonate GPS completate încă. Intră pe un automat și adaugă Latitudine / Longitudine pentru a-l vedea pe hartă.
      </div>
    );
  }

  return <div ref={containerRef} className="h-[420px] w-full rounded-b-2xl" />;
}
