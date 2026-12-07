import { tokenOk, toOcr } from './_ocr.js';

/** POST /api/correct?id=N&pos=P&name=...  (header x-upload-token): a person fixes one name of an uploaded board. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!tokenOk(req)) return res.status(401).json({ ok: false, error: 'wrong upload token' });
  const id = Number(req.query.id), pos = Number(req.query.pos), name = String(req.query.name ?? '').slice(0, 120);
  if (!Number.isInteger(id) || !Number.isInteger(pos) || id < 1 || pos < 1 || !name.trim()) return res.status(400).json({ ok: false, error: 'bad request' });
  try {
    const r = await toOcr('correct', { query: `&id=${id}&pos=${pos}&name=${encodeURIComponent(name)}` });
    return res.status(r.status).json(await r.json());
  } catch {
    return res.status(502).json({ ok: false, error: 'OCR service unavailable' });
  }
}
