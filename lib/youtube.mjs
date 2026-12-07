/**
 * Decides what the channel is showing:
 *  - "live"    on air now. Three detectors run side by side and the first hit wins:
 *              the channel's public /live page; the newest channel videos checked
 *              with the Data API (videos.list, 1 quota unit; only with `apiKey`);
 *              and the newest video's own watch page (only without `apiKey`).
 *              YouTube does not always serve the public pages to non-browsers,
 *              so no single one is relied on;
 *  - "archive" offline: the newest video in the tournament playlist's public
 *              RSS feed (`playlistId`; none set = nothing to show);
 *  - "offline" nothing to show.
 *
 * `fetchText(url, headers?)` is injected so the logic can be tested without network
 * access. Failures resolve to "offline", never throw.
 */
const TZ = 'Asia/Bahrain';

export async function resolveStream({ handle = 'mawroothbh', channelId = '', apiKey = '', playlistId = '', fetchText }) {
  const offline = { state: 'offline', videoId: null, title: null, year: null };
  try {
    const live = await currentLive({ handle, channelId, apiKey, fetchText });
    if (live) return { state: 'live', videoId: live.id, title: live.title, year: null };
    if (!playlistId) return offline;

    const feed = await fetchText(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`);
    const newest = parseFeed(feed).sort((a, b) => b.at.localeCompare(a.at))[0];
    if (!newest) return offline;
    const year = Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: TZ }).format(new Date(newest.at)));
    return { state: 'archive', videoId: newest.id, title: newest.title, year };
  } catch {
    return offline;
  }
}

/** Sent with the public-page requests so YouTube answers with the page, not a consent wall. */
const PAGE_HEADERS = { cookie: 'CONSENT=YES+cb; SOCS=CAI', 'accept-language': 'en' };

/**
 * The live stream, if any. Detectors run side by side (so one slow or blocked source never delays
 * the others); the first in priority order that finds a broadcast wins.
 */
async function currentLive({ handle, channelId, apiKey, fetchText }) {
  const attempt = (fn) => fn().catch(() => null);
  const detectors = [attempt(() => liveFromChannelPage(handle, fetchText))];
  if (channelId) {
    detectors.push(attempt(() => (apiKey
      ? liveFromApi(channelId, apiKey, fetchText)
      : liveFromNewestVideo(channelId, fetchText))));
  }
  const found = await Promise.all(detectors);
  return found.find(Boolean) ?? null;
}

/** The channel's newest few video ids from its public feed (no quota), newest first. */
async function newestIds(channelId, fetchText, count = 5) {
  const feed = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`);
  return parseFeed(feed).sort((a, b) => b.at.localeCompare(a.at)).slice(0, count);
}

/**
 * YouTube Data API v3: is one of the channel's newest videos broadcasting right now?
 * A live stream is the newest video of the channel feed while it is on air, so videos.list (1 quota
 * unit) replaces search.list (100 units): that is what makes a 30-second cache affordable.
 */
export async function liveFromApi(channelId, apiKey, fetchText) {
  const ids = (await newestIds(channelId, fetchText)).map((v) => v.id);
  if (!ids.length) return null;
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${ids.join(',')}&key=${encodeURIComponent(apiKey)}`;
  const data = JSON.parse(await fetchText(url));
  const item = (data.items ?? []).find((v) => v.snippet?.liveBroadcastContent === 'live');
  return item ? { id: item.id, title: item.snippet?.title ?? null } : null;
}

/** Without an API key: the newest video's own watch page says whether it is on air. */
async function liveFromNewestVideo(channelId, fetchText) {
  const [newest] = await newestIds(channelId, fetchText, 1);
  if (!newest) return null;
  const html = await fetchText(`https://www.youtube.com/watch?v=${newest.id}`, PAGE_HEADERS);
  return html.includes('"isLiveNow":true') ? { id: newest.id, title: newest.title } : null;
}

/** Entries of a YouTube Atom feed: id, title, published date. */
export function parseFeed(xml) {
  return [...String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, e]) => ({
      id: e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1] ?? '',
      title: decode(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''),
      at: e.match(/<published>([^<]+)<\/published>/)?.[1] ?? '',
    }))
    .filter((v) => v.id && v.at);
}

async function liveFromChannelPage(handle, fetchText) {
  const html = await fetchText(`https://www.youtube.com/@${handle.replace(/^@/, '')}/live`, PAGE_HEADERS);
  // Only "isLiveNow" means on air: "isLive" is also true for scheduled and rehearsal streams.
  if (!html.includes('"isLiveNow":true')) return null;
  const id = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/)?.[1];
  const title = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
  return id ? { id, title: title ? decode(title) : null } : null;
}

function decode(t) {
  return t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

/**
 * The channel's newest video (a live stream appears here while it is on air) and the one before it,
 * from the public channel feed. `previous` is null when the channel has only one video.
 */
export async function latestUpload({ channelId, fetchText }) {
  const feed = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`);
  const [newest, before] = parseFeed(feed).sort((a, b) => b.at.localeCompare(a.at));
  const pick = (v) => (v ? { videoId: v.id, title: v.title, publishedAt: v.at } : null);
  return { ...(pick(newest) ?? { videoId: null, title: null, publishedAt: null }), previous: pick(before) };
}
