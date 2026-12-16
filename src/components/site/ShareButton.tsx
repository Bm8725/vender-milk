'use client';

/**
 * src/components/site/ShareButton.tsx
 * Buton „Distribuie”: pe telefon deschide meniul de partajare al sistemului,
 * pe desktop un meniu mic cu WhatsApp, Facebook, LinkedIn, e-mail și copiere link.
 */
import { useEffect, useRef, useState } from 'react';

export default function ShareButton({ title, text }: { title: string; text?: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Linkul curat al paginii, fără parametri de tip ?adaugat=1
  useEffect(() => {
    setUrl(window.location.origin + window.location.pathname);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function onClick() {
    const mobile = /Mobi|Android/i.test(navigator.userAgent);
    if (mobile && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return; // a închis meniul sistemului
      }
    }
    setOpen((o) => !o);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard indisponibil: utilizatorul poate copia din bara de adrese */
    }
  }

  const enc = encodeURIComponent;
  const items: [string, string][] = [
    ['WhatsApp', `https://wa.me/?text=${enc(`${title} ${url}`)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`],
    ['E-mail', `mailto:?subject=${enc(title)}&body=${enc(`${text ? `${text}\n` : ''}${url}`)}`],
  ];

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        Distribuie
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg">
          {items.map(([label, href]) => (
            <a
              key={label}
              role="menuitem"
              href={href}
              target={label === 'E-mail' ? undefined : '_blank'}
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="block px-3.5 py-2 text-slate-700 hover:bg-slate-50"
            >
              {label}
            </a>
          ))}
          <button type="button" role="menuitem" onClick={copy} className="block w-full border-t border-slate-100 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50">
            {copied ? 'Link copiat ✓' : 'Copiază linkul'}
          </button>
        </div>
      )}
    </div>
  );
}