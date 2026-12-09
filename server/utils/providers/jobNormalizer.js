// ============================================================
// utils/providers/jobNormalizer.js — Shared job normalization helpers
// ============================================================
import crypto from 'crypto';

export const TECH_SKILL_DICTIONARY = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'SQL',
  'React', 'Next.js', 'Angular', 'Vue.js', 'Node.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Spring Boot',
  'HTML', 'CSS', 'Tailwind CSS', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Firebase', 'DynamoDB',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Ansible', 'CI/CD', 'Git', 'Linux',
  'REST APIs', 'GraphQL', 'Microservices', 'Kafka', 'Spark', 'Airflow', 'Snowflake', 'dbt',
  'Machine Learning', 'Deep Learning', 'NLP', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'Pandas', 'NumPy',
  'LLM', 'RAG', 'LangChain', 'Vector Databases', 'MLOps', 'Cybersecurity', 'DevSecOps', 'Power BI', 'Tableau',
];

export function stripHtml(html = '') {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(?:p|div|li|br|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractSkillsFromJobText(title = '', description = '', tags = []) {
  const combined = `${title} ${description} ${(Array.isArray(tags) ? tags.join(' ') : '')}`.toLowerCase();
  const found = new Set();

  for (const skill of TECH_SKILL_DICTIONARY) {
    const lower = skill.toLowerCase();
    const escaped = lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = lower.length <= 3 ? new RegExp(`\\b${escaped}\\b`, 'i') : new RegExp(`\\b${escaped}`, 'i');
    if (regex.test(combined)) {
      found.add(skill);
    }
  }

  return Array.from(found).slice(0, 12);
}

export function inferEmploymentType(rawType = '', title = '', description = '') {
  const text = `${rawType} ${title} ${description.slice(0, 400)}`.toLowerCase();
  if (/\bintern(?:ship)?\b/.test(text)) return 'Internship';
  if (/\bpart[\s\-]*time\b/.test(text)) return 'Part-time';
  if (/\bcontract\b|\bfreelance\b/.test(text)) return 'Contract';
  return 'Full-time';
}

export function inferExperienceLevel(title = '', description = '') {
  const text = `${title} ${description.slice(0, 600)}`.toLowerCase();
  if (/\bintern\b|\bfresher\b|\bentry[\s\-]*level\b|\bjunior\b|\b0[\-\s]*2\s*years\b|\bgraduate\b/.test(text)) {
    return 'Fresher / Entry';
  }
  if (/\bsenior\b|\blead\b|\bprincipal\b|\bstaff\b|\barchitect\b|\b5\+\s*years\b|\b7\+\s*years\b/.test(text)) {
    return 'Senior';
  }
  if (/\bmid[\s\-]*level\b|\bintermediate\b|\b2\+\s*years\b|\b3\+\s*years\b|\b4\+\s*years\b/.test(text)) {
    return 'Mid-Level';
  }
  return 'Mid-Level';
}

export function inferWorkMode(location = '', isRemoteFlag = false, description = '') {
  const text = `${location} ${description.slice(0, 400)}`.toLowerCase();
  if (isRemoteFlag || /\bremote\b|\banywhere\b|\bwork from home\b|\bwfh\b/.test(text)) {
    if (/\bhybrid\b/.test(text)) return 'Hybrid';
    return 'Remote';
  }
  if (/\bhybrid\b/.test(text)) return 'Hybrid';
  return 'On-site';
}

export function generatePortalSearchLinks(title = '', location = '') {
  const cleanTitle = String(title || 'Software Engineer').trim();
  const cleanLocation = String(location || 'India').trim();
  return [
    {
      platform: 'LinkedIn',
      icon: 'linkedin',
      url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(cleanTitle)}&location=${encodeURIComponent(cleanLocation)}`,
    },
    {
      platform: 'Indeed',
      icon: 'indeed',
      url: `https://www.indeed.com/jobs?q=${encodeURIComponent(cleanTitle)}&l=${encodeURIComponent(cleanLocation)}`,
    },
    {
      platform: 'Google Jobs',
      icon: 'google',
      url: `https://www.google.com/search?q=${encodeURIComponent(`${cleanTitle} jobs in ${cleanLocation}`)}&ibp=htl;jobs`,
    },
  ];
}

export function makeJobId(source, externalId, title, company) {
  const raw = `${source}:${externalId || `${title}-${company}`}`;
  return `${source.toLowerCase()}-${crypto.createHash('sha1').update(raw).digest('hex').slice(0, 12)}`;
}

export function formatDisclosedSalary(min, max, currency = 'USD', rawSalaryText = '') {
  if (rawSalaryText && typeof rawSalaryText === 'string' && rawSalaryText.trim() && !/not specified|disclosed/i.test(rawSalaryText)) {
    return { salary: rawSalaryText.trim(), salaryDisclosed: true };
  }
  const symbol = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  if (min && max) {
    return {
      salary: `${symbol}${Math.round(min).toLocaleString()} – ${symbol}${Math.round(max).toLocaleString()}`,
      salaryDisclosed: true,
    };
  }
  if (min) {
    return { salary: `From ${symbol}${Math.round(min).toLocaleString()}`, salaryDisclosed: true };
  }
  if (max) {
    return { salary: `Up to ${symbol}${Math.round(max).toLocaleString()}`, salaryDisclosed: true };
  }
  return { salary: 'Salary not disclosed', salaryDisclosed: false };
}
