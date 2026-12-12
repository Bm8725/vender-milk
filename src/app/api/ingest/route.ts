
/**
 * 
 * api/ingest/route.ts
 * Endpoint pentru ingestia de date de la automate (ex: poziție GPS, status, nivel lapte etc.).
 * Automatul trimite periodic un POST cu datele sale.
 */
export async function POST() { return Response.json({ ok: true }); }
