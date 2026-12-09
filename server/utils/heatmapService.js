// ============================================================
// utils/heatmapService.js — Section-level Resume Heatmap Analysis
// ============================================================
import OpenAI from 'openai';

let openai = null;
function getClient() {
  if (!openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

export const HEATMAP_SECTIONS = [
  { id: 'personal_information', name: 'Personal Information', weight: 0.08 },
  { id: 'professional_summary', name: 'Professional Summary', weight: 0.09 },
  { id: 'education', name: 'Education', weight: 0.10 },
  { id: 'technical_skills', name: 'Technical Skills', weight: 0.14 },
  { id: 'soft_skills', name: 'Soft Skills', weight: 0.06 },
  { id: 'work_experience', name: 'Work Experience', weight: 0.16 },
  { id: 'internships', name: 'Internships', weight: 0.08 },
  { id: 'projects', name: 'Projects', weight: 0.13 },
  { id: 'certifications', name: 'Certifications', weight: 0.06 },
  { id: 'achievements', name: 'Achievements', weight: 0.05 },
  { id: 'extracurricular_activities', name: 'Extracurricular Activities', weight: 0.05 },
];

const SECTION_HEADING_PATTERNS = {
  professional_summary: /^(?:professional\s+summary|career\s+summary|executive\s+summary|summary|about\s+me|profile|career\s+objective|objective)\b[:\-|\s]*$/i,
  education: /^(?:education|academic\s+background|academic\s+qualifications|qualifications|academics)\b[:\-|\s]*$/i,
  technical_skills: /^(?:technical\s+skills|skills|core\s+skills|tech\s+stack|technologies|tools\s*(?:&|and)\s*technologies|programming\s+languages|competencies)\b[:\-|\s]*$/i,
  soft_skills: /^(?:soft\s+skills|interpersonal\s+skills|personal\s+skills|core\s+competencies|professional\s+skills)\b[:\-|\s]*$/i,
  work_experience: /^(?:work\s+experience|professional\s+experience|experience|employment\s+history|work\s+history|career\s+history)\b[:\-|\s]*$/i,
  internships: /^(?:internships?|internship\s+experience|industrial\s+training|apprenticeships?)\b[:\-|\s]*$/i,
  projects: /^(?:projects?|personal\s+projects|academic\s+projects|key\s+projects|featured\s+projects|selected\s+projects)\b[:\-|\s]*$/i,
  certifications: /^(?:certifications?|certificates?|licenses?\s*(?:&|and)\s*certifications?|professional\s+certifications?|courses?\s*(?:&|and)\s*certifications?)\b[:\-|\s]*$/i,
  achievements: /^(?:achievements?|awards?|honors?\s*(?:&|and)\s*awards?|accomplishments?|recognitions?|scholarships?)\b[:\-|\s]*$/i,
  extracurricular_activities: /^(?:extracurricular\s+activities|extra[\-\s]?curriculars?|activities|volunteering|volunteer\s+experience|leadership\s*(?:&|and)\s*activities|co[\-\s]?curricular\s+activities|community\s+involvement|positions\s+of\s+responsibility)\b[:\-|\s]*$/i,
};

const SOFT_SKILLS_LEXICON = [
  'leadership', 'communication', 'teamwork', 'collaboration', 'problem solving', 'problem-solving',
  'critical thinking', 'time management', 'adaptability', 'mentoring', 'mentorship',
  'stakeholder management', 'agile', 'scrum', 'presentation', 'conflict resolution',
  'decision making', 'creativity', 'ownership', 'cross-functional', 'initiative',
];

const ACTION_VERBS = [
  'architected', 'automated', 'built', 'collaborated', 'created', 'delivered', 'deployed',
  'designed', 'developed', 'engineered', 'established', 'implemented', 'improved', 'increased',
  'integrated', 'launched', 'led', 'maintained', 'managed', 'mentored', 'migrated',
  'optimized', 'orchestrated', 'reduced', 'refactored', 'researched', 'scaled',
  'spearheaded', 'streamlined', 'tested', 'transformed',
];

const TECH_KEYWORDS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'sql', 'nosql',
  'react', 'next.js', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'fastapi',
  'spring boot', 'html', 'css', 'tailwind', 'postgresql', 'mysql', 'mongodb', 'redis',
  'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'terraform', 'ci/cd', 'git', 'github',
  'rest', 'graphql', 'microservices', 'tensorflow', 'pytorch', 'pandas', 'numpy',
  'scikit-learn', 'machine learning', 'deep learning', 'nlp', 'llm', 'linux', 'jest',
];

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getStatusTier(score) {
  if (score >= 80) {
    return { status: 'excellent', statusLabel: 'Excellent', color: 'green' };
  }
  if (score >= 60) {
    return { status: 'good', statusLabel: 'Good (Needs Improvement)', color: 'yellow' };
  }
  if (score >= 40) {
    return { status: 'weak', statusLabel: 'Weak', color: 'orange' };
  }
  return { status: 'poor', statusLabel: 'Poor / Missing', color: 'red' };
}

function countPatternMatches(text, regex) {
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

function countLexiconHits(textLower, lexicon) {
  const hits = [];
  for (const term of lexicon) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = term.length <= 3 ? new RegExp(`\\b${escaped}\\b`, 'i') : new RegExp(`\\b${escaped}`, 'i');
    if (regex.test(textLower)) {
      hits.push(term);
    }
  }
  return hits;
}

function countQuantMetrics(text) {
  const matches = text.match(/\b\d+(?:\.\d+)?%|\$\s?\d[\d,]*(?:[kmbKMB])?|\b\d+(?:\.\d+)?\s*(?:x|ms|s|sec|hrs?|hours?|days?|users?|requests?|req\/s|clients?|projects?|members?|students?|lakhs?|crores?)\b|\b\d+\+/gi);
  return matches ? matches.length : 0;
}

function countBullets(text) {
  const lines = text.split('\n');
  return lines.filter((l) => /^\s*(?:[•\-\*\u2022\u25CF\u25E6]|(?:\d+\.))\s+/.test(l)).length;
}

/**
 * Splits raw resume text into recognized section buckets and extracts fallback signals.
 */
export function extractResumeSections(resumeText = '', analysis = {}) {
  const text = String(resumeText || '').trim();
  const lines = text.split('\n').map((l) => l.trim());
  const nonEmptyLines = lines.filter(Boolean);

  const buckets = {
    header: [],
    professional_summary: [],
    education: [],
    technical_skills: [],
    soft_skills: [],
    work_experience: [],
    internships: [],
    projects: [],
    certifications: [],
    achievements: [],
    extracurricular_activities: [],
  };

  const detectedHeadings = new Set();
  let currentBucket = 'header';

  for (const line of lines) {
    if (!line) continue;

    // Normalize line for heading check (strip leading/trailing symbols)
    const normalizedHeading = line
      .replace(/^[\W_]+|[\W_]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    let matchedSection = null;
    if (normalizedHeading.length > 0 && normalizedHeading.length <= 45) {
      for (const [sectionId, pattern] of Object.entries(SECTION_HEADING_PATTERNS)) {
        if (pattern.test(normalizedHeading)) {
          matchedSection = sectionId;
          break;
        }
      }
    }

    // Handle inline "Section: content" headings like "Technical Skills: React, Node..."
    if (!matchedSection) {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 2 && colonIdx <= 28) {
        const prefix = line.slice(0, colonIdx).trim();
        for (const [sectionId, pattern] of Object.entries(SECTION_HEADING_PATTERNS)) {
          if (pattern.test(prefix)) {
            matchedSection = sectionId;
            const remainder = line.slice(colonIdx + 1).trim();
            if (remainder) {
              buckets[sectionId].push(remainder);
            }
            break;
          }
        }
      }
    }

    if (matchedSection) {
      currentBucket = matchedSection;
      detectedHeadings.add(matchedSection);
      continue;
    }

    buckets[currentBucket].push(line);
  }

  // Extract header/contact info from top lines and whole text
  const topBlock = (buckets.header.length > 0 ? buckets.header : nonEmptyLines.slice(0, 8)).join('\n');
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?\d{3,5}[-.\s]?\d{3,5})/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_%]+|linkedin/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9\-_]+|github/i);
  const portfolioMatch = text.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[^\s)]+|portfolio/i);
  const locationMatch = topBlock.match(/\b(?:India|USA|UK|Canada|Remote|Bangalore|Bengaluru|Hyderabad|Pune|Mumbai|Delhi|Noida|Gurgaon|New York|San Francisco|Seattle|Austin|London|Toronto|CA|NY|TX)\b/i);

  // Extract inline internship lines from work_experience if no dedicated internships heading
  let internshipLines = [...buckets.internships];
  if (internshipLines.length === 0 && buckets.work_experience.length > 0) {
    const expText = buckets.work_experience.join('\n');
    const expBlocks = expText.split(/\n(?=[A-Z])/);
    for (const line of buckets.work_experience) {
      if (/\bintern(?:ship)?\b|\btrainee\b|\bapprentice\b/i.test(line)) {
        internshipLines.push(line);
      }
    }
    if (internshipLines.length > 0 && expBlocks.length > 0) {
      const matchedBlock = expBlocks.find((b) => /\bintern(?:ship)?\b/i.test(b));
      if (matchedBlock && matchedBlock.length > internshipLines.join('\n').length) {
        internshipLines = matchedBlock.split('\n');
      }
    }
  }
  if (internshipLines.length === 0) {
    const globalInternLines = nonEmptyLines.filter((l) => /\bintern(?:ship)?\b/i.test(l));
    internshipLines = globalInternLines;
  }

  // Fallback extraction for other sections if heading wasn't caught explicitly
  const textLower = text.toLowerCase();
  const softSkillHits = countLexiconHits(textLower, SOFT_SKILLS_LEXICON);
  const techSkillHits = countLexiconHits(textLower, TECH_KEYWORDS);
  const mergedTechSkills = Array.from(
    new Set([
      ...(Array.isArray(analysis?.skills) ? analysis.skills : []),
      ...techSkillHits.map((s) => s.replace(/\b\w/g, (c) => c.toUpperCase())),
    ])
  );

  const educationLines = buckets.education.length > 0
    ? buckets.education
    : nonEmptyLines.filter((l) => /\b(?:b\.?tech|b\.?e\.?|b\.?s\.?|bachelor|master|m\.?tech|m\.?s\.?|mca|bca|university|college|institute|cgpa|gpa|high school|diploma)\b/i.test(l));

  const projectLines = buckets.projects.length > 0
    ? buckets.projects
    : nonEmptyLines.filter((l) => /\b(?:project|built a|developed a|github\.com\/|deployed|capstone)\b/i.test(l));

  const certLines = buckets.certifications.length > 0
    ? buckets.certifications
    : nonEmptyLines.filter((l) => /\b(?:certified|certification|certificate|coursera|udemy|aws certified|google cloud|microsoft certified|oracle|cisco|nptel)\b/i.test(l));

  const achievementLines = buckets.achievements.length > 0
    ? buckets.achievements
    : nonEmptyLines.filter((l) => /\b(?:award|winner|finalist|hackathon|dean'?s list|scholarship|rank|merit|gold medal|honor|prize|1st place|2nd place)\b/i.test(l));

  const extraLines = buckets.extracurricular_activities.length > 0
    ? buckets.extracurricular_activities
    : nonEmptyLines.filter((l) => /\b(?:volunteer|club|society|president|coordinator|nss|ncc|ieee|acm|organized|community|sports|debate|mentor)\b/i.test(l));

  const workLines = buckets.work_experience.length > 0
    ? buckets.work_experience
    : nonEmptyLines.filter((l) => /\b(?:engineer|developer|analyst|consultant|manager|associate|worked at|full[\-\s]time)\b/i.test(l));

  const summaryLines = buckets.professional_summary;

  return {
    rawText: text,
    detectedHeadings: Array.from(detectedHeadings),
    contactInfo: {
      name: analysis?.name || (nonEmptyLines[0] && nonEmptyLines[0].length < 60 ? nonEmptyLines[0] : ''),
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      linkedin: linkedinMatch ? linkedinMatch[0] : '',
      github: githubMatch ? githubMatch[0] : '',
      portfolio: portfolioMatch ? portfolioMatch[0] : '',
      location: locationMatch ? locationMatch[0] : '',
      snippet: topBlock.slice(0, 320),
    },
    sections: {
      personal_information: {
        hasHeading: true,
        content: topBlock,
        lines: buckets.header.length > 0 ? buckets.header : nonEmptyLines.slice(0, 6),
      },
      professional_summary: {
        hasHeading: detectedHeadings.has('professional_summary'),
        content: summaryLines.join('\n'),
        lines: summaryLines,
      },
      education: {
        hasHeading: detectedHeadings.has('education'),
        content: educationLines.join('\n'),
        lines: educationLines,
      },
      technical_skills: {
        hasHeading: detectedHeadings.has('technical_skills'),
        content: buckets.technical_skills.join('\n') || mergedTechSkills.join(', '),
        lines: buckets.technical_skills,
        detectedSkills: mergedTechSkills,
      },
      soft_skills: {
        hasHeading: detectedHeadings.has('soft_skills'),
        content: buckets.soft_skills.join('\n'),
        lines: buckets.soft_skills,
        detectedSoftSkills: softSkillHits,
      },
      work_experience: {
        hasHeading: detectedHeadings.has('work_experience'),
        content: workLines.join('\n'),
        lines: workLines,
      },
      internships: {
        hasHeading: detectedHeadings.has('internships'),
        content: internshipLines.join('\n'),
        lines: internshipLines,
      },
      projects: {
        hasHeading: detectedHeadings.has('projects'),
        content: projectLines.join('\n'),
        lines: projectLines,
      },
      certifications: {
        hasHeading: detectedHeadings.has('certifications'),
        content: certLines.join('\n'),
        lines: certLines,
      },
      achievements: {
        hasHeading: detectedHeadings.has('achievements'),
        content: achievementLines.join('\n'),
        lines: achievementLines,
      },
      extracurricular_activities: {
        hasHeading: detectedHeadings.has('extracurricular_activities'),
        content: extraLines.join('\n'),
        lines: extraLines,
      },
    },
    extractedProfile: {
      name: analysis?.name || (nonEmptyLines[0] && nonEmptyLines[0].length < 60 ? nonEmptyLines[0] : 'Candidate'),
      skills: mergedTechSkills,
      softSkills: softSkillHits,
      education: educationLines.slice(0, 6),
      experience: workLines.slice(0, 8),
      internships: internshipLines.slice(0, 6),
      projects: projectLines.slice(0, 8),
      certifications: certLines.slice(0, 6),
      achievements: achievementLines.slice(0, 6),
      extracurriculars: extraLines.slice(0, 6),
    },
  };
}

function buildCriteriaAndWeightedScore(criteria) {
  const weights = {
    contentRelevance: 0.18,
    keywordOptimization: 0.16,
    completeness: 0.18,
    clarity: 0.14,
    quantifiableAchievements: 0.12,
    industryRelevance: 0.12,
    atsCompatibility: 0.10,
  };
  let total = 0;
  for (const [k, w] of Object.entries(weights)) {
    total += (criteria[k] || 0) * w;
  }
  return clampScore(total);
}

/**
 * Evaluates all 11 resume sections deterministically from extracted content.
 */
function evaluateSectionsDeterministically(parsed, analysis = {}) {
  const { contactInfo, sections } = parsed;
  const topTechSkills = (sections.technical_skills.detectedSkills || []).slice(0, 5);
  const skillsLabel = topTechSkills.length > 0 ? topTechSkills.join(', ') : 'core technical tools';

  const evaluated = [];

  // 1. Personal Information
  {
    const presentParts = [
      contactInfo.name && 'Full Name',
      contactInfo.email && 'Email Address',
      contactInfo.phone && 'Phone Number',
      contactInfo.linkedin && 'LinkedIn Profile',
      contactInfo.github && 'GitHub / Portfolio',
      contactInfo.location && 'Location',
    ].filter(Boolean);

    const missingParts = [
      !contactInfo.name && 'Full Name at top',
      !contactInfo.email && 'Professional Email Address',
      !contactInfo.phone && 'Phone Number',
      !contactInfo.linkedin && 'LinkedIn Profile URL',
      !contactInfo.github && 'GitHub or Portfolio Link',
      !contactInfo.location && 'City / Region',
    ].filter(Boolean);

    const isMissing = !contactInfo.email && !contactInfo.phone;
    const completeness = clampScore((presentParts.length / 6) * 100);
    const atsCompatibility = clampScore(
      (contactInfo.email ? 40 : 0) + (contactInfo.phone ? 25 : 0) + (contactInfo.name ? 20 : 0) + (contactInfo.linkedin ? 15 : 0)
    );
    const clarity = clampScore(contactInfo.snippet ? (contactInfo.snippet.length < 300 ? 88 : 72) : 25);
    const contentRelevance = clampScore((presentParts.length >= 4 ? 88 : presentParts.length * 20));
    const keywordOptimization = clampScore((contactInfo.linkedin ? 50 : 20) + (contactInfo.github ? 50 : 20));
    const quantifiableAchievements = clampScore(presentParts.length >= 4 ? 75 : 45);
    const industryRelevance = clampScore((contactInfo.linkedin || contactInfo.github) ? 85 : 50);

    const criteriaScores = {
      contentRelevance,
      keywordOptimization,
      completeness,
      clarity,
      quantifiableAchievements,
      industryRelevance,
      atsCompatibility,
    };
    const score = isMissing ? Math.min(35, buildCriteriaAndWeightedScore(criteriaScores)) : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'personal_information',
      name: 'Personal Information',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: contactInfo.snippet,
      shortExplanation: isMissing
        ? 'Essential contact details (email/phone) could not be detected cleanly.'
        : `Detected ${presentParts.length} of 6 key contact signals (${presentParts.join(', ')}).`,
      whatsGood: presentParts.length > 0 ? presentParts.map((p) => `${p} is present and readable by ATS parsers.`) : ['Header block is present at the top of the document.'],
      whatsMissing: missingParts,
      whatToImprove: missingParts.length > 0
        ? [`Add ${missingParts.join(', ')} in a clean single-line header below your name.`]
        : ['Ensure hyperlinks (LinkedIn, GitHub) use clean readable URLs rather than embedded icons only.'],
      recommendations: [
        'Use a clean text-based header (avoid putting contact info inside images or text boxes that ATS cannot parse).',
        'Include clickable LinkedIn and GitHub/Portfolio links.',
      ],
      rewrittenContent: `${contactInfo.name || '[Your Full Name]'}\n${contactInfo.location || '[City, State]'} | ${contactInfo.phone || '[+1-XXX-XXX-XXXX]'} | ${contactInfo.email || '[your.email@domain.com]'}\nLinkedIn: ${contactInfo.linkedin || 'linkedin.com/in/your-handle'} | GitHub: ${contactInfo.github || 'github.com/your-handle'}`,
    });
  }

  // 2. Professional Summary
  {
    const sec = sections.professional_summary;
    const text = sec.content;
    const words = text.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const techHits = countLexiconHits(text.toLowerCase(), TECH_KEYWORDS);
    const verbHits = countLexiconHits(text.toLowerCase(), ACTION_VERBS);
    const quantCount = countQuantMetrics(text);
    const isMissing = wordCount < 8;

    const criteriaScores = isMissing
      ? { contentRelevance: 15, keywordOptimization: 10, completeness: 10, clarity: 20, quantifiableAchievements: 5, industryRelevance: 15, atsCompatibility: 20 }
      : {
          contentRelevance: clampScore(55 + (wordCount >= 25 ? 25 : wordCount) + (techHits.length > 0 ? 15 : 0)),
          keywordOptimization: clampScore(35 + techHits.length * 14),
          completeness: clampScore(wordCount >= 30 && wordCount <= 85 ? 92 : wordCount >= 18 ? 72 : 50),
          clarity: clampScore(wordCount <= 90 ? 86 : 64),
          quantifiableAchievements: clampScore(35 + quantCount * 28),
          industryRelevance: clampScore(45 + techHits.length * 12 + verbHits.length * 8),
          atsCompatibility: clampScore((sec.hasHeading ? 45 : 20) + (wordCount >= 20 ? 45 : 20)),
        };

    const score = isMissing ? 18 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'professional_summary',
      name: 'Professional Summary',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 320),
      shortExplanation: isMissing
        ? 'No dedicated Professional Summary or Career Objective section was found.'
        : `Summary contains ${wordCount} words, ${techHits.length} technical keyword(s), and ${quantCount} metric(s).`,
      whatsGood: isMissing
        ? []
        : [
            sec.hasHeading ? 'Uses a clear ATS-recognized Summary/Objective heading.' : 'Summary statement is present.',
            ...(techHits.length > 0 ? [`Highlights domain keywords: ${techHits.slice(0, 4).join(', ')}.`] : []),
            ...(wordCount >= 25 && wordCount <= 80 ? ['Concise length (25–80 words) ideal for quick recruiter scanning.'] : []),
          ],
      whatsMissing: [
        ...(isMissing ? ['A 2–4 sentence Professional Summary at the top of the resume.'] : []),
        ...(quantCount === 0 ? ['Measurable career highlight or years-of-experience metric in the summary.'] : []),
        ...(techHits.length < 2 ? ['Role-specific technical keywords aligned with your target job.'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add a 3-line summary immediately below Personal Information stating your role focus, core stack, and strongest impact.'
          : wordCount > 90
          ? 'Tighten the summary to 40–70 words so recruiters can scan it in 6 seconds.'
          : 'Lead with your target title, top 3–4 skills, and one concrete outcome.',
      ],
      recommendations: [
        'Follow the formula: [Role/Level] + [Core Skills] + [Measurable Outcome or Focus Area].',
        'Avoid generic clichés ("hardworking team player") in favor of concrete technical focus.',
      ],
      rewrittenContent: `Results-driven ${analysis?.recommendedRoles?.[0] || 'Software Professional'} skilled in ${skillsLabel}. Proven track record of building reliable solutions and collaborating across technical teams to deliver measurable user and engineering value.`,
    });
  }

  // 3. Education
  {
    const sec = sections.education;
    const text = sec.content;
    const lower = text.toLowerCase();
    const hasDegree = /\b(?:b\.?tech|b\.?e\.?|b\.?s\.?|bachelor|master|m\.?tech|m\.?s\.?|mca|bca|phd|diploma)\b/i.test(text);
    const hasInstitution = /\b(?:university|college|institute|school|academy|iit|nit)\b/i.test(text);
    const hasYear = /\b(?:19|20)\d{2}\b/.test(text);
    const hasGpa = /\b(?:cgpa|gpa|percentage|%|\d\.\d+\s*\/\s*(?:4|10))\b/i.test(text);
    const hasCoursework = /\b(?:coursework|data structures|algorithms|operating systems|database|machine learning)\b/i.test(lower);
    const isMissing = !sec.hasHeading && !hasDegree && !hasInstitution;

    const criteriaScores = isMissing
      ? { contentRelevance: 15, keywordOptimization: 10, completeness: 10, clarity: 20, quantifiableAchievements: 0, industryRelevance: 15, atsCompatibility: 15 }
      : {
          contentRelevance: clampScore((hasDegree ? 50 : 20) + (hasInstitution ? 40 : 10)),
          keywordOptimization: clampScore((hasDegree ? 45 : 15) + (hasCoursework ? 45 : 20)),
          completeness: clampScore((hasDegree ? 30 : 0) + (hasInstitution ? 25 : 0) + (hasYear ? 25 : 0) + (hasGpa ? 20 : 0)),
          clarity: clampScore(sec.hasHeading ? 88 : 60),
          quantifiableAchievements: clampScore(hasGpa ? 88 : 42),
          industryRelevance: clampScore((hasDegree ? 60 : 30) + (hasCoursework ? 35 : 15)),
          atsCompatibility: clampScore((sec.hasHeading ? 50 : 20) + (hasDegree ? 30 : 10) + (hasYear ? 20 : 0)),
        };

    const score = isMissing ? 15 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'education',
      name: 'Education',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 320),
      shortExplanation: isMissing
        ? 'No Education section or academic degree information was identified.'
        : `Found ${hasDegree ? 'degree details' : 'academic entries'}${hasYear ? ' with dates' : ''}${hasGpa ? ' and academic score' : ''}.`,
      whatsGood: [
        ...(sec.hasHeading ? ['Clearly labeled Education section.'] : []),
        ...(hasDegree ? ['Degree / qualification is explicitly stated.'] : []),
        ...(hasInstitution ? ['Institution name is included.'] : []),
        ...(hasGpa ? ['Includes GPA/CGPA or percentage metric.'] : []),
      ],
      whatsMissing: [
        ...(isMissing ? ['Degree title, university/college name, and graduation year.'] : []),
        ...(!hasYear && !isMissing ? ['Graduation year or expected completion date.'] : []),
        ...(!hasGpa && !isMissing ? ['GPA/CGPA (if strong, e.g., >= 3.3/4.0 or 7.5/10).'] : []),
        ...(!hasCoursework && !isMissing ? ['Relevant coursework (helpful for freshers/early career).'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add an Education section listing your degree, institution, graduation year, and key coursework.'
          : 'Format each entry consistently: Degree & Major | Institution | Year | GPA/Coursework.',
      ],
      recommendations: [
        'List education in reverse chronological order.',
        'Include relevant technical coursework if targeting entry-level or internship roles.',
      ],
      rewrittenContent: text
        ? `${text.split('\n').slice(0, 3).join('\n')}${!hasCoursework ? '\nRelevant Coursework: Data Structures & Algorithms, Database Management Systems, Operating Systems' : ''}`
        : 'Bachelor of Technology (B.Tech) in Computer Science | [University Name] | [2021 – 2025]\nCGPA: [X.X/10.0] | Relevant Coursework: Data Structures, Algorithms, DBMS, Computer Networks',
    });
  }

  // 4. Technical Skills
  {
    const sec = sections.technical_skills;
    const skills = sec.detectedSkills || [];
    const count = skills.length;
    const text = sec.content;
    const hasCategories = /:|languages|frameworks|databases|tools|cloud/i.test(text);
    const isMissing = !sec.hasHeading && count < 2;

    const criteriaScores = isMissing
      ? { contentRelevance: 20, keywordOptimization: 15, completeness: 10, clarity: 20, quantifiableAchievements: 10, industryRelevance: 20, atsCompatibility: 15 }
      : {
          contentRelevance: clampScore(40 + Math.min(55, count * 6)),
          keywordOptimization: clampScore(35 + Math.min(60, count * 6)),
          completeness: clampScore(count >= 10 ? 94 : count >= 6 ? 80 : count >= 3 ? 60 : 38),
          clarity: clampScore((sec.hasHeading ? 50 : 25) + (hasCategories ? 42 : 25)),
          quantifiableAchievements: clampScore(hasCategories ? 78 : 55),
          industryRelevance: clampScore(38 + Math.min(58, count * 6)),
          atsCompatibility: clampScore((sec.hasHeading ? 55 : 25) + Math.min(45, count * 5)),
        };

    const score = isMissing ? 20 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'technical_skills',
      name: 'Technical Skills',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 320),
      shortExplanation: isMissing
        ? 'No clear Technical Skills section or sufficient technical keywords detected.'
        : `Detected ${count} technical skill(s)${hasCategories ? ' with structured grouping' : ' (uncategorized list)'}.`,
      whatsGood: [
        ...(sec.hasHeading ? ['Dedicated Skills section improves ATS keyword indexing.'] : []),
        ...(count >= 5 ? [`Strong breadth of ${count} technical skills identified (${skills.slice(0, 5).join(', ')}).`] : []),
        ...(hasCategories ? ['Skills are grouped into readable categories.'] : []),
      ],
      whatsMissing: [
        ...(count < 5 ? ['Core tools, frameworks, databases, and version control/cloud tools relevant to your target role.'] : []),
        ...(!hasCategories ? ['Categorization (Languages, Frameworks, Databases, Cloud/DevOps Tools).'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add a dedicated "Technical Skills" section organized by category.'
          : !hasCategories
          ? 'Group skills by category (Languages, Frameworks, Databases, Tools) instead of a flat comma-separated block.'
          : 'Prioritize skills that match your target job description at the front of each category.',
      ],
      recommendations: [
        'Use exact industry-standard skill names (e.g., "PostgreSQL", "TypeScript", "Docker") for ATS matching.',
        'Avoid proficiency star ratings or progress bars that ATS parsers cannot read.',
      ],
      rewrittenContent: count > 0
        ? `Technical Skills:\n• Core Technologies: ${skills.slice(0, 6).join(', ')}\n${skills.length > 6 ? `• Additional Tools & Stack: ${skills.slice(6, 14).join(', ')}` : '• Practices & Tools: Git, REST APIs, Unit Testing'}`
        : 'Technical Skills:\n• Languages: [e.g., Python, JavaScript, SQL]\n• Frameworks & Libraries: [e.g., React, Node.js, Express]\n• Databases & Tools: [e.g., PostgreSQL, Git, Docker]',
    });
  }

  // 5. Soft Skills
  {
    const sec = sections.soft_skills;
    const hits = sec.detectedSoftSkills || [];
    const isMissing = !sec.hasHeading && hits.length === 0;

    const criteriaScores = isMissing
      ? { contentRelevance: 20, keywordOptimization: 15, completeness: 15, clarity: 25, quantifiableAchievements: 15, industryRelevance: 25, atsCompatibility: 20 }
      : {
          contentRelevance: clampScore(45 + Math.min(45, hits.length * 12)),
          keywordOptimization: clampScore(35 + Math.min(55, hits.length * 14)),
          completeness: clampScore((sec.hasHeading ? 45 : 20) + Math.min(50, hits.length * 12)),
          clarity: clampScore(sec.hasHeading ? 85 : 62),
          quantifiableAchievements: clampScore(45 + Math.min(35, hits.length * 8)),
          industryRelevance: clampScore(50 + Math.min(40, hits.length * 10)),
          atsCompatibility: clampScore((sec.hasHeading ? 50 : 25) + Math.min(45, hits.length * 11)),
        };

    const score = isMissing ? 24 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'soft_skills',
      name: 'Soft Skills',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: sec.content.slice(0, 260) || (hits.length > 0 ? `Detected in resume context: ${hits.join(', ')}` : ''),
      shortExplanation: isMissing
        ? 'No explicit Soft Skills or behavioral collaboration indicators found.'
        : `Identified ${hits.length} soft skill signal(s): ${hits.slice(0, 5).join(', ')}.`,
      whatsGood: hits.length > 0
        ? [`Demonstrates soft skills (${hits.slice(0, 4).join(', ')}) aligned with team collaboration.`]
        : [],
      whatsMissing: [
        ...(hits.length < 3 ? ['Evidence of leadership, cross-functional communication, mentoring, or stakeholder collaboration.'] : []),
        ...(!sec.hasHeading ? ['Optional concise Soft Skills / Core Competencies grouping or behavioral evidence inside bullets.'] : []),
      ],
      whatToImprove: [
        'Back up soft skills with concrete examples in your Experience or Projects bullets (e.g., "Mentored 3 junior teammates", "Led sprint planning").',
      ],
      recommendations: [
        'Prefer action-backed soft skills ("Collaborated with 4-person design & backend team") over isolated buzzwords.',
      ],
      rewrittenContent: `Core Competencies: ${hits.length > 0 ? hits.slice(0, 5).join(', ') : 'Cross-functional Collaboration, Technical Communication, Problem Solving, Agile Delivery'}`,
    });
  }

  // 6. Work Experience
  {
    const sec = sections.work_experience;
    const text = sec.content;
    const words = text.split(/\s+/).filter(Boolean).length;
    const bullets = countBullets(text);
    const quantCount = countQuantMetrics(text);
    const verbs = countLexiconHits(text.toLowerCase(), ACTION_VERBS);
    const hasDates = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20\d{2}|present)\b/i.test(text);
    const isMissing = !sec.hasHeading && words < 15;

    const criteriaScores = isMissing
      ? { contentRelevance: 15, keywordOptimization: 15, completeness: 10, clarity: 20, quantifiableAchievements: 5, industryRelevance: 20, atsCompatibility: 15 }
      : {
          contentRelevance: clampScore(45 + Math.min(45, words / 3)),
          keywordOptimization: clampScore(35 + Math.min(55, countLexiconHits(text.toLowerCase(), TECH_KEYWORDS).length * 10 + verbs.length * 5)),
          completeness: clampScore((sec.hasHeading ? 35 : 15) + (hasDates ? 30 : 0) + (bullets >= 3 ? 30 : bullets * 10)),
          clarity: clampScore((bullets >= 2 ? 50 : 25) + (verbs.length >= 3 ? 40 : verbs.length * 12)),
          quantifiableAchievements: clampScore(25 + Math.min(70, quantCount * 22)),
          industryRelevance: clampScore(45 + Math.min(50, verbs.length * 8 + quantCount * 10)),
          atsCompatibility: clampScore((sec.hasHeading ? 50 : 20) + (hasDates ? 30 : 0) + (bullets >= 2 ? 20 : 5)),
        };

    const score = isMissing ? 20 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'work_experience',
      name: 'Work Experience',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 360),
      shortExplanation: isMissing
        ? 'No dedicated Work Experience section detected (if you are a student/fresher, strengthen Internships & Projects).'
        : `Found ${bullets} bullet point(s), ${verbs.length} action verb(s), and ${quantCount} quantifiable metric(s).`,
      whatsGood: isMissing
        ? []
        : [
            ...(sec.hasHeading ? ['Dedicated Work Experience heading detected.'] : []),
            ...(verbs.length >= 3 ? [`Uses strong action verbs (${verbs.slice(0, 4).join(', ')}).`] : []),
            ...(quantCount >= 1 ? [`Includes ${quantCount} quantified impact metric(s).`] : []),
            ...(hasDates ? ['Includes employment timeline/dates.'] : []),
          ],
      whatsMissing: [
        ...(isMissing ? ['Professional roles, company names, employment dates, and impact-driven bullet points.'] : []),
        ...(quantCount === 0 && !isMissing ? ['Quantifiable results (%, latency reduction, revenue/users impacted).'] : []),
        ...(bullets < 2 && !isMissing ? ['Structured bullet points starting with strong action verbs.'] : []),
        ...(!hasDates && !isMissing ? ['Clear start and end dates (Month Year – Month Year).'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Include part-time roles, freelance work, or internships clearly with dates and deliverables.'
          : 'Rewrite responsibilities as XYZ impact bullets: "Accomplished [X] as measured by [Y], by doing [Z]".',
      ],
      recommendations: [
        'Start every bullet with a past-tense action verb (Engineered, Optimized, Automated).',
        'Aim for 3–5 concise bullets per role with at least 1–2 measurable metrics.',
      ],
      rewrittenContent: text
        ? `• Engineered and maintained core application features using ${skillsLabel}, improving workflow reliability and code maintainability.\n• Collaborated with cross-functional team members to deliver sprint milestones on schedule and resolve production bottlenecks.`
        : '[Job Title] | [Company Name] | [Month Year – Month Year]\n• Developed and deployed [system/feature] using [technologies], improving [measurable outcome].\n• Collaborated across [team/function] to streamline [process] and uphold code quality.',
    });
  }

  // 7. Internships
  {
    const sec = sections.internships;
    const text = sec.content;
    const words = text.split(/\s+/).filter(Boolean).length;
    const quantCount = countQuantMetrics(text);
    const verbs = countLexiconHits(text.toLowerCase(), ACTION_VERBS);
    const isMissing = words < 6;

    const criteriaScores = isMissing
      ? { contentRelevance: 15, keywordOptimization: 15, completeness: 10, clarity: 20, quantifiableAchievements: 5, industryRelevance: 20, atsCompatibility: 15 }
      : {
          contentRelevance: clampScore(50 + Math.min(40, words / 2)),
          keywordOptimization: clampScore(40 + Math.min(50, countLexiconHits(text.toLowerCase(), TECH_KEYWORDS).length * 12 + verbs.length * 6)),
          completeness: clampScore((sec.hasHeading ? 45 : 25) + (words >= 25 ? 45 : words)),
          clarity: clampScore(50 + Math.min(40, verbs.length * 10)),
          quantifiableAchievements: clampScore(30 + Math.min(65, quantCount * 24)),
          industryRelevance: clampScore(55 + Math.min(40, verbs.length * 8)),
          atsCompatibility: clampScore((sec.hasHeading ? 55 : 30) + (words >= 20 ? 35 : 15)),
        };

    const score = isMissing ? 15 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'internships',
      name: 'Internships',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 320),
      shortExplanation: isMissing
        ? 'No internship experience was detected in the resume.'
        : `Internship details detected (${words} words, ${quantCount} metric(s)).`,
      whatsGood: isMissing
        ? []
        : [
            sec.hasHeading ? 'Dedicated Internships section makes early-career experience easy to spot.' : 'Internship experience is mentioned in your resume.',
            ...(verbs.length > 0 ? [`Highlights hands-on contributions (${verbs.slice(0, 3).join(', ')}).`] : []),
          ],
      whatsMissing: [
        ...(isMissing ? ['Practical industry internship, externship, or open-source apprenticeship experience.'] : []),
        ...(quantCount === 0 && !isMissing ? ['Measurable deliverable or efficiency gain from your internship.'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'If you have completed any virtual internships, summer training, or open-source programs, highlight them under Internships; otherwise compensate with strong production-grade Projects.'
          : 'Specify the tech stack used, team context, and concrete feature/metric you delivered during the internship.',
      ],
      recommendations: [
        'Include company/organization, role title, duration, and 2–3 impact bullets per internship.',
      ],
      rewrittenContent: text
        ? `${text.split('\n').slice(0, 2).join('\n')}\n• Built and tested modular features using ${skillsLabel}, contributing directly to sprint deliverables.`
        : '[Role] Intern | [Organization] | [Month Year – Month Year]\n• Implemented [module/pipeline] using [core technologies], supporting team delivery goals.',
    });
  }

  // 8. Projects
  {
    const sec = sections.projects;
    const text = sec.content;
    const words = text.split(/\s+/).filter(Boolean).length;
    const techHits = countLexiconHits(text.toLowerCase(), TECH_KEYWORDS);
    const quantCount = countQuantMetrics(text);
    const verbs = countLexiconHits(text.toLowerCase(), ACTION_VERBS);
    const hasLinks = /github\.com|https?:\/\/|live demo|deployed/i.test(text);
    const isMissing = !sec.hasHeading && words < 12;

    const criteriaScores = isMissing
      ? { contentRelevance: 15, keywordOptimization: 15, completeness: 10, clarity: 20, quantifiableAchievements: 5, industryRelevance: 20, atsCompatibility: 15 }
      : {
          contentRelevance: clampScore(45 + Math.min(48, words / 2.5)),
          keywordOptimization: clampScore(30 + Math.min(65, techHits.length * 10)),
          completeness: clampScore((sec.hasHeading ? 35 : 15) + (techHits.length >= 3 ? 35 : techHits.length * 10) + (hasLinks ? 25 : 5)),
          clarity: clampScore(45 + Math.min(45, verbs.length * 10)),
          quantifiableAchievements: clampScore(25 + Math.min(70, quantCount * 22)),
          industryRelevance: clampScore(45 + Math.min(50, techHits.length * 8 + (hasLinks ? 15 : 0))),
          atsCompatibility: clampScore((sec.hasHeading ? 50 : 20) + Math.min(45, techHits.length * 8)),
        };

    const score = isMissing ? 18 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'projects',
      name: 'Projects',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 360),
      shortExplanation: isMissing
        ? 'No dedicated Projects section found to demonstrate hands-on engineering work.'
        : `Projects section includes ${techHits.length} technical keyword(s), ${quantCount} metric(s)${hasLinks ? ', and repository/live links' : ''}.`,
      whatsGood: isMissing
        ? []
        : [
            ...(sec.hasHeading ? ['Dedicated Projects section is present.'] : []),
            ...(techHits.length >= 2 ? [`Showcases practical stack usage (${techHits.slice(0, 5).join(', ')}).`] : []),
            ...(hasLinks ? ['Includes live deployment or GitHub links for verification.'] : []),
          ],
      whatsMissing: [
        ...(isMissing ? ['2–3 technical projects detailing problem solved, tech stack, and outcome.'] : []),
        ...(!hasLinks && !isMissing ? ['GitHub repository or live demo links for each project.'] : []),
        ...(quantCount === 0 && !isMissing ? ['Scale/performance metrics (users, accuracy, latency, dataset size, test coverage).'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add 2–3 well-documented projects with Problem -> Architecture/Stack -> Measurable Result.'
          : 'Include architecture decisions, tech stack tags, and a quantifiable outcome for every project.',
      ],
      recommendations: [
        'Highlight 2–4 high-signal projects rather than many trivial tutorials.',
        'Include GitHub/demo links and highlight deployment or testing.',
      ],
      rewrittenContent: text
        ? `${text.split('\n')[0] || 'Featured Project'} | Tech Stack: ${skillsLabel}\n• Designed and built end-to-end solution with clean modular architecture, automated validation, and documented GitHub repository.`
        : '[Project Name] | [Tech Stack: React, Node.js, PostgreSQL] | [GitHub / Live Link]\n• Built [core functionality] solving [problem], implementing [key technical feature] and achieving [measurable metric].',
    });
  }

  // 9. Certifications
  {
    const sec = sections.certifications;
    const text = sec.content;
    const lines = sec.lines.filter((l) => l.length > 3);
    const isMissing = !sec.hasHeading && lines.length === 0;

    const criteriaScores = isMissing
      ? { contentRelevance: 20, keywordOptimization: 15, completeness: 10, clarity: 25, quantifiableAchievements: 10, industryRelevance: 20, atsCompatibility: 20 }
      : {
          contentRelevance: clampScore(55 + Math.min(40, lines.length * 15)),
          keywordOptimization: clampScore(50 + Math.min(40, lines.length * 14)),
          completeness: clampScore((sec.hasHeading ? 45 : 25) + Math.min(50, lines.length * 16)),
          clarity: clampScore(sec.hasHeading ? 85 : 62),
          quantifiableAchievements: clampScore(/\b20\d{2}\b/.test(text) ? 80 : 52),
          industryRelevance: clampScore(55 + Math.min(40, lines.length * 14)),
          atsCompatibility: clampScore((sec.hasHeading ? 55 : 30) + Math.min(40, lines.length * 13)),
        };

    const score = isMissing ? 22 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'certifications',
      name: 'Certifications',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 280),
      shortExplanation: isMissing
        ? 'No industry or platform certifications detected.'
        : `Detected ${lines.length} certification/credential entry(ies).`,
      whatsGood: isMissing
        ? []
        : [
            sec.hasHeading ? 'Dedicated Certifications section improves credibility.' : 'Certifications are referenced in the resume.',
            `Lists ${lines.length} credential(s).`,
          ],
      whatsMissing: [
        ...(isMissing ? ['Relevant industry certifications (e.g., AWS, Google, Microsoft, Meta, Coursera, or domain credentials).'] : []),
        ...(!/\b20\d{2}\b/.test(text) && !isMissing ? ['Issuing organization and completion year for each certificate.'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add recognized technical certifications or verified specializations aligned with your target role.'
          : 'Include issuer name, completion date, and credential verification link where applicable.',
      ],
      recommendations: [
        'Prioritize recognized vendor/cloud/role-relevant certifications over generic completion badges.',
      ],
      rewrittenContent: text
        ? `${lines.slice(0, 3).map((l) => `• ${l.replace(/^[•\-*]\s*/, '')}`).join('\n')}`
        : 'Certifications:\n• [Certification Name] — [Issuing Organization] ([Year])',
    });
  }

  // 10. Achievements
  {
    const sec = sections.achievements;
    const text = sec.content;
    const lines = sec.lines.filter((l) => l.length > 4);
    const quantCount = countQuantMetrics(text);
    const isMissing = !sec.hasHeading && lines.length === 0;

    const criteriaScores = isMissing
      ? { contentRelevance: 15, keywordOptimization: 15, completeness: 10, clarity: 20, quantifiableAchievements: 5, industryRelevance: 20, atsCompatibility: 15 }
      : {
          contentRelevance: clampScore(55 + Math.min(40, lines.length * 14)),
          keywordOptimization: clampScore(45 + Math.min(45, lines.length * 12)),
          completeness: clampScore((sec.hasHeading ? 45 : 25) + Math.min(50, lines.length * 15)),
          clarity: clampScore(sec.hasHeading ? 84 : 62),
          quantifiableAchievements: clampScore(45 + Math.min(50, quantCount * 22 + lines.length * 10)),
          industryRelevance: clampScore(55 + Math.min(35, lines.length * 12)),
          atsCompatibility: clampScore((sec.hasHeading ? 50 : 25) + Math.min(45, lines.length * 14)),
        };

    const score = isMissing ? 18 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'achievements',
      name: 'Achievements',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 280),
      shortExplanation: isMissing
        ? 'No Awards, Honors, or Achievements section detected.'
        : `Detected ${lines.length} achievement/award signal(s).`,
      whatsGood: isMissing
        ? []
        : [
            sec.hasHeading ? 'Dedicated Achievements / Honors section highlights differentiators.' : 'Notable accomplishments appear in the resume.',
            ...(quantCount > 0 ? ['Includes concrete rankings or numeric proof.'] : []),
          ],
      whatsMissing: [
        ...(isMissing ? ['Hackathon placements, scholarships, competitive programming ranks, academic honors, or performance awards.'] : []),
        ...(quantCount === 0 && !isMissing ? ['Scale context (e.g., "Top 5 out of 200 teams", "99th percentile").'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add an Achievements section showcasing measurable wins, competitions, scholarships, or recognitions.'
          : 'Add cohort size or ranking context to make every achievement immediately meaningful to recruiters.',
      ],
      recommendations: [
        'Quantify selectivity (e.g., "Selected among top 2% of 1,500+ applicants").',
      ],
      rewrittenContent: text
        ? `${lines.slice(0, 3).map((l) => `• ${l.replace(/^[•\-*]\s*/, '')}`).join('\n')}`
        : 'Achievements:\n• [Award / Hackathon / Recognition] — Ranked [position/percentile] among [total participants/cohort] ([Year])',
    });
  }

  // 11. Extracurricular Activities
  {
    const sec = sections.extracurricular_activities;
    const text = sec.content;
    const lines = sec.lines.filter((l) => l.length > 4);
    const isMissing = !sec.hasHeading && lines.length === 0;

    const criteriaScores = isMissing
      ? { contentRelevance: 20, keywordOptimization: 15, completeness: 10, clarity: 25, quantifiableAchievements: 10, industryRelevance: 20, atsCompatibility: 20 }
      : {
          contentRelevance: clampScore(50 + Math.min(42, lines.length * 14)),
          keywordOptimization: clampScore(45 + Math.min(42, lines.length * 12)),
          completeness: clampScore((sec.hasHeading ? 45 : 25) + Math.min(48, lines.length * 14)),
          clarity: clampScore(sec.hasHeading ? 84 : 62),
          quantifiableAchievements: clampScore(40 + Math.min(45, countQuantMetrics(text) * 20 + lines.length * 8)),
          industryRelevance: clampScore(50 + Math.min(38, lines.length * 12)),
          atsCompatibility: clampScore((sec.hasHeading ? 50 : 25) + Math.min(45, lines.length * 14)),
        };

    const score = isMissing ? 20 : buildCriteriaAndWeightedScore(criteriaScores);
    const tier = getStatusTier(score);

    evaluated.push({
      id: 'extracurricular_activities',
      name: 'Extracurricular Activities',
      score,
      ...tier,
      isMissing,
      criteriaScores,
      extractedSnippet: text.slice(0, 280),
      shortExplanation: isMissing
        ? 'No Extracurricular Activities, Volunteering, or Leadership roles detected.'
        : `Detected ${lines.length} leadership/extracurricular item(s).`,
      whatsGood: isMissing
        ? []
        : [
            sec.hasHeading ? 'Dedicated Extracurricular / Leadership section included.' : 'Community or leadership involvement is referenced.',
            'Shows initiative and teamwork outside formal coursework/work.',
          ],
      whatsMissing: [
        ...(isMissing ? ['Student clubs, technical societies, volunteering, event organization, or open-source community roles.'] : []),
      ],
      whatToImprove: [
        isMissing
          ? 'Add 1–3 high-impact leadership, mentoring, or community activities if relevant to your career stage.'
          : 'Highlight leadership scope and outcomes (e.g., "Organized coding workshop for 120+ peers").',
      ],
      recommendations: [
        'Focus on activities demonstrating leadership, organization, mentoring, or technical community impact.',
      ],
      rewrittenContent: text
        ? `${lines.slice(0, 3).map((l) => `• ${l.replace(/^[•\-*]\s*/, '')}`).join('\n')}`
        : 'Extracurricular Activities:\n• [Role, e.g., Technical Lead] — [Club / Society / Community], organized workshops and mentored peers ([Year])',
    });
  }

  return evaluated;
}

