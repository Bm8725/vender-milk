'use client';

/**
 * src/components/dashboard/AvatarUpload.tsx
 * Upload poză de profil cu preview.
 */
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

export default function AvatarUpload({ currentUrl, name }: { currentUrl: string | null; name: string }) {
  const [preview, setPreview] = useState(currentUrl);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setLoading(true);

    const fd = new FormData();
    fd.append('file', file);

    try {
      const res = await fetch('/api/upload/avatar', { method: 'POST', body: fd });
      if (res.ok) {
        router.refresh();
      } else {
        alert('Eroare la upload');
        setPreview(currentUrl);
      }
    } catch {
      alert('Eroare la upload');
      setPreview(currentUrl);
    } finally {
      setLoading(false);
    }
  }

  const initial = (name || '?')[0]?.toUpperCase();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className="group relative h-10 w-10 overflow-hidden rounded-full bg-blue-600 text-sm font-bold text-white"
      >
        {preview ? (
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          initial
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[10px] opacity-0 transition group-hover:opacity-100">
          {loading ? '...' : 'Edit'}
        </span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleChange} className="hidden" />
    </div>
  );
}