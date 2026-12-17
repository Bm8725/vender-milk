'use client';

/**
 * src/components/dashboard/NotificationSound.tsx
 * Sunet scurt + notificare browser când apare o alertă nouă.
 */
import { useEffect, useRef } from 'react';

export default function NotificationSound({ alertCount }: { alertCount: number }) {
  const prev = useRef(alertCount);
  const audioCtx = useRef<AudioContext | null>(null);

  function playBeep() {
    try {
      if (!audioCtx.current) audioCtx.current = new AudioContext();
      const ctx = audioCtx.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (alertCount > prev.current) {
      playBeep();

      // Browser notification (push-like)
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification('Alertă nouă', {
          body: `Ai ${alertCount} alertă${alertCount === 1 ? '' : 'e'} activă${alertCount === 1 ? '' : 'e'}.`,
          icon: '/favicon.ico',
        });
      }
    }
    prev.current = alertCount;
  }, [alertCount]);

  // Cere permisiunea o dată
  useEffect(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return null;
}