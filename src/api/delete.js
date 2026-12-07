import { tokenOk, toOcr } from './_ocr.js';

/** POST /api/delete?id=N  (header x-upload-token): removes one uploaded board from the results. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!tokenOk(req)) return res.status(401).json({ ok: false, error: 'wrong upload token' });
  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false, error: 'bad id' });
  try {
    const r = await toOcr('delete', { query: `&id=${id}` });
    return res.status(r.status).json(await r.json());
  } catch {
    return res.status(502).json({ ok: false, error: 'OCR service unavailable' });
  }
}
