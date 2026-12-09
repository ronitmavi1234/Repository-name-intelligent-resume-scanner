// ============================================================
// utils/youtubeService.js — YouTube Data API v3 + safe search fallback
// ============================================================
import { getCached, setCached, fetchWithTimeout } from './apiCache.js';

function parseIsoDuration(iso = '') {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '';
  const hours = parseInt(match[1] || '0', 10);
  const mins = parseInt(match[2] || '0', 10);
  const secs = parseInt(match[3] || '0', 10);
  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) return `${hours}:${pad(mins)}:${pad(secs)}`;
  return `${mins}:${pad(secs)}`;
}

function buildFallbackSearchUrls(skill) {
  return {
    beginner: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} full tutorial for beginners`)}`,
    intermediate: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} intermediate project tutorial`)}`,
    advanced: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} advanced production architecture`)}`,
  };
}

/**
 * Searches YouTube Data API v3 for tutorials on a skill when YOUTUBE_API_KEY is configured.
 * Never returns fabricated video metadata when the API key is missing.
 */
export async function searchSkillTutorials(skillName, level = 'beginner') {
  const skill = String(skillName || '').trim();
  const cleanLevel = ['beginner', 'intermediate', 'advanced'].includes(String(level).toLowerCase())
    ? String(level).toLowerCase()
    : 'beginner';

  const fallbackSearchUrls = buildFallbackSearchUrls(skill);
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey || /^(?:your_|placeholder)/i.test(apiKey.trim())) {
    return {
      skill,
      level: cleanLevel,
      configured: false,
      provider: 'YouTube Search Fallback',
      notice: 'YOUTUBE_API_KEY is not configured in server/.env. Using direct YouTube search links without fabricating video metadata.',
      videos: [],
      fallbackSearchUrls,
    };
  }

  const cacheKey = `yt:${skill.toLowerCase()}:${cleanLevel}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const queryMap = {
      beginner: `${skill} tutorial for beginners`,
      intermediate: `${skill} practical project tutorial`,
      advanced: `${skill} advanced deep dive best practices`,
    };
    const q = encodeURIComponent(queryMap[cleanLevel]);
    const searchUrl =
      `https://www.googleapis.com/youtube/v3/search` +
      `?part=snippet&type=video&maxResults=4&relevanceLanguage=en&videoEmbeddable=true` +
      `&q=${q}&key=${encodeURIComponent(apiKey.trim())}`;

    const searchRes = await fetchWithTimeout(searchUrl, {}, 8000);
    if (!searchRes.ok) {
      throw new Error(`YouTube Search API status ${searchRes.status}`);
    }
    const searchJson = await searchRes.json();
    const items = Array.isArray(searchJson.items) ? searchJson.items : [];
    const videoIds = items.map((item) => item.id?.videoId).filter(Boolean);

    let durationById = {};
    if (videoIds.length > 0) {
      const detailsUrl =
        `https://www.googleapis.com/youtube/v3/videos` +
        `?part=contentDetails,statistics&id=${encodeURIComponent(videoIds.join(','))}` +
        `&key=${encodeURIComponent(apiKey.trim())}`;
      const detailsRes = await fetchWithTimeout(detailsUrl, {}, 8000);
      if (detailsRes.ok) {
        const detailsJson = await detailsRes.json();
        for (const v of detailsJson.items || []) {
          durationById[v.id] = parseIsoDuration(v.contentDetails?.duration || '');
        }
      }
    }

    const videos = items
      .filter((item) => item.id?.videoId)
      .map((item) => {
        const vid = item.id.videoId;
        const snip = item.snippet || {};
        return {
          videoId: vid,
          title: snip.title || `${skill} Tutorial`,
          channelName: snip.channelTitle || 'YouTube Creator',
          thumbnail: snip.thumbnails?.medium?.url || snip.thumbnails?.default?.url || '',
          duration: durationById[vid] || 'Video',
          publishedAt: snip.publishedAt || null,
          url: `https://www.youtube.com/watch?v=${vid}`,
          level: cleanLevel,
        };
      });

    const result = {
      skill,
      level: cleanLevel,
      configured: true,
      provider: 'YouTube Data API v3',
      notice: null,
      videos,
      fallbackSearchUrls,
    };

    setCached(cacheKey, result, 6 * 60 * 60 * 1000); // 6h cache
    return result;
  } catch (error) {
    console.warn(`⚠️  YouTube API lookup failed for "${skill}":`, error.message);
    return {
      skill,
      level: cleanLevel,
      configured: true,
      provider: 'YouTube Search Fallback',
      notice: `YouTube API request could not complete (${error.message}). Showing direct search links instead.`,
      videos: [],
      fallbackSearchUrls,
    };
  }
}
