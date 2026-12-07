// Shared helpers for the upload / live / delete functions. The OCR itself runs on the VPS (h6.doy.tech);
// these functions only check the visitor's upload token and forward to it. Files starting with "_" are not routes.
import { createHash, timingSafeEqual } from 'node:crypto';

export const OCR_URL = process.env.OCR_URL || 'https://h6.doy.tech/mawrooth-ocr/index.php';

export function tokenOk(req) {
  const want = process.env.UPLOAD_TOKEN;
  if (!want) return false;                                  // not configured: nobody can upload
  const a = createHash('sha256').update(String(req.headers['x-upload-token'] ?? '')).digest();
  const b = createHash('sha256').update(want).digest();
  return timingSafeEqual(a, b);
}

export async function readBody(req, limit) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export function toOcr(action, { method = 'POST', body, query = '' } = {}) {
  return fetch(`${OCR_URL}?a=${action}${query}`, {
    method,
    headers: { 'X-Secret': process.env.OCR_SECRET ?? '', 'Content-Type': 'application/octet-stream' },
    body,
    signal: AbortSignal.timeout(95000),
  });
}
