'use client';

/**
 * src/components/dashboard/NavCloser.tsx
 * - închide meniul de pe mobil la clic pe orice link din el (inclusiv pagina curentă)
 * - îl închide la Escape, la schimbarea rutei și când ecranul devine desktop
 * - blochează derularea paginii de sub meniu cât timp e deschis
 */

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function closeNav() {
  const el = document.getElementById('admin-nav') as HTMLInputElement | null;
  if (el?.checked) el.checked = false;
  document.body.style.overflow = '';
}

export default function NavCloser() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    closeNav();
  }, [pathname, search]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.('aside a[href]');
      if (link) closeNav();
    };
    const onChange = (e: Event) => {
      const t = e.target as HTMLInputElement | null;
      if (t?.id === 'admin-nav') document.body.style.overflow = t.checked ? 'hidden' : '';
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNav();
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMq = () => {
      if (mq.matches) closeNav();
    };

    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('change', onChange);
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
      document.body.style.overflow = '';
    };
  }, []);

  return null;
}