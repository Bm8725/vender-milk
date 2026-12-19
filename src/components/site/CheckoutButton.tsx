'use client';

import { useState } from 'react';
import Link from 'next/link';

export function CheckoutButton() {
  const [loading, setLoading] = useState(false);

  return (
    <Link
      href="/checkout"
      onClick={() => setLoading(true)}
      className={`mt-5 flex h-12 w-full items-center justify-center gap-2 bg-slate-900 text-sm font-semibold text-white transition-all duration-100 ease-out hover:bg-slate-800 active:scale-[0.96] active:bg-slate-700 select-none touch-manipulation ${
        loading ? 'opacity-80 pointer-events-none' : ''
      }`}
    >
      {loading ? (
        <>
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          Wait…
        </>
      ) : (
        <>
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          Checkout
        </>
      )}
    </Link>
  );
}