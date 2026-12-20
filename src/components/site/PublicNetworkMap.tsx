'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type mapboxgl from 'mapbox-gl';

// CSS-ul Mapbox trebuie importat o singură dată undeva (layout sau aici):
// import 'mapbox-gl/dist/mapbox-gl.css';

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
  ONLINE: { label: 'Disponibil', cls: 'bg-emerald-50 text-emerald-800', color: '#10b981' },
  MAINTENANCE: { label: 'Igienizare', cls: 'bg-amber-50 text-amber-800', color: '#f59e0b' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', cls: 'bg-orange-50 text-orange-800', color: '#f97316' },
  OFFLINE: { label: 'Indisponibil', cls: 'bg-slate-100 text-slate-700', color: '#64748b' },
  ALERT: { label: 'Indisponibil', cls: 'bg-red-50 text-red-800', color: '#ef4444' },
};

type LngLat = { lat: number; lng: number };
type RouteInfo = { km: number; min: number; name: string; to: LngLat };
type Mapbox = typeof import('mapbox-gl').default;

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

// Aceeași ancoră ca în JSON-LD din pagina /retea
const anchorOf = (id: string) => `automat-${id.slice(0, 8)}`;

const focus =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

/* ---------- Stil hartă: alb, negru și albastru ---------- */

const MAP_STYLE = 'mapbox://styles/mapbox/light-v11';

const MAP = {
  land: '#f6f6f6',
  landuse: '#eeeeee',
  building: '#e7e7e7',
  water: '#cfe0f7',
  waterLabel: '#3b6fc4',
  boundary: '#9bb8e6', // delimitări deschise, albastru pal
  boundaryHalo: '#ffffff',
  label: '#111827',
  labelHalo: '#ffffff',
};

/** Transformă harta într-una alb-negru cu apă și delimitări albastre deschise. Orice strat lipsă e ignorat. */
function applyMonoStyle(map: mapboxgl.Map) {
  const layers = map.getStyle()?.layers ?? [];
  for (const l of layers) {
    const id = l.id;
    try {
      if (l.type === 'background') {
        map.setPaintProperty(id, 'background-color', MAP.land);
      } else if (l.type === 'fill' && /^(landuse|landcover|national-park|pitch|aeroway)/.test(id)) {
        map.setPaintProperty(id, 'fill-color', MAP.landuse);
      } else if (l.type === 'fill' && /^water/.test(id)) {
        map.setPaintProperty(id, 'fill-color', MAP.water);
      } else if (l.type === 'line' && /^waterway/.test(id)) {
        map.setPaintProperty(id, 'line-color', MAP.water);
      } else if (l.type === 'fill' && id === 'building') {
        map.setPaintProperty(id, 'fill-color', MAP.building);
      } else if (l.type === 'line' && /admin-\d-boundary-bg/.test(id)) {
        map.setPaintProperty(id, 'line-color', MAP.boundaryHalo);
      } else if (l.type === 'line' && /admin-\d-boundary/.test(id)) {
        map.setPaintProperty(id, 'line-color', MAP.boundary);
        map.setPaintProperty(id, 'line-opacity', 0.85);
      } else if (l.type === 'symbol' && /(poi-label|transit-label|natural-point-label|airport-label)/.test(id)) {
        // mai puține etichete în jur, ca locațiile noastre să iasă în evidență
        map.setLayoutProperty(id, 'visibility', 'none');
      } else if (l.type === 'symbol' && l.layout && (l.layout as Record<string, unknown>)['text-field']) {
        const isWater = /water/.test(id);
        map.setPaintProperty(id, 'text-color', isWater ? MAP.waterLabel : MAP.label);
        map.setPaintProperty(id, 'text-halo-color', MAP.labelHalo);
      }
    } catch {
      /* strat care nu acceptă proprietatea: îl lăsăm cum e */
    }
  }
}

