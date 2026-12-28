import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';

async function getYoutubeApiKey(): Promise<string> {
  if (process.env.YOUTUBE_API_KEY) return process.env.YOUTUBE_API_KEY.trim();
  try {
    const mod = (await import('cloudflare:workers')) as {
      env?: { YOUTUBE_API_KEY?: string };
    };
    return (mod?.env?.YOUTUBE_API_KEY || '').trim();
  } catch {
    return '';
  }
}

/**
 * Public API v1 — YouTube SEO & Channel Stats (2 credits / request)
 * Powered by YouTube Data API v3 (10,000 free quota units/day from Google Cloud).
 *
 * Modes:
 * - ?q=aplikasi+kasir&region=ID  → Top videos, views, engagement, & top recurring SEO tags
 * - ?handle=@namachannel         → Channel subscribers, total views, and video count
 */
export async function GET(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req, 2, true);
  if (!keyCheck.ok) return keyCheck.response;

  const apiKey = await getYoutubeApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'YOUTUBE_API_KEY belum dikonfigurasi. Aktifkan YouTube Data API v3 di Google Cloud Console lalu jalankan: npx wrangler secret put YOUTUBE_API_KEY --name amex-seo',
        configured: false,
      },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const handle = (searchParams.get('handle') || '').trim();
  const region = (searchParams.get('region') || 'ID').trim().toUpperCase();

  if (!q && !handle) {
    return NextResponse.json(
      { error: 'Provide either query parameter "q" (keyword) or "handle" (@channel).' },
      { status: 400 }
    );
  }

  try {
    // Channel stats mode
    if (handle) {
      const normalized = handle.startsWith('@') ? handle : `@${handle}`;
      const chRes = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&forHandle=${encodeURIComponent(normalized)}&key=${encodeURIComponent(apiKey)}`
      );
      const chJson = (await chRes.json()) as {
        items?: {
          id: string;
          snippet?: { title?: string; description?: string; country?: string };
          statistics?: { viewCount?: string; subscriberCount?: string; videoCount?: string };
        }[];
        error?: { message?: string };
      };

      if (!chRes.ok) {
        return NextResponse.json(
          { error: chJson.error?.message || `YouTube API HTTP ${chRes.status}` },
          { status: 502 }
        );
      }

      const item = chJson.items?.[0];
      if (!item) {
        return NextResponse.json({ error: `Channel ${normalized} not found.` }, { status: 404 });
      }

      return NextResponse.json({
        mode: 'channel',
        creditsUsed: 2,
        channel: {
          id: item.id,
          handle: normalized,
          title: item.snippet?.title || '',
          country: item.snippet?.country || null,
          subscribers: Number(item.statistics?.subscriberCount || 0),
          totalViews: Number(item.statistics?.viewCount || 0),
          videoCount: Number(item.statistics?.videoCount || 0),
        },
      });
    }

    // Keyword / video SEO mode
    const searchRes = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&regionCode=${encodeURIComponent(region)}&q=${encodeURIComponent(q)}&key=${encodeURIComponent(apiKey)}`
    );
    const searchJson = (await searchRes.json()) as {
      items?: { id?: { videoId?: string } }[];
      error?: { message?: string };
    };

    if (!searchRes.ok) {
      return NextResponse.json(
        { error: searchJson.error?.message || `YouTube API HTTP ${searchRes.status}` },
        { status: 502 }
      );
    }

    const videoIds = (searchJson.items || [])
      .map((i) => i.id?.videoId)
      .filter((id): id is string => Boolean(id));

    if (videoIds.length === 0) {
      return NextResponse.json({
        mode: 'keyword',
        query: q,
        region,
        creditsUsed: 2,
        summary: { totalVideos: 0, avgViews: 0, avgLikes: 0 },
        topTags: [],
        videos: [],
      });
    }

    const vidRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(videoIds.join(','))}&key=${encodeURIComponent(apiKey)}`
    );
    const vidJson = (await vidRes.json()) as {
      items?: {
        id: string;
        snippet?: {
          title?: string;
          channelTitle?: string;
          publishedAt?: string;
          tags?: string[];
        };
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }[];
    };

    const tagCounts = new Map<string, number>();
    const videos = (vidJson.items || []).map((v) => {
      const views = Number(v.statistics?.viewCount || 0);
      const likes = Number(v.statistics?.likeCount || 0);
      const comments = Number(v.statistics?.commentCount || 0);
      for (const t of v.snippet?.tags || []) {
        const clean = t.trim().toLowerCase();
        if (clean) tagCounts.set(clean, (tagCounts.get(clean) || 0) + 1);
      }
      return {
        videoId: v.id,
        url: `https://www.youtube.com/watch?v=${v.id}`,
        title: v.snippet?.title || '',
        channel: v.snippet?.channelTitle || '',
        publishedAt: v.snippet?.publishedAt || '',
        views,
        likes,
        comments,
        engagementRate: views > 0 ? Number((((likes + comments) / views) * 100).toFixed(2)) : 0,
      };
    });

    const totalViews = videos.reduce((acc, v) => acc + v.views, 0);
    const totalLikes = videos.reduce((acc, v) => acc + v.likes, 0);
    const topTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([tag, count]) => ({ tag, count }));

    return NextResponse.json({
      mode: 'keyword',
      query: q,
      region,
      creditsUsed: 2,
      summary: {
        totalVideos: videos.length,
        avgViews: Math.round(totalViews / videos.length),
        avgLikes: Math.round(totalLikes / videos.length),
      },
      topTags,
      videos,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'YouTube SEO request failed.' },
      { status: 500 }
    );
  }
}
