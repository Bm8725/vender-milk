'use server';

/**
 * src/app/actions/contact.ts
 * Primește mesajul din butonul de contact și creează un RFQ (status NEW), fără produse atașate.
 */

import { headers } from 'next/headers';
import { db } from '@/lib/db';

export type ContactInput = {
  name: string;
  phone: string;
  email: string;
  company?: string;
  topic?: string;
  message: string;
  page?: string;
  website?: string; // honeypot: trebuie să rămână gol
};

export type ContactResult =
  | { ok: true; referenceCode: string }
  | { ok: false; error?: string; fields?: Record<string, string> };

const TOPICS = ['Automat nou', 'Tanc de răcire', 'Service și piese', 'Altceva'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Limitare simplă per IP (în memorie; pe serverless nu e partajată între instanțe).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function isUniqueViolation(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { code?: string }).code === 'P2002';
}

export async function sendContactRfq(input: ContactInput): Promise<ContactResult> {
  // honeypot: un bot a completat câmpul ascuns. Răspundem „ok", fără să salvăm nimic.
  if (input.website && input.website.trim() !== '') {
    return { ok: true, referenceCode: 'RFQ-0000' };
  }

  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
  if (rateLimited(ip)) {
    return { ok: false, error: 'Ai trimis prea multe mesaje. Încearcă din nou peste câteva minute sau sună-ne.' };
  }

  const name = (input.name ?? '').trim();
  const phone = (input.phone ?? '').trim();
  const email = (input.email ?? '').trim().toLowerCase();
  const company = (input.company ?? '').trim();
  const message = (input.message ?? '').trim();
  const topic = TOPICS.includes(input.topic ?? '') ? (input.topic as string) : '';
  const page = (input.page ?? '').trim().slice(0, 200);

  const fields: Record<string, string> = {};
  if (name.length < 2 || name.length > 100) fields.name = 'Scrie numele tău.';
  if (phone.replace(/\D/g, '').length < 9 || !/^[+()\d\s.-]{7,25}$/.test(phone)) fields.phone = 'Număr de telefon invalid.';
  if (!EMAIL_RE.test(email) || email.length > 150) fields.email = 'Adresă de email invalidă.';
  if (company.length > 120) fields.company = 'Maximum 120 de caractere.';
  if (message.length < 5) fields.message = 'Scrie câteva cuvinte despre ce ai nevoie.';
  if (message.length > 2000) fields.message = 'Maximum 2000 de caractere.';
  if (Object.keys(fields).length > 0) return { ok: false, fields };

  const lines = ['[Buton contact site]'];
  if (topic) lines.push(`Subiect: ${topic}`);
  if (page) lines.push(`Pagina: ${page}`);
  lines.push('', message);
  const notes = lines.join('\n');

  // RFQ-AAAA-NNNN; reîncercăm dacă două cereri primesc același număr în același timp
  const year = new Date().getFullYear();
  const prefix = `RFQ-${year}-`;
  const base = await db.rfq.count({ where: { referenceCode: { startsWith: prefix } } });

  for (let attempt = 0; attempt < 5; attempt++) {
    const referenceCode = `${prefix}${String(base + 1 + attempt).padStart(4, '0')}`;
    try {
      await db.rfq.create({
        data: {
          referenceCode,
          contactName: name,
          contactEmail: email,
          contactPhone: phone,
          companyName: company || null,
          notes,
        },
      });
      // TODO: trimite aici o notificare către echipă (email / WhatsApp / Slack)
      return { ok: true, referenceCode };
    } catch (e) {
      if (isUniqueViolation(e)) continue;
      console.error('sendContactRfq', e);
      return { ok: false, error: 'Nu am putut salva mesajul. Încearcă din nou sau sună-ne.' };
    }
  }
  return { ok: false, error: 'Nu am putut salva mesajul. Încearcă din nou în câteva secunde.' };
}