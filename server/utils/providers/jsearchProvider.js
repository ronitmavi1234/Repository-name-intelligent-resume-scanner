// ============================================================
// utils/providers/jsearchProvider.js — Official JSearch (RapidAPI)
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

export async function fetchJSearchJobs({ query = '', location = '', page = 1 } = {}) {
  const apiKey = process.env.JSEARCH_API_KEY || process.env.RAPIDAPI_KEY;

  if (!apiKey || /^(?:your_|placeholder)/i.test(apiKey)) {
    return {
      provider: 'JSearch',
      status: 'pending_configuration',
      message: 'Set JSEARCH_API_KEY (or RAPIDAPI_KEY) in server/.env to enable JSearch listings.',
      jobs: [],
    };
  }

  try {
    const locText = location && !/^(?:all|any|international)$/i.test(location.trim()) ? ` in ${location.trim()}` : ' in India';
    const q = `${query.trim() || 'Software Engineer'}${locText}`;
    const url = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(q)}&page=${page}&num_pages=1`;

    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          'X-RapidAPI-Key': apiKey.trim(),
          'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
        },
      },
      8000
    );

    if (!res.ok) {
      throw new Error(`JSearch HTTP ${res.status}`);
    }

    const data = await res.json();
    const jobs = (data.data || []).map((job) => {
      const title = job.job_title || 'Untitled Position';
      const company = job.employer_name || 'Company not disclosed';
      const loc = [job.job_city, job.job_state, job.job_country].filter(Boolean).join(', ') || 'Location not specified';
      const desc = stripHtml(job.job_description || '');
      const sal = formatDisclosedSalary(job.job_min_salary, job.job_max_salary, job.job_salary_currency || 'USD');
      const workMode = inferWorkMode(loc, Boolean(job.job_is_remote), desc);

      return {
        id: makeJobId('JSearch', job.job_id, title, company),
        title,
        company,
        companyLogo: job.employer_logo || null,
        location: loc,
        isRemote: Boolean(job.job_is_remote) || workMode === 'Remote',
        workMode,
        salary: sal.salary,
        salaryMin: job.job_min_salary || null,
        salaryMax: job.job_max_salary || null,
        salaryCurrency: sal.salaryDisclosed ? (job.job_salary_currency || 'USD') : null,
        salaryDisclosed: sal.salaryDisclosed,
        employmentType: inferEmploymentType(job.job_employment_type || '', title, desc),
        experienceLevel: inferExperienceLevel(title, desc),
        datePosted: job.job_posted_at_datetime_utc || new Date().toISOString(),
        source: 'JSearch',
        applyUrl: job.job_apply_link || '',
        description: desc,
        requiredSkills: extractSkillsFromJobText(title, desc, job.job_required_skills || []),
        portalSearchLinks: generatePortalSearchLinks(title, loc),
      };
    });

    return { provider: 'JSearch', status: 'active', jobs };
  } catch (err) {
    console.warn('⚠️  JSearch provider error:', err.message);
    return { provider: 'JSearch', status: 'error', message: err.message, jobs: [] };
  }
}
