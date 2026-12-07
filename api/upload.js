import { readBody, tokenOk, toOcr } from './_ocr.js';

/** POST /api/upload  (header x-upload-token, body = the screenshot bytes) -> the rows that were read. */
export const config = { maxDuration: 100 };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!tokenOk(req)) return res.status(401).json({ ok: false, error: 'رمز الرفع غير صحيح · wrong upload token' });
  try {
    const body = await readBody(req, 4.4 * 1024 * 1024);          // Vercel allows 4.5 MB request bodies
    if (!body.length) return res.status(400).json({ ok: false, error: 'no image' });
    const title = String(req.query?.title ?? '').slice(0, 120);
    const r = await toOcr('ingest', { body, query: `&source=upload&title=${encodeURIComponent(title)}` });
    return res.status(r.status).json(await r.json());
  } catch (e) {
    return res.status(e.status ?? 502).json({ ok: false, error: e.status === 413 ? 'الصورة أكبر من 4.4 ميغابايت · image over 4.4 MB' : 'خدمة القراءة غير متاحة · OCR service unavailable' });
  }
}
