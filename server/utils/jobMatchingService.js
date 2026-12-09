// ============================================================
// utils/jobMatchingService.js — Smart Resume-to-Job Compatibility Engine
// ============================================================

export const DEFAULT_MATCH_WEIGHTS = {
  technicalSkillMatch: 0.35,
  experienceMatch: 0.20,
  projectRelevance: 0.15,
  educationMatch: 0.10,
  requiredKeywordMatch: 0.10,
  locationPreferenceMatch: 0.10,
};

// Related-skill inference map (distinguished explicitly from skills found verbatim in resume)
const SKILL_INFERENCE_MAP = {
  'react': ['TypeScript', 'Next.js', 'JavaScript', 'Frontend Architecture'],
  'next.js': ['React', 'TypeScript', 'JavaScript'],
  'node.js': ['Express', 'REST APIs', 'JavaScript'],
  'express': ['Node.js', 'REST APIs'],
  'python': ['FastAPI', 'Django', 'Flask', 'Pandas'],
  'machine learning': ['Scikit-learn', 'Pandas', 'NumPy', 'Python'],
  'deep learning': ['PyTorch', 'TensorFlow', 'Machine Learning'],
  'pytorch': ['Deep Learning', 'Python', 'Machine Learning'],
  'tensorflow': ['Deep Learning', 'Python', 'Machine Learning'],
  'sql': ['PostgreSQL', 'MySQL', 'Data Modeling'],
  'postgresql': ['SQL', 'Databases'],
  'mongodb': ['NoSQL', 'Node.js'],
  'docker': ['CI/CD', 'Linux', 'Kubernetes'],
  'kubernetes': ['Docker', 'Cloud Infrastructure', 'DevOps'],
  'aws': ['Cloud Platforms', 'Docker', 'CI/CD'],
  'llm': ['RAG', 'Prompt Engineering', 'AI Integration'],
  'langchain': ['LLM', 'RAG', 'Vector Databases'],
};

