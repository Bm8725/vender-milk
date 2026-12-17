// src/app/api/upload/avatar/route.ts
// Versiune robustă cu logging

import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  console.log('[avatar] POST started');

  try {
    // 1. Auth
    const sessionResult = await auth.getSession();
    console.log('[avatar] session:', sessionResult?.data?.user?.email ?? 'none');

    if (!sessionResult?.data?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. User
    const user = await db.user.findUnique({
      where: { email: sessionResult.data.user.email },
      select: { id: true },
    });
    console.log('[avatar] user:', user?.id ?? 'not found');

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 3. File
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    console.log('[avatar] file:', file?.name, file?.size, file?.type);

    if (!file || file.size === 0) {
      return NextResponse.json({ error: 'No file' }, { status: 400 });
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: 'Tip invalid' }, { status: 400 });
    }
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'Max 2MB' }, { status: 400 });
    }

    // 4. Save
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filename = `${user.id}.${ext}`;
    const dir = path.join(process.cwd(), 'public', 'avatars');

    console.log('[avatar] saving to:', dir, filename);
    await mkdir(dir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, filename), buffer);

    // 5. Update DB
    const avatarUrl = `/avatars/${filename}?t=${Date.now()}`;
    await db.user.update({ where: { id: user.id }, data: { avatarUrl } });

    console.log('[avatar] success:', avatarUrl);
    return NextResponse.json({ url: avatarUrl });
  } catch (err) {
    console.error('[avatar] ERROR:', err);
    return NextResponse.json(
      { error: 'Upload failed', details: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}