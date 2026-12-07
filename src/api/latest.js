import { latestUpload } from '../lib/youtube.mjs';
import { CHANNEL_ID } from '../lib/channel.mjs';

/**
 * GET /api/latest -> { videoId, title, publishedAt, previous: { videoId, title, publishedAt } | null }
 * The channel's newest video and the one before it, from its public feed (no API key). While the channel
 * is on air, its live stream is the newest video, so the page can embed this id directly. Cached for a minute.
 */
export default async function handler(req, res) {
  let data = { videoId: null, title: null, publishedAt: null, previous: null };
  try {
    data = await latestUpload({
      channelId: CHANNEL_ID,
      fetchText: async (url, headers = {}) => {
        const r = await fetch(url, {
          headers: { 'user-agent': 'Mozilla/5.0 (compatible; MawroothLinktree/1.0)', 'accept-language': 'en', ...headers },
          signal: AbortSignal.timeout(5000),
        });
        if (!r.ok) throw new Error(`YouTube ${r.status}`);
        return r.text();
      },
    });
  } catch {
    // Keep the empty answer: the page then keeps its fallback player.
  }
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  res.status(200).json(data);
}
