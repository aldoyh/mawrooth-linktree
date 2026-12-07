import { OCR_URL } from './_ocr.js';
import { MUGSHOTS } from './_mugshots.js';

/** GET /api/live -> rounds read from uploaded screenshots and the live stream (newest first). Cached 15 s. */
export default async function handler(req, res) {
  let data = { generated: 0, rounds: [] };
  try {
    const r = await fetch(`${OCR_URL}?a=results`, { signal: AbortSignal.timeout(6000) });
    if (r.ok) data = await r.json();
  } catch { /* the VPS being down only hides the uploaded results */ }
  for (const round of data.rounds ?? []) {
    const m = String(round.image ?? '').match(/(\d+)\.jpg$/);
    round.image = m ? `${OCR_URL}?a=img&id=${m[1]}` : null;
    const media = MUGSHOTS[round.key] ?? {};
    for (const row of round.rows ?? []) {
      const x = media[row.ring];
      if (!x) continue;
      row.photo = x.p;
      row.video = `https://www.youtube.com/watch?v=${x.v}`;
    }
  }
  res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=120');
  res.status(200).json(data);
}
