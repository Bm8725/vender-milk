'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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

type LngLat = { lat: number; lng: number };
type RouteInfo = { km: number; min: number; name: string; to: LngLat };

function distKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Linkul de navigare în Google Maps (deschide aplicația pe telefon)
const navUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

// Numele automatelor sunt introduse de utilizatori și ajung în HTML-ul popup-ului: le escapăm
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

const fmtDuration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${Math.max(1, min)} min`);

export default function PublicNetworkMap({ devices }: { devices: PublicDeviceItem[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const userPinRef = useRef<mapboxgl.Marker | null>(null);
  const routeReq = useRef(0); // ignoră răspunsurile vechi când apare o cerere nouă

  const [q, setQ] = useState('');
  const [city, setCity] = useState('ALL');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [gps, setGps] = useState<LngLat | null>(null);
  const [loadingGps, setLoadingGps] = useState(false);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [routeError, setRouteError] = useState(false);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  const cities = Array.from(new Set(devices.map((d) => d.city?.trim()).filter(Boolean) as string[])).sort();

  // useMemo: altfel lista e nouă la fiecare randare și markerele se refac mereu
  const list = useMemo(
    () =>
      devices
        .map((d) => ({
          ...d,
          km: gps && d.latitude != null && d.longitude != null ? distKm(gps.lat, gps.lng, Number(d.latitude), Number(d.longitude)) : null,
        }))
        .filter((d) => {
          if (city !== 'ALL' && (d.city?.trim() ?? '') !== city) return false;
          const s = q.trim().toLowerCase();
          return !s || d.publicName.toLowerCase().includes(s) || (d.city ?? '').toLowerCase().includes(s) || (d.address ?? '').toLowerCase().includes(s);
        })
        .sort((a, b) => (a.km ?? 99999) - (b.km ?? 99999)),
    [devices, gps, city, q]
  );

  /* ---------- Traseu ---------- */

  const clearRoute = () => {
    routeReq.current++;
    const map = mapRef.current;
    if (map) {
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getLayer('route-casing')) map.removeLayer('route-casing');
      if (map.getSource('route')) map.removeSource('route');
    }
    setRoute(null);
    setRouteError(false);
  };

  const drawRoute = async (from: LngLat, to: LngLat, name: string) => {
    const map = mapRef.current;
    if (!map || !token) return;
    const req = ++routeReq.current;
    setRouteError(false);

    try {
      const url =
        `https://api.mapbox.com/directions/v5/mapbox/driving/${from.lng},${from.lat};${to.lng},${to.lat}` +
        `?geometries=geojson&overview=full&access_token=${token}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('directions');
      const json = await res.json();
      if (req !== routeReq.current) return; // între timp s-a cerut alt traseu

      const r = json.routes?.[0];
      if (!r) throw new Error('no route');

      const feature: any = { type: 'Feature', properties: {}, geometry: r.geometry };
      const coords: [number, number][] = r.geometry.coordinates;

      const apply = () => {
        const src = map.getSource('route') as mapboxgl.GeoJSONSource | undefined;
        if (src) {
          src.setData(feature);
        } else {
          map.addSource('route', { type: 'geojson', data: feature });
          map.addLayer({
            id: 'route-casing',
            type: 'line',
            source: 'route',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#ffffff', 'line-width': 9 },
          });
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#2563eb', 'line-width': 5 },
          });
        }
        const bounds = coords.reduce((acc, c) => acc.extend(c), new mapboxgl.LngLatBounds(coords[0], coords[0]));
        map.fitBounds(bounds, { padding: 70, maxZoom: 15 });
      };

      if (map.loaded()) apply();
      else map.once('load', apply);

      setRoute({ km: r.distance / 1000, min: Math.round(r.duration / 60), name, to });
    } catch {
      if (req === routeReq.current) {
        setRoute(null);
        setRouteError(true);
      }
    }
  };

  /* ---------- Hartă ---------- */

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
      const popup = new mapboxgl.Popup({ offset: 14 }).setHTML(
        `<div style="font-family:sans-serif;min-width:170px"><b>${esc(d.publicName)}</b><br/><small>${esc(d.city ?? '')}</small><br/><b>${price}</b> · ${st.label}<br/><a href="${navUrl(lat, lng)}" target="_blank" rel="noreferrer" style="color:#2563eb;font-weight:600;font-size:12px">Navighează GPS →</a></div>`
      );
      markersRef.current.set(d.id, new mapboxgl.Marker(el).setLngLat([lng, lat]).setPopup(popup).addTo(map));
    });

    // Fără GPS încadrăm toate automatele; cu GPS, încadrarea o face traseul
    if (!gps && pins.length > 0) {
      if (pins.length === 1) map.flyTo({ center: [Number(pins[0].longitude), Number(pins[0].latitude)], zoom: 14 });
      else map.fitBounds(bounds, { padding: 60, maxZoom: 13 });
    }
  }, [list, gps]);

  // Deschide popup-ul automatului selectat (după ce markerele au fost refăcute)
  useEffect(() => {
    if (!activeId) return;
    const m = markersRef.current.get(activeId);
    if (m && !m.getPopup()?.isOpen()) m.togglePopup();
  }, [activeId, list]);

  const findNearest = () => {
    if (!navigator.geolocation) return;
    setLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setGps({ lat, lng });
        setLoadingGps(false);
        const map = mapRef.current;
        if (!map) return;

        userPinRef.current?.remove();
        const uEl = document.createElement('div');
        uEl.style.cssText = 'width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,0.25)';
        userPinRef.current = new mapboxgl.Marker(uEl).setLngLat([lng, lat]).addTo(map);

        const nearest = devices
          .filter((d) => d.latitude != null && d.longitude != null)
          .map((d) => ({ ...d, dKm: distKm(lat, lng, Number(d.latitude), Number(d.longitude)) }))
          .sort((a, b) => a.dKm - b.dKm)[0];

        if (nearest) {
          setActiveId(nearest.id);
          // Traseu automat de la poziția ta până la cel mai apropiat automat
          drawRoute({ lat, lng }, { lat: Number(nearest.latitude), lng: Number(nearest.longitude) }, nearest.publicName);
        }
      },
      () => setLoadingGps(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs flex flex-col md:flex-row gap-3">
        <button type="button" onClick={findNearest} disabled={loadingGps} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shrink-0 cursor-pointer">
          {loadingGps ? 'Se caută GPS...' : '📍 Cel mai apropiat automat'}
        </button>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Caută oraș, stradă sau automat..." className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none" />
        <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm md:w-48">
          <option value="ALL">Toate orașele ({devices.length})</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {route && (
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-slate-800">
            <b>Traseu spre {route.name}</b>
            <span className="text-slate-600"> · {route.km.toFixed(1)} km · {fmtDuration(route.min)} cu mașina</span>
          </p>
          <div className="flex shrink-0 gap-2">
            <a
              href={navUrl(route.to.lat, route.to.lng)}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Pornește navigarea →
            </a>
            <button
              type="button"
              onClick={clearRoute}
              className="cursor-pointer rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Șterge traseul
            </button>
          </div>
        </div>
      )}
      {routeError && (
        <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Nu am putut calcula traseul acum. Încearcă din nou sau folosește „GPS →” din card.
        </p>
      )}

      <div className="grid lg:grid-cols-[360px_1fr] gap-5">
        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {list.map((d, i) => {
            const st = ST[d.status] ?? ST.OFFLINE;
            const isNear = i === 0 && d.km != null;
            return (
              <div
                key={d.id}
                onClick={() => {
                  setActiveId(d.id);
                  if (d.latitude == null || d.longitude == null) return;
                  const to = { lat: Number(d.latitude), lng: Number(d.longitude) };
                  if (gps) {
                    // Cunoaștem poziția ta: arătăm traseul până la automatul ales
                    drawRoute(gps, to, d.publicName);
                  } else {
                    mapRef.current?.flyTo({ center: [to.lng, to.lat], zoom: 15 });
                  }
                }}
                className={`rounded-2xl border p-4 cursor-pointer transition ${activeId === d.id ? 'border-blue-500 bg-blue-50/40' : isNear ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200 bg-white hover:border-blue-300'}`}
              >
                {isNear && <span className="inline-block mb-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">Cel mai aproape · {d.km!.toFixed(1)} km</span>}
                <div className="flex justify-between items-start gap-2">
                  <p className="font-bold text-sm text-slate-900">{d.publicName}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{d.city ?? 'România'}{d.address ? ` · ${d.address}` : ''}{!isNear && d.km != null ? ` · ${d.km.toFixed(1)} km` : ''}</p>
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
                  <b className="text-slate-900">{d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON/L` : 'Preț la aparat'}</b>
                  {d.latitude != null && d.longitude != null && (
                    <a href={navUrl(Number(d.latitude), Number(d.longitude))} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="font-semibold text-blue-600 hover:underline">
                      GPS →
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