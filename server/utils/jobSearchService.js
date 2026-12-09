// ============================================================
// utils/jobSearchService.js — Multi-Provider Job Aggregation & Filtering
// ============================================================
import { getCached, setCached } from './apiCache.js';
import { getProviderStatus } from './envStatus.js';
import { fetchAdzunaJobs } from './providers/adzunaProvider.js';
import { fetchJoobleJobs } from './providers/joobleProvider.js';
import { fetchJSearchJobs } from './providers/jsearchProvider.js';
import { fetchRemotiveJobs, fetchArbeitnowJobs } from './providers/remoteJobsProvider.js';
import { matchResumeToJob } from './jobMatchingService.js';

// Index recently fetched jobs by ID so GET /api/jobs/:id can return complete details
const jobByIdRegistry = new Map();

function indexJobs(jobs = []) {
  for (const job of jobs) {
    if (job?.id) {
      jobByIdRegistry.set(job.id, job);
    }
  }
  if (jobByIdRegistry.size > 1000) {
    const firstKey = jobByIdRegistry.keys().next().value;
    if (firstKey) jobByIdRegistry.delete(firstKey);
  }
}

export function getJobById(jobId) {
  return jobByIdRegistry.get(jobId) || null;
}

function deduplicateJobs(jobs = []) {
  const seen = new Set();
  const unique = [];
  for (const job of jobs) {
    const key = `${String(job.title || '').toLowerCase().trim()}|${String(job.company || '').toLowerCase().trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(job);
  }
  return unique;
}

function parseSalaryThreshold(job) {
  if (typeof job.salaryMax === 'number' && job.salaryMax > 0) return job.salaryMax;
  if (typeof job.salaryMin === 'number' && job.salaryMin > 0) return job.salaryMin;
  const nums = String(job.salary || '').match(/\d[\d,]*/g);
  if (!nums || nums.length === 0) return 0;
  return parseInt(nums[nums.length - 1].replace(/,/g, ''), 10) || 0;
}

function applyJobFilters(jobs = [], filters = {}) {
  const {
    query = '',
    location = '',
    workMode = '',
    experienceLevel = '',
    employmentType = '',
    salaryMin = 0,
    skills = [],
    company = '',
    datePosted = '',
    source = '',
  } = filters;

  const qTerms = String(query || '')
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const locLower = String(location || '').toLowerCase().trim();
  const compLower = String(company || '').toLowerCase().trim();
  const reqSkills = Array.isArray(skills)
    ? skills.map((s) => s.toLowerCase().trim()).filter(Boolean)
    : String(skills || '')
        .split(',')
        .map((s) => s.toLowerCase().trim())
        .filter(Boolean);
  const minSal = Number(salaryMin) || 0;

  return jobs.filter((job) => {
    // Query match (title, description, skills, company)
    if (qTerms.length > 0) {
      const hay = `${job.title} ${job.company} ${job.description} ${(job.requiredSkills || []).join(' ')}`.toLowerCase();
      if (!qTerms.some((t) => hay.includes(t))) return false;
    }

    // Location match (treat India & worldwide remote jobs inclusively when Remote selected)
    if (locLower && !['all', 'any', 'international'].includes(locLower)) {
      const jLoc = String(job.location || '').toLowerCase();
      if (locLower === 'remote') {
        if (!job.isRemote && job.workMode !== 'Remote' && !jLoc.includes('remote')) return false;
      } else if (locLower === 'india') {
        const isIndiaOrRemoteWorld =
          /india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr|noida|gurgaon/.test(jLoc) ||
          (job.isRemote && /worldwide|anywhere|global|india/.test(jLoc));
        if (!isIndiaOrRemoteWorld) return false;
      } else {
        const matchesCity = jLoc.includes(locLower) || (locLower === 'bengaluru' && jLoc.includes('bangalore'));
        const isWorldwideRemote = job.isRemote && /worldwide|anywhere|global/.test(jLoc);
        if (!matchesCity && !isWorldwideRemote) return false;
      }
    }

    if (workMode && workMode !== 'All' && job.workMode !== workMode) {
      return false;
    }

    if (experienceLevel && experienceLevel !== 'All' && job.experienceLevel !== experienceLevel) {
      return false;
    }

    if (employmentType && employmentType !== 'All' && job.employmentType !== employmentType) {
      return false;
    }

    if (minSal > 0) {
      const val = parseSalaryThreshold(job);
      if (val < minSal) return false;
    }

    if (reqSkills.length > 0) {
      const jobText = `${job.title} ${job.description} ${(job.requiredSkills || []).join(' ')}`.toLowerCase();
      if (!reqSkills.some((sk) => jobText.includes(sk))) return false;
    }

    if (compLower && !String(job.company || '').toLowerCase().includes(compLower)) {
      return false;
    }

    if (source && source !== 'All' && String(job.source || '').toLowerCase() !== source.toLowerCase()) {
      return false;
    }

    if (datePosted && datePosted !== 'all') {
      const daysMap = { '24h': 1, '7d': 7, '14d': 14, '30d': 30 };
      const maxDays = daysMap[datePosted];
      if (maxDays && job.datePosted) {
        const ageDays = (Date.now() - new Date(job.datePosted).getTime()) / (1000 * 60 * 60 * 24);
        if (!Number.isNaN(ageDays) && ageDays > maxDays) return false;
      }
    }

    return true;
  });
}

function sortJobs(jobs = [], sortBy = 'relevance') {
  const copy = [...jobs];
  if (sortBy === 'newest') {
    return copy.sort((a, b) => new Date(b.datePosted || 0) - new Date(a.datePosted || 0));
  }
  if (sortBy === 'salary') {
    return copy.sort((a, b) => parseSalaryThreshold(b) - parseSalaryThreshold(a));
  }
  if (sortBy === 'compatibility') {
    return copy.sort((a, b) => (b.match?.compatibilityScore || 0) - (a.match?.compatibilityScore || 0));
  }
  return copy;
}

/**
 * Aggregates live skill & role demand frequencies across retrieved jobs.
 */
export function computeMarketTrendsFromJobs(jobs = []) {
  const skillCounts = new Map();
  const roleCounts = new Map();

  for (const job of jobs) {
    for (const sk of job.requiredSkills || []) {
      skillCounts.set(sk, (skillCounts.get(sk) || 0) + 1);
    }
    const cleanTitle = String(job.title || '').replace(/\s*\(.*?\)\s*/g, '').trim();
    if (cleanTitle) {
      roleCounts.set(cleanTitle, (roleCounts.get(cleanTitle) || 0) + 1);
    }
  }

  const trendingSkills = Array.from(skillCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([skill, count]) => ({ skill, count }));

  const inDemandRoles = Array.from(roleCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([role, count]) => ({ role, count }));

  return { trendingSkills, inDemandRoles };
}

/**
 * Fetches normalized live jobs across all configured providers with caching.
 */
export async function searchLiveJobs({
  query = '',
  location = '',
  skills = [],
  workMode = '',
  experienceLevel = '',
  employmentType = '',
  salaryMin = 0,
  company = '',
  datePosted = '',
  source = '',
  sortBy = 'relevance',
  page = 1,
  limit = 12,
  resumeContext = null,
  matchToResume = false,
  customWeights = {},
} = {}) {
  const skillsArray = Array.isArray(skills)
    ? skills
    : String(skills || '').split(',').map((s) => s.trim()).filter(Boolean);

  const effectiveQuery = query.trim() || skillsArray.slice(0, 3).join(' ') || 'Software Engineer';
  const cacheKey = `jobs:${effectiveQuery.toLowerCase()}:${String(location || '').toLowerCase()}`;

  let aggregated = getCached(cacheKey);
  let providerReports = [];

  if (!aggregated) {
    const results = await Promise.all([
      fetchAdzunaJobs({ query: effectiveQuery, location, page: 1 }),
      fetchJoobleJobs({ query: effectiveQuery, location, page: 1 }),
      fetchJSearchJobs({ query: effectiveQuery, location, page: 1 }),
      fetchRemotiveJobs({ query: effectiveQuery, limit: 25 }),
      fetchArbeitnowJobs({ query: effectiveQuery, limit: 25 }),
    ]);

    providerReports = results.map((r) => ({
      provider: r.provider,
      status: r.status,
      count: r.jobs.length,
      message: r.message || null,
    }));

    const combined = deduplicateJobs(results.flatMap((r) => r.jobs));
    // If narrow query returned very few results from public remote boards, also pull broad recent tech jobs so filters stay useful
    if (combined.length < 6) {
      const [broadRemotive, broadArbeitnow] = await Promise.all([
        fetchRemotiveJobs({ query: '', limit: 20 }),
        fetchArbeitnowJobs({ query: '', limit: 20 }),
      ]);
      const merged = deduplicateJobs([...combined, ...broadRemotive.jobs, ...broadArbeitnow.jobs]);
      aggregated = { jobs: merged, providerReports, fetchedAt: new Date().toISOString() };
    } else {
      aggregated = { jobs: combined, providerReports, fetchedAt: new Date().toISOString() };
    }

    indexJobs(aggregated.jobs);
    setCached(cacheKey, aggregated, 10 * 60 * 1000);
  } else {
    providerReports = aggregated.providerReports || [];
  }

  let filtered = applyJobFilters(aggregated.jobs, {
    query,
    location,
    workMode,
    experienceLevel,
    employmentType,
    salaryMin,
    skills: skillsArray,
    company,
    datePosted,
    source,
  });

  // Fallback to unfiltered pool if strict query terms excluded everything from public feed
  if (filtered.length === 0 && aggregated.jobs.length > 0 && !company && !source && !salaryMin) {
    filtered = applyJobFilters(aggregated.jobs, {
      location,
      workMode,
      experienceLevel,
      employmentType,
      datePosted,
    });
  }

  // Score compatibility whenever resumeContext is present
  const scoredJobs = filtered.map((job) => {
    if (!resumeContext) return job;
    const match = matchResumeToJob(resumeContext, job, customWeights);
    return { ...job, match };
  });

  const effectiveSort = matchToResume && resumeContext ? 'compatibility' : sortBy;
  const sorted = sortJobs(scoredJobs, effectiveSort);

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 12));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const start = (safePage - 1) * safeLimit;
  const paginated = sorted.slice(start, start + safeLimit);

  const marketTrends = computeMarketTrendsFromJobs(aggregated.jobs);

  return {
    jobs: paginated,
    allMatchedJobsCount: total,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
    providerReports,
    providerConfig: getProviderStatus(),
    marketTrends,
    fetchedAt: aggregated.fetchedAt,
  };
}

/**
 * Returns live skill frequency snapshot for Skill Recommendation & Career Trend engines.
 */
export async function getLiveMarketSnapshot(query = '') {
  const result = await searchLiveJobs({
    query,
    limit: 30,
  });
  return {
    totalObservedPostings: result.allMatchedJobsCount,
    trendingSkills: result.marketTrends.trendingSkills,
    inDemandRoles: result.marketTrends.inDemandRoles,
    providerReports: result.providerReports,
    fetchedAt: result.fetchedAt,
  };
}
