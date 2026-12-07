import { resolveStream } from '../lib/youtube.mjs';
import { CHANNEL_HANDLE, CHANNEL_ID, PLAYLIST_ID } from '../lib/channel.mjs';

/**
 * GET /api/youtube -> { state: 'live' | 'archive' | 'offline', videoId, title, year }
 * Uses the YouTube Data API when YOUTUBE_API_KEY is set, otherwise public pages. Cached at the edge for 30 seconds;
 * a YouTube failure returns "offline".
 */
export default async function handler(req, res) {
  const data = await resolveStream({
    handle: CHANNEL_HANDLE,
    channelId: CHANNEL_ID,
    apiKey: process.env.YOUTUBE_API_KEY || '',
    playlistId: PLAYLIST_ID,
    fetchText: async (url, headers = {}) => {
      const r = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; MawroothLinktree/1.0)', 'accept-language': 'en', ...headers },
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error(`YouTube ${r.status}`);
      return r.text();
    },
  });

  // 30 seconds: a stream shows up on the page within about a minute. Cheap to keep: the API check costs 1 unit.
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
  res.status(200).json(data);
}
