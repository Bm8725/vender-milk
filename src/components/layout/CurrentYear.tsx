/**
 * src/components/layout/CurrentYear.tsx
 * Anul curent, calculat în browser (evită probleme cu cacheComponents pe server).
 */
'use client';

import { useEffect, useState } from 'react';

export default function CurrentYear() {
  const [year, setYear] = useState(2026);
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);
  return <>{year}</>;
}