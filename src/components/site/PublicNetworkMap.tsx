'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';

export type PublicDeviceItem = {
  id: string;
  publicName: string;
  city: string | null;
  address: string | null;
  farmName: string | null;
  status: string;
  milkPricePerLiter: number | null;
  latitude: number | null;
  longitude: number | null;
};

const STATUS_INFO: Record<string, { label: string; cls: string; color: string }> = {
  ONLINE: { label: 'Disponibil', cls: 'bg-emerald-50 text-emerald-700', color: '#10b981' },
  MAINTENANCE: { label: 'Igienizare', cls: 'bg-amber-50 text-amber-700', color: '#f59e0b' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', cls: 'bg-orange-50 text-orange-700', color: '#f97316' },
  OFFLINE: { label: 'Indisponibil', cls: 'bg-slate-100 text-slate-600', color: '#64748b' },
  ALERT: { label: 'Indisponibil', cls: 'bg-red-50 text-red-700', color: '#ef4444' },
};

export default function PublicNetworkMap({ devices }: { devices: PublicDeviceItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  const filtered = devices.filter((d) => {
    const q = query.trim().toLowerCase();
    return !q || d.publicName.toLowerCase().includes(q) || (d.city ?? '').toLowerCase().includes(q) || (d.address ?? '').toLowerCase().includes(q);
  });

  useEffect(() => {
    if (!containerRef.current || !token) return;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [24.9668, 45.9432],
      zoom: 6.4,
    });
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    mapRef.current = map;

    const mappable = devices.filter((d) => d.latitude != null && d.longitude != null);
    const bounds = new mapboxgl.LngLatBounds();

    mappable.forEach((d) => {
      const lng = Number(d.longitude);
      const lat = Number(d.latitude);
      bounds.extend([lng, lat]);
      const st = STATUS_INFO[d.status] ?? STATUS_INFO.OFFLINE;

      const el = document.createElement('div');
      el.style.cssText = `width:22px;height:22px;border-radius:9999px;background:${st.color};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);cursor:pointer`;
      const price = d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON/L` : 'Preț la aparat';

      new mapboxgl.Marker(el)
        .setLngLat([lng, lat])
        .setPopup(new mapboxgl.Popup({ offset: 14 }).setHTML(`<b>${d.publicName}</b><br/><small>${d.city ?? ''}</small><br/><b>${price}</b> · ${st.label}`))
        .addTo(map);
    });

    if (mappable.length === 1) {
      map.setCenter([Number(mappable[0].longitude), Number(mappable[0].latitude)]);
      map.setZoom(14);
    } else if (mappable.length > 1) {
      map.fitBounds(bounds, { padding: 60, maxZoom: 13 });
    }

    return () => { map.remove(); mapRef.current = null; };
  }, [devices, token]);

  const flyTo = (d: PublicDeviceItem) => {
    setActiveId(d.id);
    if (mapRef.current && d.latitude != null && d.longitude != null) {
      mapRef.current.flyTo({ center: [Number(d.longitude), Number(d.latitude)], zoom: 15 });
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Caută după oraș, stradă sau nume automat..."
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-xs focus:border-blue-500 focus:outline-none"
      />
      <div className="grid lg:grid-cols-[360px_1fr] gap-6">
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {filtered.map((d) => {
            const st = STATUS_INFO[d.status] ?? STATUS_INFO.OFFLINE;
            return (
              <div
                key={d.id}
                onClick={() => flyTo(d)}
                className={`rounded-2xl border p-4 cursor-pointer transition ${activeId === d.id ? 'border-blue-500 bg-blue-50/40' : 'border-slate-200 bg-white hover:border-blue-300'}`}
              >
                <div className="flex justify-between items-start gap-2">
                  <p className="font-bold text-sm text-slate-900">{d.publicName}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{d.city ?? 'România'}{d.address ? ` · ${d.address}` : ''}</p>
                {d.farmName && <p className="text-xs text-blue-600 font-medium mt-1">Fermă: {d.farmName}</p>}
                <p className="text-xs font-bold text-slate-900 mt-3 pt-2 border-t border-slate-100">
                  {d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON / L` : 'Preț la automat'}
                </p>
              </div>
            );
          })}
        </div>
        <div ref={containerRef} className="h-[500px] w-full rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs" />
      </div>
    </div>
  );
}
