'use client';

/**
 * src/components/dashboard/AvatarUpload.tsx
 */
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

export default function AvatarUpload({ currentUrl, name }: { currentUrl: string | null; name: string }) {
  const [preview, setPreview] = useState(currentUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setPreview(URL.createObjectURL(file));
    setLoading(true);

    const fd = new FormData();
    fd.append('file', file);

    try {
      const res = await fetch('/api/upload/avatar', { method: 'POST', body: fd });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Eroare');
        setPreview(currentUrl);
        return;
      }

      setPreview(data.url);
      router.refresh();
    } catch (err) {
      setError('Eroare de rețea');
      setPreview(currentUrl);
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const initial = (name || '?')[0]?.toUpperCase();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className="group relative h-10 w-10 overflow-hidden rounded-full bg-blue-600 text-sm font-bold text-white disabled:opacity-60"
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
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleChange} className="hidden" />
      {error && <p className="absolute left-0 top-12 whitespace-nowrap text-[10px] text-red-600">{error}</p>}
    </div>
  );
}