function normalizeToken(str = '') {
  return String(str).toLowerCase().replace(/[^a-z0-9+#.]/g, '');
}

function getMatchTier(score) {
  if (score >= 90) return 'Excellent Match';
  if (score >= 75) return 'Strong Match';
  if (score >= 60) return 'Moderate Match';
  return 'Low Match';
}

function extractYearsFromText(text = '') {
  const matches = String(text).match(/(\d+)\+?\s*(?:years?|yrs?)\b/gi) || [];
  let maxYears = 0;
  for (const m of matches) {
    const n = parseInt(m, 10);
    if (!Number.isNaN(n) && n < 40) {
      maxYears = Math.max(maxYears, n);
    }
  }
  return maxYears;
}

/**
 * Evaluates compatibility between an extracted candidate resume and a normalized job listing.
 */
export function matchResumeToJob(
  { resumeText = '', analysis = {}, heatmap = null, preferredLocation = '' } = {},
  job,
  customWeights = {}
) {
  const weights = {
    ...DEFAULT_MATCH_WEIGHTS,
    ...customWeights,
  };

  // Normalize weights so custom weights always sum to 1.0
  const weightSum = Object.values(weights).reduce((acc, w) => acc + (Number(w) || 0), 0) || 1;
  for (const k of Object.keys(weights)) {
    weights[k] = (Number(weights[k]) || 0) / weightSum;
  }

  const textLower = String(resumeText || '').toLowerCase();
  const resumeSkills = Array.from(
    new Set([
      ...(Array.isArray(analysis?.skills) ? analysis.skills : []),
      ...(Array.isArray(heatmap?.extractedProfile?.skills) ? heatmap.extractedProfile.skills : []),
    ])
  );
  const resumeSkillsLower = resumeSkills.map((s) => s.toLowerCase());

  const requiredSkills = Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0
    ? job.requiredSkills
    : ['Problem Solving', 'Git'];

  const resumeMatchedSkills = [];
  const aiInferredSkills = [];
  const missingRequiredSkills = [];

  for (const reqSkill of requiredSkills) {
    const reqLower = reqSkill.toLowerCase();
    const reqNorm = normalizeToken(reqSkill);

    const foundDirect =
      resumeSkillsLower.some((rs) => normalizeToken(rs) === reqNorm || rs.includes(reqLower) || reqLower.includes(rs)) ||
      (reqLower.length >= 3 && textLower.includes(reqLower));

    if (foundDirect) {
      resumeMatchedSkills.push(reqSkill);
      continue;
    }

    // Check if an existing candidate skill strongly implies adjacency (AI-inferred, never claimed as verbatim)
    const inferredFrom = resumeSkills.find((rs) => {
      const related = SKILL_INFERENCE_MAP[rs.toLowerCase()] || [];
      return related.some((rel) => normalizeToken(rel) === reqNorm);
    });

    if (inferredFrom) {
      aiInferredSkills.push({ skill: reqSkill, inferredFrom });
    } else {
      missingRequiredSkills.push(reqSkill);
    }
  }

  // 1. Technical Skill Match (0-100)
  const effectiveSkillHits = resumeMatchedSkills.length + aiInferredSkills.length * 0.55;
  const technicalSkillMatch = Math.min(
    100,
    Math.round((effectiveSkillHits / Math.max(1, requiredSkills.length)) * 100)
  );

  // 2. Experience Match (0-100)
  const candidateYears = extractYearsFromText(`${resumeText} ${analysis?.experience || ''}`);
  const jobExp = job.experienceLevel || 'Mid-Level';
  let experienceMatch = 70;
  if (jobExp === 'Fresher / Entry') {
    experienceMatch = candidateYears >= 0 ? 90 : 75;
  } else if (jobExp === 'Senior') {
    experienceMatch = candidateYears >= 4 ? 92 : candidateYears >= 2 ? 72 : 48;
  } else {
    experienceMatch = candidateYears >= 2 ? 88 : candidateYears >= 1 ? 76 : 62;
  }

  // 3. Project Relevance (0-100)
  const projectsText = [
    ...(heatmap?.extractedProfile?.projects || []),
    resumeText.slice(0, 3000),
  ]
    .join(' ')
    .toLowerCase();
  const projectSkillHits = requiredSkills.filter((sk) => projectsText.includes(sk.toLowerCase())).length;
  const projectRelevance = Math.min(
    100,
    Math.max(40, Math.round(45 + (projectSkillHits / Math.max(1, requiredSkills.length)) * 55))
  );

  // 4. Education Match (0-100)
  const eduText = `${(analysis?.education || []).join(' ')} ${textLower}`.toLowerCase();
  const hasTechDegree = /\b(?:b\.?tech|b\.?e\.?|b\.?s\.?|bachelor|master|m\.?tech|m\.?s\.?|computer science|engineering|mca|bca)\b/.test(eduText);
  const educationMatch = hasTechDegree ? 90 : 68;

  // 5. Required Keyword Match (0-100)
  const jobTitleWords = String(job.title || '')
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'senior', 'junior'].includes(w));
  const titleKeywordHits = jobTitleWords.filter((w) => textLower.includes(w) || resumeSkillsLower.some((s) => s.includes(w))).length;
  const requiredKeywordMatch = jobTitleWords.length > 0
    ? Math.min(100, Math.max(35, Math.round((titleKeywordHits / jobTitleWords.length) * 100)))
    : 70;

  // 6. Location & Work Preference Match (0-100)
  let locationPreferenceMatch = 75;
  const jobLocLower = String(job.location || '').toLowerCase();
  const prefLower = String(preferredLocation || '').toLowerCase();
  if (job.isRemote || job.workMode === 'Remote') {
    locationPreferenceMatch = 95;
  } else if (prefLower && jobLocLower.includes(prefLower)) {
    locationPreferenceMatch = 95;
  } else if (/india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr/.test(jobLocLower) && /india|bengaluru|hyderabad|pune|chennai|mumbai|delhi/.test(textLower)) {
    locationPreferenceMatch = 92;
  } else if (/worldwide|anywhere|global/.test(jobLocLower)) {
    locationPreferenceMatch = 90;
  }

  const compatibilityScore = Math.max(
    15,
    Math.min(
      100,
      Math.round(
        technicalSkillMatch * weights.technicalSkillMatch +
          experienceMatch * weights.experienceMatch +
          projectRelevance * weights.projectRelevance +
          educationMatch * weights.educationMatch +
          requiredKeywordMatch * weights.requiredKeywordMatch +
          locationPreferenceMatch * weights.locationPreferenceMatch
      )
    )
  );

  const matchTier = getMatchTier(compatibilityScore);

  const explanationParts = [];
  if (resumeMatchedSkills.length > 0) {
    explanationParts.push(`Direct resume match on ${resumeMatchedSkills.slice(0, 3).join(', ')}`);
  }
  if (aiInferredSkills.length > 0) {
    explanationParts.push(
      `AI-inferred alignment on ${aiInferredSkills.slice(0, 2).map((a) => `${a.skill} (via ${a.inferredFrom})`).join(', ')}`
    );
  }
  if (missingRequiredSkills.length > 0) {
    explanationParts.push(`Missing: ${missingRequiredSkills.slice(0, 3).join(', ')}`);
  }

  return {
    compatibilityScore,
    matchTier,
    resumeMatchedSkills,
    aiInferredSkills,
    missingRequiredSkills,
    topMatchingSkills: resumeMatchedSkills.slice(0, 3),
    matchExplanation: explanationParts.join(' • ') || 'Evaluated across skills, experience, projects, and role keywords.',
    scoreBreakdown: {
      technicalSkillMatch,
      experienceMatch,
      projectRelevance,
      educationMatch,
      requiredKeywordMatch,
      locationPreferenceMatch,
    },
    weightsUsed: weights,
  };
}
