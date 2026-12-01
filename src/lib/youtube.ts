import https from 'node:https';

export const OFFICIAL_YOUTUBE_HANDLE_URL =
  'https://www.youtube.com/@samiwabasriugandatrueislam688';
export const OFFICIAL_YOUTUBE_LIVE_URL =
  'https://www.youtube.com/@samiwabasriugandatrueislam688/live';
export const OFFICIAL_YOUTUBE_CHANNEL_ID = 'UCj7Lj5MsFVUwqFBli6kAxVw';
export const OFFICIAL_YOUTUBE_UPLOADS_PLAYLIST = 'UUj7Lj5MsFVUwqFBli6kAxVw';
export const OFFICIAL_YOUTUBE_CHANNEL_NAME = 'HILL TV (Sami Wa Basri Uganda Dept)';

export interface YouTubeVideoEntry {
  videoId: string;
  title: string;
  publishedAt: string;
  url: string;
  thumbnailUrl: string;
  embedUrl: string;
}

export interface YouTubeChannelSource {
  name: string;
  handleUrl: string;
  liveUrl: string;
  channelId: string;
  uploadsPlaylistId: string;
  liveEmbedUrl: string;
  playlistEmbedUrl: string;
  isLiveNow: boolean;
  liveVideoId: string | null;
}

export interface YouTubeFeedResult {
  channel: YouTubeChannelSource;
  recordedVideos: YouTubeVideoEntry[];
}

function decodeXmlEntities(input: string): string {
  return input
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&apos;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

function fetchHttpsText(url: string, timeoutMs = 4500, redirectsLeft = 3): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        maxHeaderSize: 65536,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; JalsaSalanaUganda/1.0)',
          Accept: 'application/xml,text/html,*/*',
        },
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : new URL(res.headers.location, url).toString();
          resolve(fetchHttpsText(nextUrl, timeoutMs, redirectsLeft - 1));
          return;
        }
        if (res.statusCode && res.statusCode >= 400) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve(body));
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('YouTube feed request timed out'));
    });
    req.on('error', reject);
  });
}

let cachedFeed: { expiresAt: number; result: YouTubeFeedResult } | null = null;
let inflightFeed: Promise<YouTubeFeedResult> | null = null;

function buildBaseChannelSource(
  channelId = OFFICIAL_YOUTUBE_CHANNEL_ID,
  isLiveNow = false,
  liveVideoId: string | null = null
): YouTubeChannelSource {
  const uploadsPlaylistId = channelId.startsWith('UC')
    ? `UU${channelId.slice(2)}`
    : OFFICIAL_YOUTUBE_UPLOADS_PLAYLIST;
  return {
    name: OFFICIAL_YOUTUBE_CHANNEL_NAME,
    handleUrl: OFFICIAL_YOUTUBE_HANDLE_URL,
    liveUrl: OFFICIAL_YOUTUBE_LIVE_URL,
    channelId,
    uploadsPlaylistId,
    liveEmbedUrl: `https://www.youtube.com/embed/live_stream?channel=${channelId}`,
    playlistEmbedUrl: `https://www.youtube.com/embed/videoseries?list=${uploadsPlaylistId}`,
    isLiveNow,
    liveVideoId,
  };
}

export async function getYouTubeChannelFeed(
  channelId = OFFICIAL_YOUTUBE_CHANNEL_ID
): Promise<YouTubeFeedResult> {
  const now = Date.now();
  if (cachedFeed && cachedFeed.expiresAt > now) {
    return cachedFeed.result;
  }
  if (inflightFeed) {
    return inflightFeed;
  }

  inflightFeed = (async () => {
    let recordedVideos: YouTubeVideoEntry[] = [];
    let isLiveNow = false;
    let liveVideoId: string | null = null;

    try {
      const [rssXml, liveHtml] = await Promise.all([
        fetchHttpsText(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`),
        fetchHttpsText(`https://www.youtube.com/channel/${channelId}/live`).catch(() => ''),
      ]);

      const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
      let match: RegExpExecArray | null;
      while ((match = entryRegex.exec(rssXml)) !== null) {
        const block = match[1];
        const videoId = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
        const rawTitle = block.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
        const publishedAt = block.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || '';
        if (videoId && rawTitle) {
          recordedVideos.push({
            videoId,
            title: decodeXmlEntities(rawTitle),
            publishedAt,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
          });
        }
      }

      if (liveHtml) {
        const liveBroadcastMatch = liveHtml.match(/"isLive"\s*:\s*true/);
        const canonicalMatch = liveHtml.match(
          /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/
        );
        if (liveBroadcastMatch && canonicalMatch?.[1]) {
          isLiveNow = true;
          liveVideoId = canonicalMatch[1];
        }
      }
    } catch {
      // Fall back safely to channel metadata and cached records if network is unavailable
      if (cachedFeed) {
        return cachedFeed.result;
      }
    }

    const result: YouTubeFeedResult = {
      channel: buildBaseChannelSource(channelId, isLiveNow, liveVideoId),
      recordedVideos,
    };

    cachedFeed = {
      expiresAt: Date.now() + 10 * 60 * 1000,
      result,
    };

    return result;
  })().finally(() => {
    inflightFeed = null;
  });

  return inflightFeed;
}
