// ============================================================
// utils/providers/joobleProvider.js — Official Jooble REST API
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

export async function fetchJoobleJobs({ query = '', location = '', page = 1 } = {}) {
  const apiKey = process.env.JOOBLE_API_KEY;

  if (!apiKey || /^(?:your_|placeholder)/i.test(apiKey)) {
    return {
      provider: 'Jooble',
      status: 'pending_configuration',
      message: 'Set JOOBLE_API_KEY in server/.env to enable Jooble listings.',
      jobs: [],
    };
  }

  try {
    const url = `https://jooble.org/api/${encodeURIComponent(apiKey.trim())}`;
    const body = {
      keywords: query.trim() || 'software engineer',
      location: location && !/^(?:all|any)$/i.test(location.trim()) ? location.trim() : 'India',
      page: String(page),
    };

    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      8000
    );

    if (!res.ok) {
      throw new Error(`Jooble HTTP ${res.status}`);
    }

    const data = await res.json();
    const jobs = (data.jobs || []).map((job) => {
      const title = stripHtml(job.title || 'Untitled Position');
      const company = job.company || 'Company not disclosed';
      const loc = job.location || body.location;
      const desc = stripHtml(job.snippet || '');
      const sal = formatDisclosedSalary(null, null, 'INR', job.salary || '');
      const workMode = inferWorkMode(loc, false, desc);

      return {
        id: makeJobId('Jooble', job.id, title, company),
        title,
        company,
        companyLogo: null,
        location: loc,
        isRemote: workMode === 'Remote',
        workMode,
        salary: sal.salary,
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: null,
        salaryDisclosed: sal.salaryDisclosed,
        employmentType: inferEmploymentType(job.type || '', title, desc),
        experienceLevel: inferExperienceLevel(title, desc),
        datePosted: job.updated || new Date().toISOString(),
        source: 'Jooble',
        applyUrl: job.link || '',
        description: desc,
        requiredSkills: extractSkillsFromJobText(title, desc),
        portalSearchLinks: generatePortalSearchLinks(title, loc),
      };
    });

    return { provider: 'Jooble', status: 'active', jobs };
  } catch (err) {
    console.warn('⚠️  Jooble provider error:', err.message);
    return { provider: 'Jooble', status: 'error', message: err.message, jobs: [] };
  }
}
