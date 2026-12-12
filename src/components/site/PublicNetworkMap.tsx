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

const ST: Record<string, { label: string; cls: string; color: string }> = {
  ONLINE: { label: 'Disponibil', cls: 'bg-emerald-50 text-emerald-700', color: '#10b981' },
  MAINTENANCE: { label: 'Igienizare', cls: 'bg-amber-50 text-amber-700', color: '#f59e0b' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', cls: 'bg-orange-50 text-orange-700', color: '#f97316' },
  OFFLINE: { label: 'Indisponibil', cls: 'bg-slate-100 text-slate-600', color: '#64748b' },
  ALERT: { label: 'Indisponibil', cls: 'bg-red-50 text-red-700', color: '#ef4444' },
};

function distKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function PublicNetworkMap({ devices }: { devices: PublicDeviceItem[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const userPinRef = useRef<mapboxgl.Marker | null>(null);

  const [q, setQ] = useState('');
  const [city, setCity] = useState('ALL');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingGps, setLoadingGps] = useState(false);
  const [routeStats, setRouteStats] = useState<{ km: string; min: number; name: string } | null>(null);

  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const cities = Array.from(new Set(devices.map((d) => d.city?.trim()).filter(Boolean) as string[])).sort();

  const list = devices
    .map((d) => ({
      ...d,
      km: gps && d.latitude != null && d.longitude != null ? distKm(gps.lat, gps.lng, Number(d.latitude), Number(d.longitude)) : null,
    }))
    .filter((d) => {
      if (city !== 'ALL' && (d.city?.trim() ?? '') !== city) return false;
      const s = q.trim().toLowerCase();
      return !s || d.publicName.toLowerCase().includes(s) || (d.city ?? '').toLowerCase().includes(s) || (d.address ?? '').toLowerCase().includes(s);
    })
    .sort((a, b) => (a.km ?? 99999) - (b.km ?? 99999));

  const drawRoute = async (from: { lat: number; lng: number }, target: PublicDeviceItem) => {
    const map = mapRef.current;
    if (!map || !token || target.latitude == null || target.longitude == null) return;
    const toLng = Number(target.longitude);
    const toLat = Number(target.latitude);

    try {
      const url = `https://mapbox.com{from.lng},${from.lat};${toLng},${toLat}?geometries=geojson&overview=full&access_token=${token}`;
      const res = await fetch(url);
      const data = await res.json();
      const route = data.routes?.[0];
      if (!route) return;

      setRouteStats({
        km: (route.distance / 1000).toFixed(1),
        min: Math.max(1, Math.round(route.duration / 60)),
        name: target.publicName,
      });

      const geojson = { type: 'Feature' as const, properties: {}, geometry: route.geometry };
      if (map.getSource('red-route')) {
        (map.getSource('red-route') as mapboxgl.GeoJSONSource).setData(geojson);
      } else {
        map.addSource('red-route', { type: 'geojson', data: geojson });
        map.addLayer({ id: 'red-route-casing', type: 'line', source: 'red-route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 8, 'line-opacity': 0.9 } });
        map.addLayer({ id: 'red-route-line', type: 'line', source: 'red-route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#ef4444', 'line-width': 5, 'line-opacity': 0.95 } });
      }

      const bounds = new mapboxgl.LngLatBounds();
      route.geometry.coordinates.forEach((c: [number, number]) => bounds.extend(c));
      map.fitBounds(bounds, { padding: 70, maxZoom: 15 });
    } catch {}
  };

  useEffect(() => {
    if (!boxRef.current || !token) return;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({ container: boxRef.current, style: 'mapbox://styles/mapbox/streets-v12', center: [24.9668, 45.9432], zoom: 6.4 });
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; markersRef.current.clear(); };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    const pins = list.filter((d) => d.latitude != null && d.longitude != null);
    const bounds = new mapboxgl.LngLatBounds();

    pins.forEach((d) => {
      const lng = Number(d.longitude);
      const lat = Number(d.latitude);
      bounds.extend([lng, lat]);
      const st = ST[d.status] ?? ST.OFFLINE;
      const el = document.createElement('div');
      el.style.cssText = `width:22px;height:22px;border-radius:9999px;background:${st.color};border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);cursor:pointer`;
      const price = d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON/L` : 'Preț la aparat';
      const nav = `https://google.com{lat},${lng}`;
      const popup = new mapboxgl.Popup({ offset: 14 }).setHTML(
        `<div style="font-family:sans-serif;min-width:175px"><b>${d.publicName}</b><br/><small>${d.city ?? ''}</small><br/><b>${price}</b> · ${st.label}<br/><a href="${nav}" target="_blank" style="color:#2563eb;font-weight:600;font-size:12px">Deschide în Google Maps →</a></div>`
      );
      markersRef.current.set(d.id, new mapboxgl.Marker(el).setLngLat([lng, lat]).setPopup(popup).addTo(map));
    });

    if (!gps && pins.length > 0) {
      if (pins.length === 1) map.flyTo({ center: [Number(pins[0].longitude), Number(pins[0].latitude)], zoom: 14 });
      else map.fitBounds(bounds, { padding: 60, maxZoom: 13 });
    }
  }, [list, gps]);

  const findNearest = () => {
    if (!navigator.geolocation) return;
    setLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setGps(current);
        setLoadingGps(false);
        const map = mapRef.current;
        if (!map) return;

        userPinRef.current?.remove();
        const uEl = document.createElement('div');
        uEl.style.cssText = 'width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,0.25)';
        userPinRef.current = new mapboxgl.Marker(uEl).setLngLat([current.lng, current.lat]).addTo(map);

        const nearest = devices
          .filter((d) => d.latitude != null && d.longitude != null)
          .map((d) => ({ ...d, dKm: distKm(current.lat, current.lng, Number(d.latitude), Number(d.longitude)) }))
          .sort((a, b) => a.dKm - b.dKm)[0];

        if (nearest) {
          setActiveId(nearest.id);
          markersRef.current.get(nearest.id)?.togglePopup();
          drawRoute(current, nearest);
        }
      },
      () => setLoadingGps(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <button type="button" onClick={findNearest} disabled={loadingGps} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shrink-0 cursor-pointer">
            {loadingGps ? 'Se caută GPS...' : '📍 Traseu către cel mai apropiat automat'}
          </button>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Caută oraș, stradă sau automat..." className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none" />
          <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm md:w-48">
            <option value="ALL">Toate orașele ({devices.length})</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {routeStats && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-xs text-red-900">
            <span>Traseu activ către <b>{routeStats.name}</b>: <b>{routeStats.km} km</b> (~{routeStats.min} min cu mașina)</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700"><span className="h-1.5 w-5 rounded-full bg-red-500 inline-block" /> Linie traseu pe hartă</span>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[360px_1fr] gap-5">
        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {list.map((d, i) => {
            const st = ST[d.status] ?? ST.OFFLINE;
            const isNear = i === 0 && d.km != null;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <button type="button" onClick={findNearest} disabled={loadingGps} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shrink-0 cursor-pointer">
            {loadingGps ? 'Se caută GPS...' : '📍 Traseu către cel mai apropiat automat'}
          </button>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Caută oraș, stradă sau automat..." className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none" />
          <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm md:w-48">
            <option value="ALL">Toate orașele ({devices.length})</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {routeStats && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-xs text-red-900">
            <span>Traseu activ către <b>{routeStats.name}</b>: <b>{routeStats.km} km</b> (~{routeStats.min} min)</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700"><span className="h-1.5 w-5 rounded-full bg-red-500 inline-block" /> Linie roșie pe hartă</span>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[360px_1fr] gap-5">
        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {list.map((d, i) => {
            const st = ST[d.status] ?? ST.OFFLINE;
            const isNear = i === 0 && d.km != null;
            const gmaps = d.latitude != null && d.longitude != null
              ? 'https://google.com' + `${d.latitude},${d.longitude}`
              : null;

            return (
              <div
                key={d.id}
                onClick={() => {
                  setActiveId(d.id);
                  if (gps) drawRoute(gps, d);
                  else if (mapRef.current && d.latitude != null && d.longitude != null) mapRef.current.flyTo({ center: [Number(d.longitude), Number(d.latitude)], zoom: 15 });
                  markersRef.current.get(d.id)?.togglePopup();
                }}
                className={`rounded-2xl border p-4 cursor-pointer transition ${activeId === d.id ? 'border-red-500 bg-red-50/25 shadow-xs' : isNear ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200 bg-white hover:border-blue-300'}`}
              >
                {isNear && <span className="inline-block mb-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">Cel mai aproape · {d.km!.toFixed(1)} km</span>}
                <div className="flex justify-between items-start gap-2">
                  <p className="font-bold text-sm text-slate-900">{d.publicName}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{d.city ?? 'România'}{d.address ? ` · ${d.address}` : ''}{!isNear && d.km != null ? ` · ${d.km.toFixed(1)} km` : ''}</p>
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
                  <b className="text-slate-900">{d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON/L` : 'Preț la aparat'}</b>
                  {gmaps && (
                    <a href={gmaps} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="font-semibold text-blue-600 hover:underline">
                      Google Maps →
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div ref={boxRef} className="h-[500px] w-full rounded-3xl border border-slate-200 bg-white overflow-hidden" />
      </div>
    </div>
  );
}
