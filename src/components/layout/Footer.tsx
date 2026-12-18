/**
 * src/components/layout/Footer.tsx
 */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { brand, footerColumns, legalLinks, ctaLink } from '@/lib/brand';
import Logo from './Logo';
import CurrentYear from './CurrentYear';

export default function Footer() {
  const [openColumn, setOpenColumn] = useState<string | null>(null);

  const toggleColumn = (title: string) => {
    setOpenColumn((prev) => (prev === title ? null : title));
  };

  return (
    <footer className="relative overflow-hidden bg-black text-neutral-300">
      {/* Soft top accent */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />

      {/* CTA */}
      <div className="relative mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-950 p-6 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-sky-600/5 blur-3xl" />

          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Vrei un automat de lapte sau echipamente de răcire?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
              </p>
            </div>

            <Link
              href={ctaLink.href}
              className="group relative inline-flex w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-black transition-all duration-300 hover:bg-cyan-400 hover:shadow-[0_0_24px_-4px_rgba(34,211,238,0.45)] sm:w-auto"
            >
              <span className="relative z-10">{ctaLink.label}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Brand */}
        <div className="lg:col-span-5">
          <Link href="/" aria-label={brand.name} className="inline-block">
            <Logo variant="dark" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-400">
            {brand.description}
          </p>
          <address className="mt-6 not-italic">
            <p className="text-sm text-neutral-400">{brand.contact.address}</p>
          </address>
        </div>

        {/* Navigation */}
        <div className="lg:col-span-7">
          {/* Mobile Accordion */}
          <div className="space-y-2.5 lg:hidden">
            {footerColumns.map((col) => {
              const isOpen = openColumn === col.title;
              return (
                <div
                  key={col.title}
                  className={`overflow-hidden rounded-xl border transition-all duration-300 ${
                    isOpen
                      ? 'border-cyan-500/30 bg-neutral-900/80'
                      : 'border-neutral-800/80 bg-neutral-950/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleColumn(col.title)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="text-xs font-semibold uppercase tracking-wider text-white">
                      {col.title}
                    </span>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 ${
                        isOpen
                          ? 'rotate-180 bg-cyan-500/15 text-cyan-400'
                          : 'bg-neutral-900 text-neutral-500'
                      }`}
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2.5}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                        />
                      </svg>
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <ul className="space-y-2.5 px-4 pb-4 pt-0.5">
                        {col.links.map((l) => (
                          <li key={l.label}>
                            <Link
                              href={l.href}
                              className="group relative inline-block text-sm text-neutral-400 transition-colors hover:text-white"
                            >
                              {l.label}
                              <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-cyan-400 transition-all duration-300 group-hover:w-full" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop */}
          <div className="hidden grid-cols-2 gap-8 sm:grid-cols-3 lg:grid">
            {footerColumns.map((col) => (
              <nav key={col.title} aria-label={col.title} className="space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                  {col.title}
                </h3>
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="group relative inline-block text-sm text-neutral-400 transition-colors hover:text-white"
                      >
                        {l.label}
                        <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-cyan-400 transition-all duration-300 group-hover:w-full" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="border-t border-neutral-800/70 bg-neutral-950">
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-xs text-neutral-500 sm:px-6 lg:px-8">
          {/* Payments + Cloud */}
          <div className="flex flex-col items-start justify-between gap-5 border-b border-neutral-800/50 pb-5 md:flex-row md:items-center">
            {/* Payment methods */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 select-none">
              <span className="text-sm font-extrabold tracking-tight text-sky-400">
                viva<span className="font-normal text-neutral-400">.com</span>
              </span>

              <span className="text-sm font-black italic tracking-wider text-neutral-200">
                VISA
              </span>

              <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight text-neutral-200">
                <span className="inline-flex -space-x-1.5 opacity-90">
                  <span className="h-3 w-3 rounded-full bg-sky-400" />
                  <span className="h-3 w-3 rounded-full bg-neutral-400" />
                </span>
                mastercard
              </span>

              <span className="text-xs font-bold tracking-tight text-neutral-200">
                 Pay
              </span>

              <span className="text-xs font-bold tracking-tight text-neutral-200">
                <span className="text-sky-400">G</span> Pay
              </span>
            </div>

            {/* Cloud services with logos */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 select-none">
              <span className="text-[11px] uppercase tracking-wider text-neutral-600">
                Cloud
              </span>

              {/* Vercel */}
              <div className="flex items-center gap-1.5 text-neutral-200">
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 76 65"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
                </svg>
                <span className="text-sm font-semibold tracking-tight">Vercel</span>
              </div>

              <span className="text-neutral-700">·</span>

              {/* Neon */}
              <div className="flex items-center gap-1.5 text-neutral-200">
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2L3 7v10l9 5 9-5V7l-9-5z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 12l9-5M12 12v10M12 12L3 7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-sm font-semibold tracking-tight">Neon</span>
              </div>
            </div>
          </div>

          {/* Legal + Copyright */}
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {legalLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="transition hover:text-neutral-200"
                >
                  {link.label}
                </Link>
              ))}
              <a
                href="https://anpc.ro"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="transition hover:text-sky-400"
              >
                ANPC – SAL
              </a>
              <a
                href="https://europa.eu"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="transition hover:text-sky-400"
              >
                Soluționarea Litigiilor
              </a>
            </div>

            <div className="flex flex-col items-start gap-1 sm:items-end">
              <p>
                © <CurrentYear />{' '}
                <strong className="font-medium text-neutral-300">{brand.name}</strong>.
                All rights reserved & crafted by BM • Vendor Milk Ltd.
              </p>
              <p className="text-[11px] text-neutral-600">
                Sisteme automate de distribuție lapte proaspăt
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}