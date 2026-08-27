// ============================================================
// utils/jobService.js — Job search via the Adzuna API
// ============================================================

/**
 * Searches the Adzuna job board for positions matching the given skills.
 *
 * If the Adzuna API keys are missing or the request fails, an empty array
 * is returned so the rest of the application can continue working.
 *
 * @param {string[]} skills - Array of skill keywords (e.g. ['JavaScript', 'React', 'Node.js'])
 * @returns {Promise<Array<{ title: string, company: string, salary: string, location: string, url: string, applyLinks: Array }>>}
 */
export async function searchJobs(skills = []) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  // Guard: if API credentials are not configured, return an empty list
  if (
    !appId ||
    !appKey ||
    appId === 'your_adzuna_app_id_here' ||
    appKey === 'your_adzuna_app_key_here'
  ) {
    console.warn('⚠️  Adzuna API keys not set — returning mock job data');
    return generateMockJobs(skills);
  }

  try {
    // Use up to the first 3 skills as the search query
    const topSkills = skills.slice(0, 3);
    const query = encodeURIComponent(topSkills.join(' '));

    const url =
      `https://api.adzuna.com/v1/api/jobs/us/search/1` +
      `?app_id=${appId}` +
      `&app_key=${appKey}` +
      `&results_per_page=5` +
      `&what=${query}`;

    console.log(`🔍 Searching Adzuna for: ${topSkills.join(', ')}`);

    const response = await fetch(url);

    if (!response.ok) {
      console.error(`❌ Adzuna API responded with status ${response.status}`);
      return [];
    }

    const data = await response.json();

    // Map the Adzuna response to our simplified job object schema
    const jobs = (data.results || []).map((job) => {
      const title = job.title || 'Untitled Position';
      const location = job.location?.display_name || 'Location not specified';
      return {
        title,
        company: job.company?.display_name || 'Company not listed',
        salary: formatSalary(job.salary_min, job.salary_max),
        location,
        url: job.redirect_url || '#',
        applyLinks: generateApplyLinks(title, location),
      };
    });

    return jobs;
  } catch (error) {
    console.error('❌ Adzuna job search error:', error.message);
    // Return empty array instead of crashing
    return [];
  }
}

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------

/**
 * Generates an array of apply links for major job search platforms.
 *
 * @param {string} title    - Job title
 * @param {string} location - Job location
 * @returns {Array<{ platform: string, url: string, icon: string }>}
 */
function generateApplyLinks(title, location) {
  const encodedTitle = encodeURIComponent(title);
  const encodedLocation = encodeURIComponent(location || 'United States');
  return [
    { platform: 'LinkedIn', url: `https://www.linkedin.com/jobs/search/?keywords=${encodedTitle}&location=${encodedLocation}`, icon: 'linkedin' },
    { platform: 'Indeed', url: `https://www.indeed.com/jobs?q=${encodedTitle}&l=${encodedLocation}`, icon: 'indeed' },
    { platform: 'Google Jobs', url: `https://www.google.com/search?q=${encodeURIComponent(title + ' jobs ' + (location || ''))}&ibp=htl;jobs`, icon: 'google' },
  ];
}

/**
 * Formats a salary range into a human-readable string.
 *
 * @param {number|undefined} min - Minimum salary
 * @param {number|undefined} max - Maximum salary
 * @returns {string} Formatted salary string
 */
function formatSalary(min, max) {
  if (min && max) {
    return `$${Math.round(min).toLocaleString()} – $${Math.round(max).toLocaleString()}`;
  }
  if (min) {
    return `From $${Math.round(min).toLocaleString()}`;
  }
  if (max) {
    return `Up to $${Math.round(max).toLocaleString()}`;
  }
  return 'Salary not specified';
}

/**
 * Returns mock job listings so the app is usable even without Adzuna keys.
 *
 * @param {string[]} skills - Skills used to personalise mock titles
 * @returns {Array} Array of mock job objects
 */
function generateMockJobs(skills) {
  const primarySkill = skills[0] || 'Software';

  const mockData = [
    { title: `${primarySkill} Developer`,              company: 'TechCorp Inc.',       salary: '$90,000 – $130,000',  location: 'San Francisco, CA' },
    { title: `Senior ${primarySkill} Engineer`,         company: 'InnovateTech',        salary: '$120,000 – $160,000', location: 'New York, NY' },
    { title: `Junior ${primarySkill} Developer`,        company: 'StartupXYZ',          salary: '$65,000 – $85,000',   location: 'Austin, TX' },
    { title: `Full-Stack ${primarySkill} Engineer`,     company: 'CloudSolutions',      salary: '$100,000 – $140,000', location: 'Remote' },
    { title: `${primarySkill} Team Lead`,               company: 'Enterprise Systems',  salary: '$140,000 – $180,000', location: 'Seattle, WA' },
  ];

  return mockData.map((job) => ({
    title: job.title,
    company: job.company,
    salary: job.salary,
    location: job.location,
    url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(job.title)}&location=${encodeURIComponent(job.location)}`,
    applyLinks: generateApplyLinks(job.title, job.location),
  }));
}
