'use client';

/**
 * src/components/kiosk/KioskControls.tsx
 * Fullscreen + Wake Lock + prevenire ieșire accidentală.
 */
import { useEffect, useState } from 'react';

export default function KioskControls() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    // Wake Lock – ține ecranul aprins
    let wakeLock: WakeLockSentinel | null = null;
    async function requestWake() {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        /* ignore */
      }
    }
    requestWake();

    // Re-request la vizibilitate
    const onVis = () => {
      if (document.visibilityState === 'visible') requestWake();
    };
    document.addEventListener('visibilitychange', onVis);

    // Fullscreen change listener
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);

    // Prevent context menu & selection
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', prevent);
    document.addEventListener('selectstart', prevent);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('contextmenu', prevent);
      document.removeEventListener('selectstart', prevent);
      wakeLock?.release();
    };
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      className="fixed bottom-4 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 active:scale-95"
      aria-label={isFullscreen ? 'Ieși din fullscreen' : 'Intră în fullscreen'}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
        {isFullscreen ? (
          <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
        ) : (
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
        )}
      </svg>
    </button>
  );
}