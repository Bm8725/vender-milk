/**
 * src/components/site/Reveal.tsx
 * Face elementul să apară cu animație când ajunge în ecran, la derulare.
 * Conținutul e vizibil dacă JavaScript nu rulează (nu e ascuns din start).
 */
'use client';

import { useEffect, useRef } from 'react';

type Dir = 'up' | 'left' | 'right' | 'scale';

export default function Reveal({
  children,
  className = '',
  delay = 0,
  dir = 'up',
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  dir?: Dir;
  as?: React.ElementType;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // ce se vede deja la încărcare nu se mai animă
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92 && r.bottom > 0) return;

    el.dataset.reveal = 'pending';
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.reveal = 'in';
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-dir={dir}
      className={className}
      style={{ '--d': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}