const MAP_CSS = `
.vm-pin{position:relative;width:38px;height:48px;cursor:pointer;transform-origin:50% 100%;transition:transform .18s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 4px 5px rgba(15,23,42,.38))}
.vm-pin svg{display:block;position:relative}
.mapboxgl-marker:hover .vm-pin,.mapboxgl-marker:focus-visible .vm-pin{transform:scale(1.14)}
.mapboxgl-marker.vm-active .vm-pin{transform:scale(1.32)}
.mapboxgl-marker:focus{outline:none}
.vm-pulse{position:absolute;left:50%;bottom:-2px;width:16px;height:16px;margin-left:-8px;border-radius:9999px;animation:vm-ping 2.2s ease-out infinite}
@keyframes vm-ping{0%{transform:scale(.4);opacity:.55}100%{transform:scale(2.8);opacity:0}}
.vm-me{position:relative;width:18px;height:18px}
.vm-me-dot{position:absolute;inset:0;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.35)}
.vm-me-ring{position:absolute;inset:0;border-radius:9999px;background:#2563eb;animation:vm-ping 2s ease-out infinite}
.vm-popup .mapboxgl-popup-content{padding:12px 14px;border-radius:14px;box-shadow:0 10px 30px rgba(15,23,42,.25);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
@media (prefers-reduced-motion:reduce){.vm-pulse,.vm-me-ring{animation:none;opacity:0}.vm-pin{transition:none}}
`;

/** Marker în formă de pin: culoarea arată starea, cu o picătură de lapte albă în mijloc */
function pinHtml(color: string, pulse: boolean) {
  return (
    `<div class="vm-pin">` +
    (pulse ? `<span class="vm-pulse" style="background:${color}"></span>` : '') +
    `<svg width="38" height="48" viewBox="0 0 38 48" aria-hidden="true">` +
    `<path d="M19 2.5C10.4 2.5 3.5 9.4 3.5 18c0 11.6 15.5 27.5 15.5 27.5S34.5 29.6 34.5 18C34.5 9.4 27.6 2.5 19 2.5z" fill="${color}" stroke="#fff" stroke-width="3"/>` +
    `<circle cx="19" cy="18" r="8.5" fill="#fff"/>` +
    `<path d="M19 11.2c-2.5 3.4-4.6 5.5-4.6 8a4.6 4.6 0 0 0 9.2 0c0-2.5-2.1-4.6-4.6-8z" fill="${color}"/>` +
    `</svg></div>`
  );
}

