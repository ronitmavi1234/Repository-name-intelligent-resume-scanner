// ============================================================
// utils/providers/remoteJobsProvider.js — Remotive & Arbeitnow public APIs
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

export async function fetchRemotiveJobs({ query = '', limit = 25 } = {}) {
  try {
    const cleanQuery = query.trim();
    const url = cleanQuery
      ? `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(cleanQuery)}&limit=${limit}`
      : `https://remotive.com/api/remote-jobs?limit=${limit}`;

    const res = await fetchWithTimeout(url, {}, 8000);
    if (!res.ok) {
      throw new Error(`Remotive HTTP ${res.status}`);
    }
    const data = await res.json();

    const jobs = (data.jobs || []).map((job) => {
      const title = job.title || 'Untitled Position';
      const company = job.company_name || 'Company not disclosed';
      const loc = job.candidate_required_location || 'Remote (Worldwide)';
      const desc = stripHtml(job.description || '');
      const sal = formatDisclosedSalary(null, null, 'USD', job.salary || '');

      return {
        id: makeJobId('Remotive', String(job.id), title, company),
        title,
        company,
        companyLogo: job.company_logo_url || job.company_logo || null,
        location: loc,
        isRemote: true,
        workMode: 'Remote',
        salary: sal.salary,
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: null,
        salaryDisclosed: sal.salaryDisclosed,
        employmentType: inferEmploymentType(job.job_type || '', title, desc),
        experienceLevel: inferExperienceLevel(title, desc),
        datePosted: job.publication_date || new Date().toISOString(),
        source: 'Remotive',
        applyUrl: job.url || '',
        description: desc,
        requiredSkills: extractSkillsFromJobText(title, desc, job.tags || []),
        portalSearchLinks: generatePortalSearchLinks(title, loc),
      };
    });

    return { provider: 'Remotive', status: 'active', jobs };
  } catch (err) {
    console.warn('⚠️  Remotive provider error:', err.message);
    return { provider: 'Remotive', status: 'error', message: err.message, jobs: [] };
  }
}

export async function fetchArbeitnowJobs({ query = '', limit = 30 } = {}) {
  try {
    const res = await fetchWithTimeout('https://www.arbeitnow.com/api/job-board-api', {}, 8000);
    if (!res.ok) {
      throw new Error(`Arbeitnow HTTP ${res.status}`);
    }
    const data = await res.json();
    const rawList = Array.isArray(data.data) ? data.data : [];

    const terms = query
      .toLowerCase()
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const filtered = terms.length > 0
      ? rawList.filter((job) => {
          const hay = `${job.title || ''} ${job.company_name || ''} ${(job.tags || []).join(' ')}`.toLowerCase();
          return terms.some((t) => hay.includes(t));
        })
      : rawList;

    const jobs = filtered.slice(0, limit).map((job) => {
      const title = job.title || 'Untitled Position';
      const company = job.company_name || 'Company not disclosed';
      const loc = job.location || (job.remote ? 'Remote' : 'International');
      const desc = stripHtml(job.description || '');
      const workMode = inferWorkMode(loc, Boolean(job.remote), desc);
      const createdIso = job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString();

      return {
        id: makeJobId('Arbeitnow', job.slug, title, company),
        title,
        company,
        companyLogo: null,
        location: loc,
        isRemote: Boolean(job.remote) || workMode === 'Remote',
        workMode,
        salary: 'Salary not disclosed',
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: null,
        salaryDisclosed: false,
        employmentType: inferEmploymentType((job.job_types || []).join(' '), title, desc),
        experienceLevel: inferExperienceLevel(title, desc),
        datePosted: createdIso,
        source: 'Arbeitnow',
        applyUrl: job.url || '',
        description: desc,
        requiredSkills: extractSkillsFromJobText(title, desc, job.tags || []),
        portalSearchLinks: generatePortalSearchLinks(title, loc),
      };
    });

    return { provider: 'Arbeitnow', status: 'active', jobs };
  } catch (err) {
    console.warn('⚠️  Arbeitnow provider error:', err.message);
    return { provider: 'Arbeitnow', status: 'error', message: err.message, jobs: [] };
  }
}
