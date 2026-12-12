'use client';

import { useEffect, useRef } from 'react';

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
  const mapRef = useRef<HTMLDivElement>(null);
  const validDevices = devices.filter((d) => d.latitude != null && d.longitude != null);

  useEffect(() => {
    if (!mapRef.current || validDevices.length === 0) return;

    let mapInstance: any = null;

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com';
      document.head.appendChild(link);
    }

    const initMap = () => {
      const L = (window as any).L;
      if (!L || !mapRef.current) return;

      if ((mapRef.current as any)._leaflet_id) {
        (mapRef.current as any)._leaflet_id = null;
      }

      const map = L.map(mapRef.current).setView([45.9432, 24.9668], 7);
      mapInstance = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      const bounds: [number, number][] = [];

      validDevices.forEach((d) => {
        const lat = Number(d.latitude);
        const lng = Number(d.longitude);
        bounds.push([lat, lng]);

        const color = STATUS_COLOR[d.status] ?? '#3b82f6';
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
          iconSize: new Array(18, 18),
          iconAnchor: new Array(9, 9),
        });

        const temp = d.currentTempC != null ? `${d.currentTempC.toFixed(1)} °C` : '—';
        const lvl = d.currentLevelL != null ? `${Math.round(d.currentLevelL)} / ${d.tankCapacityL} L` : '—';

        L.marker([lat, lng], { icon })
          .addTo(map)
          .bindPopup(
            `<div style="min-width:160px;font-family:sans-serif">
              <strong style="font-size:13px">${d.publicName}</strong><br/>
              <span style="color:#64748b;font-size:11px">${d.serialNumber}${d.city ? ` · ${d.city}` : ''}</span><br/>
              <div style="margin-top:6px;font-size:12px">Temp: <b>${temp}</b> · Lapte: <b>${lvl}</b></div>
              <a href="/cont/automate/${d.id}" style="display:inline-block;margin-top:6px;color:#2563eb;font-weight:600;font-size:12px">Deschide detalii →</a>
            </div>`
          );
      });

      if (bounds.length === 1) {
        map.setView(bounds[0], 14);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: new Array(40, 40) });
      }
    };

    if ((window as any).L) {
      initMap();
    } else {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com';
      script.async = true;
      script.onload = initMap;
      document.body.appendChild(script);
    }

    return () => {
      if (mapInstance) mapInstance.remove();
    };
  }, [validDevices]);

  if (validDevices.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        Niciun automat nu are coordonate GPS completate încă. Intră pe un automat și adaugă Latitudine / Longitudine pentru a-l vedea pe hartă.
      </div>
    );
  }

  return <div ref={mapRef} className="h-[380px] w-full rounded-b-2xl z-0" />;
}