export default function PublicNetworkMap({ devices }: { devices: PublicDeviceItem[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const libRef = useRef<Mapbox | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const userPinRef = useRef<mapboxgl.Marker | null>(null);
  const routeReq = useRef(0); // ignoră răspunsurile vechi când apare o cerere nouă

  const [q, setQ] = useState('');
  const [city, setCity] = useState('ALL');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [gps, setGps] = useState<LngLat | null>(null);
  const [loadingGps, setLoadingGps] = useState(false);
  const [gpsDenied, setGpsDenied] = useState(false);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [routeError, setRouteError] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  const cities = Array.from(new Set(devices.map((d) => d.city?.trim()).filter(Boolean) as string[])).sort((a, b) =>
    a.localeCompare(b, 'ro')
  );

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
    const lib = libRef.current;
    if (!map || !lib || !token) return;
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
            paint: { 'line-color': '#ffffff', 'line-width': 10 },
          });
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#1d4ed8', 'line-width': 5.5 },
          });
        }
        const bounds = coords.reduce((acc, c) => acc.extend(c), new lib.LngLatBounds(coords[0], coords[0]));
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

  /* ---------- Hartă (Mapbox se încarcă după hidratare, nu blochează lista) ---------- */

  useEffect(() => {
    if (!boxRef.current || !token) return;
    let cancelled = false;
    let map: mapboxgl.Map | null = null;

    (async () => {
      const lib = (await import('mapbox-gl')).default;
      if (cancelled || !boxRef.current) return;
      lib.accessToken = token;
      libRef.current = lib;
      map = new lib.Map({
        container: boxRef.current,
        style: MAP_STYLE,
        center: [24.9668, 45.9432],
        zoom: 6.4,
      });
      map.on('style.load', () => {
        if (map) applyMonoStyle(map);
      });
      map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      mapRef.current = map;
      setMapReady(true);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    const pins = list.filter((d) => d.latitude != null && d.longitude != null);
    const bounds = new lib.LngLatBounds();

    pins.forEach((d) => {
      const lng = Number(d.longitude);
      const lat = Number(d.latitude);
      bounds.extend([lng, lat]);
      const st = ST[d.status] ?? ST.OFFLINE;

      const el = document.createElement('div');
      el.innerHTML = pinHtml(st.color, d.status === 'ONLINE');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', `${d.publicName}, ${st.label}`);
      el.addEventListener('click', () => setActiveId(d.id));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      });

      const price = d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON/L` : 'Preț la aparat';
      const popup = new lib.Popup({
        className: 'vm-popup',
        closeButton: false,
        offset: {
          top: [0, 6],
          'top-left': [0, 6],
          'top-right': [0, 6],
          bottom: [0, -46],
          'bottom-left': [0, -46],
          'bottom-right': [0, -46],
          left: [14, -22],
          right: [-14, -22],
        },
      }).setHTML(
        `<div style="min-width:180px">` +
          `<div style="font-weight:700;font-size:14px;color:#0f172a">${esc(d.publicName)}</div>` +
          `<div style="font-size:12px;color:#64748b;margin-top:1px">${esc(d.city ?? '')}</div>` +
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px">` +
          `<b style="font-size:15px;color:#0f172a">${price}</b>` +
          `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:#334155"><i style="width:8px;height:8px;border-radius:9999px;background:${st.color};display:inline-block"></i>${st.label}</span>` +
          `</div>` +
          `<a href="${navUrl(lat, lng)}" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:10px;text-align:center;background:#2563eb;color:#fff;font-weight:600;font-size:12px;padding:7px 10px;border-radius:8px;text-decoration:none">Navighează</a>` +
          `</div>`
      );
      markersRef.current.set(d.id, new lib.Marker({ element: el, anchor: 'bottom' }).setLngLat([lng, lat]).setPopup(popup).addTo(map));
    });

    // Fără GPS încadrăm toate automatele; cu GPS, încadrarea o face traseul
    if (!gps && pins.length > 0) {
      if (pins.length === 1) map.flyTo({ center: [Number(pins[0].longitude), Number(pins[0].latitude)], zoom: 14 });
      else map.fitBounds(bounds, { padding: 70, maxZoom: 13 });
    }
  }, [list, gps, mapReady]);

  // Deschide popup-ul automatului selectat (după ce markerele au fost refăcute)
  useEffect(() => {
    if (!activeId) return;
    const m = markersRef.current.get(activeId);
    if (m && !m.getPopup()?.isOpen()) m.togglePopup();
  }, [activeId, list, mapReady]);

  // Marker-ul selectat se mărește și vine în față
  useEffect(() => {
    markersRef.current.forEach((m, id) => {
      const el = m.getElement();
      const on = id === activeId;
      el.classList.toggle('vm-active', on);
      el.style.zIndex = on ? '5' : '';
    });
  }, [activeId, list, mapReady]);

  const findNearest = () => {
    if (!navigator.geolocation) return;
    setLoadingGps(true);
    setGpsDenied(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setGps({ lat, lng });
        setLoadingGps(false);
        const map = mapRef.current;
        const lib = libRef.current;
        if (!map || !lib) return;

        userPinRef.current?.remove();
        const uEl = document.createElement('div');
        uEl.className = 'vm-me';
        uEl.innerHTML = '<span class="vm-me-ring"></span><span class="vm-me-dot"></span>';
        uEl.setAttribute('aria-label', 'Poziția ta');
        userPinRef.current = new lib.Marker(uEl).setLngLat([lng, lat]).addTo(map);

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
      () => {
        setLoadingGps(false);
        setGpsDenied(true);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const selectDevice = (d: (typeof list)[number]) => {
    setActiveId(d.id);
    if (d.latitude == null || d.longitude == null) return;
    const to = { lat: Number(d.latitude), lng: Number(d.longitude) };
    if (gps) {
      // Cunoaștem poziția ta: arătăm traseul până la automatul ales
      drawRoute(gps, to, d.publicName);
    } else {
      mapRef.current?.flyTo({ center: [to.lng, to.lat], zoom: 15 });
    }
  };

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: MAP_CSS }} />

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 md:flex-row">
        <button
          type="button"
          onClick={findNearest}
          disabled={loadingGps}
          className={`shrink-0 cursor-pointer rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 ${focus}`}
        >
          {loadingGps ? 'Se caută poziția...' : 'Cel mai apropiat automat'}
        </button>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          type="search"
          aria-label="Caută oraș, stradă sau automat"
          placeholder="Caută oraș, stradă sau automat"
          className="flex-1 rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30"
        />
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          aria-label="Filtrează după oraș"
          className="rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm md:w-52"
        >
          <option value="ALL">Toate orașele ({devices.length})</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {gpsDenied && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Nu am putut afla poziția ta. Permite accesul la locație în browser sau caută manual orașul.
        </p>
      )}

      {route && (
        <div className="flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-slate-800" role="status">
            <b>Traseu spre {route.name}</b>
            <span className="text-slate-600">
              , {route.km.toFixed(1)} km, {fmtDuration(route.min)} cu mașina
            </span>
          </p>
          <div className="flex shrink-0 gap-2">
            <a
              href={navUrl(route.to.lat, route.to.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className={`rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 ${focus}`}
            >
              Pornește navigarea
            </a>
            <button
              type="button"
              onClick={clearRoute}
              className={`cursor-pointer rounded-md border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 ${focus}`}
            >
              Șterge traseul
            </button>
          </div>
        </div>
      )}
      {routeError && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Nu am putut calcula traseul acum. Încearcă din nou sau folosește butonul Navighează de pe card.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        {/* Lista: se randează pe server, deci e vizibilă pentru Google înainte să se încarce harta */}
        <ul className="max-h-[500px] space-y-2.5 overflow-y-auto pr-1" aria-label="Lista automatelor">
          {list.length === 0 && (
            <li className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">
              Niciun automat nu corespunde căutării. Șterge filtrul sau alege „Toate orașele”.
            </li>
          )}
          {list.map((d, i) => {
            const st = ST[d.status] ?? ST.OFFLINE;
            const isNear = i === 0 && d.km != null;
            const isActive = activeId === d.id;
            return (
              <li
                key={d.id}
                id={anchorOf(d.id)}
                onClick={() => selectDevice(d)}
                className={`scroll-mt-24 cursor-pointer rounded-lg border p-4 transition-colors ${
                  isActive
                    ? 'border-blue-600 bg-blue-50/50'
                    : isNear
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                {isNear && (
                  <p className="mb-1.5 text-xs font-semibold text-emerald-800">Cel mai aproape, la {d.km!.toFixed(1)} km</p>
                )}
                <div className="flex items-start justify-between gap-2">
                  {/* Butonul din titlu oferă acces cu tastatura; click-ul urcă la <li> */}
                  <h3 className="text-sm font-semibold text-slate-900">
                    <button
                      type="button"
                      aria-pressed={isActive}
                      className={`cursor-pointer text-left hover:underline ${focus}`}
                    >
                      {d.publicName}
                    </button>
                  </h3>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {d.city ?? 'România'}
                  {d.address ? `, ${d.address}` : ''}
                </p>
                {!isNear && d.km != null && <p className="text-xs text-slate-500">La {d.km.toFixed(1)} km de tine</p>}
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
                  <b className="text-slate-900">
                    {d.milkPricePerLiter != null ? `${d.milkPricePerLiter.toFixed(2)} RON/L` : 'Preț la aparat'}
                  </b>
                  {d.latitude != null && d.longitude != null && (
                    <a
                      href={navUrl(Number(d.latitude), Number(d.longitude))}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Navighează la ${d.publicName} (se deschide în Google Maps)`}
                      className={`font-semibold text-blue-700 hover:underline ${focus}`}
                    >
                      Navighează
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {/* Pe mobil harta apare prima, lista sub ea */}
        <div className="h-[500px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm max-lg:order-first">
          {token ? (
            <div ref={boxRef} className="h-full w-full" role="region" aria-label="Harta automatelor" />
          ) : (
            <p className="p-6 text-sm text-slate-600">Harta nu este disponibilă momentan. Lista de automate funcționează normal.</p>
          )}
        </div>
      </div>
    </div>
  );
}