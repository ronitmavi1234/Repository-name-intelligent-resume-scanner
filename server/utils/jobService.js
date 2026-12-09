// ============================================================
// utils/jobService.js — Compatibility wrapper over JobSearchService
// ============================================================
import { searchLiveJobs } from './jobSearchService.js';

/**
 * Searches configured live job providers for positions matching the given skills.
 * Returns normalized job objects without ever fabricating fictional companies or URLs.
 */
export async function searchJobs(skills = [], options = {}) {
  try {
    const result = await searchLiveJobs({
      skills,
      query: Array.isArray(skills) ? skills.slice(0, 3).join(' ') : String(skills || ''),
      limit: options.limit || 9,
      resumeContext: options.resumeContext || null,
      matchToResume: Boolean(options.resumeContext),
    });
    return result.jobs || [];
  } catch (error) {
    console.error('❌ searchJobs error:', error.message);
    return [];
  }
}
