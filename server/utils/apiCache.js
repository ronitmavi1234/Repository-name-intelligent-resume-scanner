// ============================================================
// utils/apiCache.js — In-memory TTL cache, timeout fetch & rate limiter
// ============================================================

const cacheStore = new Map();

/**
 * Retrieves a non-expired cached value by key.
 */
export function getCached(key) {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return entry.value;
}

/**
 * Stores a value in cache with a TTL in milliseconds.
 */
export function setCached(key, value, ttlMs = 10 * 60 * 1000) {
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
    cachedAt: new Date().toISOString(),
  });

  // Bound cache size to avoid unbounded memory growth
  if (cacheStore.size > 300) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey) cacheStore.delete(oldestKey);
  }
}

/**
 * Clears cache entries matching an optional prefix.
 */
export function clearCache(prefix = '') {
  if (!prefix) {
    cacheStore.clear();
    return;
  }
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
    }
  }
}

/**
 * Performs fetch with an AbortController timeout so slow external APIs fail cleanly.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Simple sliding-window rate limiter middleware per IP + route prefix.
 */
const rateBuckets = new Map();

export function createRateLimiter({ windowMs = 60 * 1000, maxRequests = 60 } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'local';
    const key = `${ip}:${req.baseUrl || ''}`;
    const now = Date.now();

    const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (timestamps.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Rate limit exceeded. Please wait a moment before making more requests.',
      });
    }

    timestamps.push(now);
    rateBuckets.set(key, timestamps);
    next();
  };
}
