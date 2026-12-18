
'use client';

/**
 * src/components/kiosk/KioskQR.tsx
 * QR simplu care duce la pagina publică a automatului sau la plată.
 */
import { useEffect, useState } from 'react';

export default function KioskQR({ deviceId, publicName }: { deviceId: string; publicName: string }) {
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    // Poți schimba URL-ul țintă (pagina publică, plată, etc.)
    const target = `${window.location.origin}/retea?device=${deviceId}`;
    // Folosim un serviciu public de QR (sau poți pune o librărie locală)
    setQrUrl(`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(target)}&bgcolor=0f172a&color=ffffff&margin=10`);
  }, [deviceId]);

  if (!qrUrl) return null;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
        <img src={qrUrl} alt="QR" width={140} height={140} className="rounded-xl" />
      </div>
      <p className="text-center text-xs text-slate-400">
        Scanează pentru<br />info / plată
      </p>
    </div>
  );
}