/**
 * Computes the full Resume Heatmap analysis (deterministic core + optional OpenAI enrichment).
 */
export async function analyzeResumeHeatmap({ resumeText = '', analysis = {} }) {
  const parsed = extractResumeSections(resumeText, analysis);
  let sections = evaluateSectionsDeterministically(parsed, analysis);

  // Optional OpenAI enrichment for richer explanations & rewrites while keeping transparent rubric scores
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here' && resumeText.trim().length > 0) {
    try {
      const client = getClient();
      const compactSections = sections.map((s) => ({
        id: s.id,
        name: s.name,
        score: s.score,
        isMissing: s.isMissing,
        extractedSnippet: s.extractedSnippet,
      }));

      const completion = await client.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are an expert ATS Resume Auditor. Refine the qualitative feedback for each of the 11 resume sections strictly based on the actual resume text provided.
CRITICAL RULES:
- Never fabricate companies, degrees, metrics, or skills not present in the resume.
- If a section is missing, clearly mark what is missing and provide a placeholder template (using [brackets]) in rewrittenContent.
- Return ONLY valid JSON with key "sections" containing objects keyed by "id".`,
          },
          {
            role: 'user',
            content: `Resume Text:\n${resumeText.slice(0, 6000)}\n\nInitial Section Audit:\n${JSON.stringify(compactSections)}\n\nReturn JSON:\n{\n  "sections": [\n    {\n      "id": "section_id",\n      "shortExplanation": "1-2 concise sentences based strictly on resume content",\n      "whatsGood": ["point1"],\n      "whatsMissing": ["point1"],\n      "whatToImprove": ["point1"],\n      "recommendations": ["point1"],\n      "rewrittenContent": "Improved version or bracketed template if missing"\n    }\n  ]\n}`,
          },
        ],
      });

      const parsedAi = JSON.parse(completion.choices[0].message.content);
      if (Array.isArray(parsedAi?.sections)) {
        const aiMap = new Map(parsedAi.sections.map((s) => [s.id, s]));
        sections = sections.map((sec) => {
          const ai = aiMap.get(sec.id);
          if (!ai) return sec;
          return {
            ...sec,
            shortExplanation: ai.shortExplanation || sec.shortExplanation,
            whatsGood: Array.isArray(ai.whatsGood) ? ai.whatsGood : sec.whatsGood,
            whatsMissing: Array.isArray(ai.whatsMissing) ? ai.whatsMissing : sec.whatsMissing,
            whatToImprove: Array.isArray(ai.whatToImprove) ? ai.whatToImprove : sec.whatToImprove,
            recommendations: Array.isArray(ai.recommendations) ? ai.recommendations : sec.recommendations,
            rewrittenContent: ai.rewrittenContent || sec.rewrittenContent,
          };
        });
      }
    } catch (err) {
      console.warn('⚠️  Heatmap OpenAI enrichment skipped, using deterministic analysis:', err.message);
    }
  }

  // Weighted overall resume quality score across all 11 sections
  const weightById = Object.fromEntries(HEATMAP_SECTIONS.map((s) => [s.id, s.weight]));
  const overallScore = clampScore(
    sections.reduce((acc, s) => acc + s.score * (weightById[s.id] || 0.09), 0)
  );
  const overallTier = getStatusTier(overallScore);

  const sortedDesc = [...sections].sort((a, b) => b.score - a.score);
  const sortedAsc = [...sections].sort((a, b) => a.score - b.score);

  const strongestSections = sortedDesc.slice(0, 3).map((s) => ({
    id: s.id,
    name: s.name,
    score: s.score,
    color: s.color,
    statusLabel: s.statusLabel,
  }));

  const weakestSections = sortedAsc.slice(0, 3).map((s) => ({
    id: s.id,
    name: s.name,
    score: s.score,
    color: s.color,
    statusLabel: s.statusLabel,
    isMissing: s.isMissing,
  }));

  const missingSections = sections
    .filter((s) => s.isMissing)
    .map((s) => ({
      id: s.id,
      name: s.name,
      score: s.score,
      recommendation: s.whatToImprove[0] || s.recommendations[0] || `Add a dedicated ${s.name} section.`,
    }));

  const priorityImprovements = sortedAsc
    .filter((s) => s.score < 75)
    .slice(0, 5)
    .map((s) => ({
      sectionId: s.id,
      sectionName: s.name,
      score: s.score,
      color: s.color,
      action: s.whatToImprove[0] || s.recommendations[0],
    }));

  return {
    overallScore,
    overallStatus: overallTier,
    sectionCount: sections.length,
    presentCount: sections.filter((s) => !s.isMissing).length,
    missingCount: missingSections.length,
    sections,
    strongestSections,
    weakestSections,
    missingSections,
    priorityImprovements,
    extractedProfile: parsed.extractedProfile,
    analyzedAt: new Date().toISOString(),
  };
}
