// ============================================================
// utils/providers/adzunaProvider.js — Official Adzuna Jobs API
// ============================================================
import { fetchWithTimeout } from '../apiCache.js';
import {
  stripHtml,
  extractSkillsFromJobText,
  inferEmploymentType,
  inferExperienceLevel,
  inferWorkMode,
  generatePortalSearchLinks,
  makeJobId,
  formatDisclosedSalary,
} from './jobNormalizer.js';

const COUNTRY_CURRENCY = {
  in: 'INR',
  us: 'USD',
  gb: 'GBP',
  ca: 'CAD',
  au: 'AUD',
  sg: 'SGD',
  de: 'EUR',
};

function detectAdzunaCountry(location = '') {
  const l = String(location || '').toLowerCase();
  if (!l || /india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr|noida|gurgaon/.test(l)) return 'in';
  if (/united states|\busa\b|\bus\b|san francisco|new york|seattle|austin/.test(l)) return 'us';
  if (/united kingdom|\buk\b|london|manchester/.test(l)) return 'gb';
  if (/canada|toronto|vancouver/.test(l)) return 'ca';
  if (/australia|sydney|melbourne/.test(l)) return 'au';
  if (/singapore/.test(l)) return 'sg';
  if (/germany|berlin|munich/.test(l)) return 'de';
  return 'in';
}

export async function fetchAdzunaJobs({ query = '', location = '', page = 1, resultsPerPage = 15 } = {}) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey || /^(?:your_|placeholder)/i.test(appId) || /^(?:your_|placeholder)/i.test(appKey)) {
    return {
      provider: 'Adzuna',
      status: 'pending_configuration',
      message: 'Set ADZUNA_APP_ID and ADZUNA_APP_KEY in server/.env to enable Adzuna listings.',
      jobs: [],
    };
  }

  try {
    const country = detectAdzunaCountry(location);
    const currency = COUNTRY_CURRENCY[country] || 'USD';
    const cleanQuery = query.trim() || 'software engineer';
    const params = new URLSearchParams({
      app_id: appId.trim(),
      app_key: appKey.trim(),
      results_per_page: String(resultsPerPage),
      what: cleanQuery,
    });
    if (location && !/^(?:all|any|international|remote)$/i.test(location.trim())) {
      params.set('where', location.trim());
    }

    const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/${page}?${params.toString()}`;
    const res = await fetchWithTimeout(url, {}, 8000);
    if (!res.ok) {
      throw new Error(`Adzuna HTTP ${res.status}`);
    }
    const data = await res.json();

    const jobs = (data.results || []).map((job) => {
      const title = job.title ? stripHtml(job.title) : 'Untitled Position';
      const company = job.company?.display_name || 'Company not disclosed';
      const loc = job.location?.display_name || location || country.toUpperCase();
      const desc = stripHtml(job.description || '');
      const sal = formatDisclosedSalary(job.salary_min, job.salary_max, currency);
      const workMode = inferWorkMode(loc, false, desc);

      return {
        id: makeJobId('Adzuna', job.id, title, company),
        title,
        company,
        companyLogo: null,
        location: loc,
        isRemote: workMode === 'Remote',
        workMode,
        salary: sal.salary,
        salaryMin: job.salary_min || null,
        salaryMax: job.salary_max || null,
        salaryCurrency: sal.salaryDisclosed ? currency : null,
        salaryDisclosed: sal.salaryDisclosed,
        employmentType: inferEmploymentType(job.contract_time || job.contract_type || '', title, desc),
        experienceLevel: inferExperienceLevel(title, desc),
        datePosted: job.created || new Date().toISOString(),
        source: 'Adzuna',
        applyUrl: job.redirect_url || '',
        description: desc,
        requiredSkills: extractSkillsFromJobText(title, desc),
        portalSearchLinks: generatePortalSearchLinks(title, loc),
      };
    });

    return { provider: 'Adzuna', status: 'active', jobs };
  } catch (err) {
    console.warn('⚠️  Adzuna provider error:', err.message);
    return { provider: 'Adzuna', status: 'error', message: err.message, jobs: [] };
  }
}
