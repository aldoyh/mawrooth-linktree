import { createHash } from 'node:crypto';
import { OCR_URL } from './_ocr.js';

/**
 * GET  /api/hits -> { total }   the footer's visit total, kept on the VPS (ocr-service).
 * POST /api/hits -> { total }   counts this visit first. The same visitor (IP + browser) reloading within
 *                               30 minutes counts once; crawlers and link-preview bots are not counted.
 */
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|node-fetch|axios|facebookexternalhit|whatsapp|telegram/i;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const ua = String(req.headers['user-agent'] ?? '');
  const count = req.method === 'POST' && ua && !BOT.test(ua);
  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  const visitor = createHash('sha256').update(`${ip}|${ua}`).digest('hex');
  try {
    const r = await fetch(`${OCR_URL}?a=${count ? 'hit' : 'hits'}`, {
      method: count ? 'POST' : 'GET',
      headers: count ? { 'X-Visitor': visitor } : {},
      signal: AbortSignal.timeout(5000),
    });
    const data = await r.json();
    if (!r.ok || !Number.isInteger(data.total)) throw new Error('bad answer');
    res.status(200).json({ total: data.total });
  } catch {
    res.status(502).json({ total: null });   // the page then shows a dash, never an invented number
  }
}
