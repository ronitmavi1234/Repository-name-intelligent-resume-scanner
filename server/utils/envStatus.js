// ============================================================
// utils/envStatus.js — Safe inspection of external provider configuration
// ============================================================

function isConfigured(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (/^(?:your_|placeholder|changeme)/i.test(trimmed)) return false;
  return true;
}

/**
 * Returns non-secret configuration status for all external integrations.
 */
export function getProviderStatus() {
  const openai = isConfigured(process.env.OPENAI_API_KEY);
  const youtube = isConfigured(process.env.YOUTUBE_API_KEY);
  const adzuna = isConfigured(process.env.ADZUNA_APP_ID) && isConfigured(process.env.ADZUNA_APP_KEY);
  const jooble = isConfigured(process.env.JOOBLE_API_KEY);
  const jsearch = isConfigured(process.env.JSEARCH_API_KEY) || isConfigured(process.env.RAPIDAPI_KEY);

  return {
    openai: {
      configured: openai,
      requiredEnvVars: ['OPENAI_API_KEY'],
      mode: openai ? 'Live OpenAI GPT' : 'Deterministic Engine Fallback',
    },
    youtube: {
      configured: youtube,
      requiredEnvVars: ['YOUTUBE_API_KEY'],
      mode: youtube ? 'YouTube Data API v3' : 'Direct Search URL Fallback',
    },
    adzuna: {
      configured: adzuna,
      requiredEnvVars: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'],
      status: adzuna ? 'active' : 'pending_configuration',
      supportsIndia: true,
    },
    jooble: {
      configured: jooble,
      requiredEnvVars: ['JOOBLE_API_KEY'],
      status: jooble ? 'active' : 'pending_configuration',
      supportsIndia: true,
    },
    jsearch: {
      configured: jsearch,
      requiredEnvVars: ['JSEARCH_API_KEY (or RAPIDAPI_KEY)'],
      status: jsearch ? 'active' : 'pending_configuration',
      supportsIndia: true,
    },
    remotive: {
      configured: true,
      requiredEnvVars: [],
      status: 'active',
      supportsIndia: true,
      note: 'Public Remote Tech Jobs API (no key required)',
    },
    arbeitnow: {
      configured: true,
      requiredEnvVars: [],
      status: 'active',
      supportsIndia: false,
      note: 'Public International Tech Jobs API (no key required)',
    },
  };
}
