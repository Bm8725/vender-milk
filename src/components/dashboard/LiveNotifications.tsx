'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type Kind = 'order' | 'rfq' | 'alert' | 'alert-critical' | 'user';

type Item = {
  id: string;
  kind: Kind;
  title: string;
  text: string;
  href: string;
  createdAt: string;
};

const POLL_MS = 10_000;
const TOAST_MS = 8_000;
const MAX_VISIBLE = 4;

const STYLE: Record<Kind, { bar: string; chip: string; label: string }> = {
  order: { bar: 'bg-blue-600', chip: 'bg-blue-50 text-blue-700', label: 'Comandă' },
  rfq: { bar: 'bg-indigo-600', chip: 'bg-indigo-50 text-indigo-700', label: 'Ofertă' },
  alert: { bar: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700', label: 'Alertă' },
  'alert-critical': { bar: 'bg-red-600', chip: 'bg-red-50 text-red-700', label: 'Critic' },
  user: { bar: 'bg-emerald-600', chip: 'bg-emerald-50 text-emerald-700', label: 'Utilizator' },
};

function Toast({ item, onClose }: { item: Item; onClose: (id: string) => void }) {
  const [shown, setShown] = useState(false);
  const [paused, setPaused] = useState(false);
  const s = STYLE[item.kind];

  const close = useCallback(() => {
    setShown(false);
    setTimeout(() => onClose(item.id), 200);
  }, [item.id, onClose]);

  // animație de intrare
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // dispare singur, se oprește cât ții mouse-ul deasupra
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(close, TOAST_MS);
    return () => clearTimeout(t);
  }, [paused, close]);

  return (
    <div
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative flex w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg transition duration-200 ease-out sm:w-80 ${
        shown ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0'
      }`}
    >
      <span className={`w-1 shrink-0 ${s.bar}`} aria-hidden="true" />
      <Link href={item.href} onClick={close} className="min-w-0 flex-1 px-3.5 py-3 active:bg-slate-50">
        <span className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${s.chip}`}>
          {s.label}
        </span>
        <p className="mt-1 truncate text-sm font-semibold text-slate-900">{item.title}</p>
        <p className="truncate text-xs text-slate-500">{item.text}</p>
      </Link>
      <button
        type="button"
        onClick={close}
        aria-label="Închide notificarea"
        className="flex h-8 w-8 shrink-0 items-center justify-center self-start text-slate-400 transition hover:text-slate-700 active:scale-90"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}

export default function LiveNotifications() {
  const router = useRouter();
  const [toasts, setToasts] = useState<Item[]>([]);
  const since = useRef<string | null>(null);
  const seen = useRef(new Set<string>());
  const busy = useRef(false);

  const poll = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const url = `/api/admin/notifications?since=${encodeURIComponent(
        since.current ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      )}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const data: { now: string; items: Item[] } = await res.json();
      since.current = data.now;

      const fresh = data.items.filter((i) => !seen.current.has(i.id));
      if (fresh.length === 0) return;
      fresh.forEach((i) => seen.current.add(i.id));

      setToasts((prev) => [...prev, ...fresh].slice(-MAX_VISIBLE));
      router.refresh(); // actualizează insignele din meniu
    } catch {
      /* rețea indisponibilă: încercăm la următorul ciclu */
    } finally {
      busy.current = false;
    }
  }, [router]);

  useEffect(() => {
    poll();
    const timer = setInterval(() => {
      if (!document.hidden) poll();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [poll]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-4 right-4 z-[60] flex flex-col gap-2 pb-[env(safe-area-inset-bottom)] sm:right-auto lg:left-[17rem]"
    >
      {toasts.map((t) => (
        <Toast key={t.id} item={t} onClose={dismiss} />
      ))}
    </div>
  );
}