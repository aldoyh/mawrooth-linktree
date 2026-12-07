import { OCR_URL } from './_ocr.js';

/**
 * GET /api/rounds -> when each round of a broadcast started (its start list went on air) and ended (its results went on
 * air), newest broadcast first, with links that open the recording at those moments. Cached 15 s.
 *
 * The VPS watcher (live.py) writes the timeline while the channel is on air and replaces its live estimates with exact
 * offsets once the recording exists, so `exact` tells which one a round has. A round whose start list was missed has
 * `start: null` and no start link; one still waiting for its results has `state: "live"`. `watcher` says what the watcher is doing
 * (live / idle / blocked by YouTube / error) and when it last checked, so a silent stream can be told from a broken watcher.
 */
export default async function handler(req, res) {
  let data = { generated: 0, rounds: [] };
  try {
    const r = await fetch(`${OCR_URL}?a=timeline`, { signal: AbortSignal.timeout(6000) });
    if (r.ok) data = await r.json();
  } catch { /* the VPS being down only hides the timeline */ }
  const at = (video, s) => (/^[\w-]{11}$/.test(String(video)) && Number.isInteger(s) && s >= 0 ? `/watch?v=${video}&t=${s}` : null);
  const rounds = (data.rounds ?? []).map((r) => ({ ...r, start_link: at(r.video, r.start), end_link: at(r.video, r.end) }));
  res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=120');
  res.status(200).json({ generated: data.generated ?? 0, watcher: data.watcher ?? null, rounds });
}
