// ============================================================
// utils/openaiService.js — Resume analysis via OpenAI GPT
// ============================================================
import OpenAI from 'openai';

// Lazy-initialize the OpenAI client to avoid crashing when the API key
// is missing or set to the placeholder value.
let openai = null;

function getClient() {
  if (!openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

/**
 * Sends the extracted resume text to OpenAI and returns a structured analysis.
 *
 * If the API key is missing or the call fails, fallback mock data is returned
 * so the application remains usable during development/testing.
 *
 * @param {string} resumeText - Plain-text content extracted from the PDF
 * @returns {Promise<Object>} Structured analysis object
 */
export async function analyzeResume(resumeText) {
  // Guard: if the API key is not configured, return mock data immediately
  if (
    !process.env.OPENAI_API_KEY ||
    process.env.OPENAI_API_KEY === 'your_openai_api_key_here'
  ) {
    console.warn('⚠️  OPENAI_API_KEY not set — returning mock analysis data');
    return generateMockAnalysis(resumeText);
  }

  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini', // cost-effective and fast; swap to 'gpt-3.5-turbo' if needed
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are an expert resume analyzer. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: `You are an expert resume analyzer. Analyze the following resume and return a JSON response with exactly these fields:
{
  "name": "Candidate full name",
  "skills": ["skill1", "skill2", ...],
  "education": ["degree1", "degree2", ...],
  "experience": "Brief experience summary",
  "atsScore": 75,
  "resumeSummary": "Brief professional summary",
  "missingSkills": [{"name": "skill1", "youtubeUrl": "https://www.youtube.com/results?search_query=skill1+tutorial+for+beginners"}, ...],
  "suggestions": ["suggestion1", "suggestion2", ...],
  "recommendedRoles": ["role1", "role2", ...]
}

Important:
- atsScore should be a number between 0 and 100
- Provide at least 5 skills, 3 missing skills, 3 suggestions, and 3 recommended roles
- Each missingSkill must be an object with "name" (string) and "youtubeUrl" (a YouTube search URL for learning that skill)
- Return ONLY valid JSON, no additional text

Resume:
${resumeText}`,
        },
      ],
    });

    // Extract the assistant's response content
    const responseText = completion.choices[0].message.content;

    // Parse the JSON string into an object
    const analysis = JSON.parse(responseText);

    return analysis;
  } catch (error) {
    console.error('❌ OpenAI API error:', error.message);
    console.warn('⚠️  Falling back to mock analysis data');
    return generateMockAnalysis(resumeText);
  }
}

/**
 * Predicts future/emerging job roles based on the candidate's current skills.
 * Uses OpenAI for intelligent predictions, with mock fallback.
 *
 * @param {string[]} skills - The candidate's extracted skills
 * @param {string[]} currentRoles - Currently recommended roles
 * @returns {Promise<Array>} Array of future job predictions
 */
export async function predictFutureJobs(skills = [], currentRoles = []) {
  // Guard: if the API key is not configured, return mock data
  if (
    !process.env.OPENAI_API_KEY ||
    process.env.OPENAI_API_KEY === 'your_openai_api_key_here'
  ) {
    console.warn('⚠️  OPENAI_API_KEY not set — returning mock future jobs');
    return generateMockFutureJobs(skills);
  }

  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a career futurist and job market analyst. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: `Based on these current skills: ${skills.join(', ')}
And these current recommended roles: ${currentRoles.join(', ')}

Predict 5 emerging or future job roles that this candidate should prepare for.
Consider AI trends, automation, industry shifts, and growing tech sectors.

Return a JSON response with this exact structure:
{
  "futureJobs": [
    {
      "title": "Job title",
      "reason": "Why this role fits and is emerging (1-2 sentences)",
      "growthTrend": "High" | "Very High" | "Explosive",
      "skillGap": ["skill1 to learn", "skill2 to learn"],
      "timeframe": "1-2 years" | "2-3 years" | "3-5 years"
    }
  ]
}

Return ONLY valid JSON.`,
        },
      ],
    });

    const responseText = completion.choices[0].message.content;
    const parsed = JSON.parse(responseText);
    return parsed.futureJobs || [];
  } catch (error) {
    console.error('❌ OpenAI future jobs prediction error:', error.message);
    return generateMockFutureJobs(skills);
  }
}

/**
 * Mock future jobs data for when API is unavailable.
 */
function generateMockFutureJobs(skills = []) {
  const allFutureJobs = [
    {
      title: 'AI Prompt Engineer',
      reason: 'With the rise of large language models, prompt engineering is becoming a critical skill for optimizing AI outputs across industries.',
      growthTrend: 'Explosive',
      skillGap: ['Prompt Design', 'LLM Fine-tuning', 'AI Ethics'],
      timeframe: '1-2 years'
    },
    {
      title: 'MLOps Engineer',
      reason: 'As ML models move to production, specialists who can bridge DevOps and machine learning are in extreme demand.',
      growthTrend: 'Very High',
      skillGap: ['MLflow', 'Model Monitoring', 'Feature Stores'],
      timeframe: '1-2 years'
    },
    {
      title: 'Cloud Security Architect',
      reason: 'Growing cloud adoption and increasing cyber threats make cloud-native security expertise essential.',
      growthTrend: 'Very High',
      skillGap: ['Zero Trust Architecture', 'Cloud-Native Security', 'SASE'],
      timeframe: '2-3 years'
    },
    {
      title: 'Full-Stack AI Developer',
      reason: 'Developers who can integrate AI/ML into web applications are becoming the most versatile and sought-after engineers.',
      growthTrend: 'Explosive',
      skillGap: ['AI API Integration', 'Vector Databases', 'RAG Architecture'],
      timeframe: '1-2 years'
    },
    {
      title: 'Sustainability Tech Analyst',
      reason: 'ESG regulations and green tech initiatives are creating demand for technologists focused on sustainable computing.',
      growthTrend: 'High',
      skillGap: ['Carbon Analytics', 'Green Cloud', 'ESG Reporting'],
      timeframe: '3-5 years'
    },
  ];

  return allFutureJobs;
}

// ---------------------------------------------------------------
// Fallback mock data generator — Dynamic, resume-text-aware
// ---------------------------------------------------------------

// Comprehensive list of detectable technical skills
const ALL_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin',
  'React', 'Angular', 'Vue.js', 'Next.js', 'Node.js', 'Express', 'Django', 'Flask', 'Spring Boot',
  'HTML', 'CSS', 'Sass', 'Tailwind CSS', 'Bootstrap',
  'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Firebase', 'DynamoDB',
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'Ansible',
  'Git', 'GitHub', 'GitLab', 'CI/CD', 'Jenkins', 'CircleCI',
  'REST APIs', 'GraphQL', 'gRPC', 'WebSocket',
  'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Scikit-learn', 'Keras',
  'Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision',
  'Figma', 'Adobe XD', 'Sketch',
  'Agile', 'Scrum', 'Jira', 'Confluence',
  'Linux', 'Nginx', 'Apache',
  'Elasticsearch', 'Kafka', 'RabbitMQ',
  'React Native', 'Flutter', 'Electron',
  'Power BI', 'Tableau', 'Data Analysis',
];

// Skill search patterns (lowercased key → display name)
const SKILL_PATTERNS = {};
ALL_SKILLS.forEach(skill => {
  SKILL_PATTERNS[skill.toLowerCase()] = skill;
});
// Add some aliases
SKILL_PATTERNS['node'] = 'Node.js';
SKILL_PATTERNS['express.js'] = 'Express';
SKILL_PATTERNS['expressjs'] = 'Express';
SKILL_PATTERNS['reactjs'] = 'React';
SKILL_PATTERNS['react.js'] = 'React';
SKILL_PATTERNS['vuejs'] = 'Vue.js';
SKILL_PATTERNS['vue'] = 'Vue.js';
SKILL_PATTERNS['nextjs'] = 'Next.js';
SKILL_PATTERNS['mongo'] = 'MongoDB';
SKILL_PATTERNS['postgres'] = 'PostgreSQL';
SKILL_PATTERNS['k8s'] = 'Kubernetes';
SKILL_PATTERNS['amazon web services'] = 'AWS';
SKILL_PATTERNS['google cloud'] = 'GCP';
SKILL_PATTERNS['microsoft azure'] = 'Azure';
SKILL_PATTERNS['tailwind'] = 'Tailwind CSS';
SKILL_PATTERNS['sass/scss'] = 'Sass';
SKILL_PATTERNS['scss'] = 'Sass';
SKILL_PATTERNS['ml'] = 'Machine Learning';
SKILL_PATTERNS['dl'] = 'Deep Learning';

// Complementary skill pairings: if you have X, suggest Y
const SKILL_COMPLEMENTS = {
  'React': ['TypeScript', 'Next.js', 'Redux', 'Testing Library'],
  'JavaScript': ['TypeScript', 'Node.js', 'React', 'Vue.js'],
  'Python': ['Django', 'Flask', 'Pandas', 'Docker'],
  'Node.js': ['TypeScript', 'Docker', 'GraphQL', 'Redis'],
  'SQL': ['PostgreSQL', 'MongoDB', 'Redis', 'Data Analysis'],
  'Java': ['Spring Boot', 'Kubernetes', 'Docker', 'Microservices'],
  'HTML': ['CSS', 'JavaScript', 'React', 'Tailwind CSS'],
  'CSS': ['Sass', 'Tailwind CSS', 'Figma', 'Bootstrap'],
  'Docker': ['Kubernetes', 'CI/CD', 'Terraform', 'AWS'],
  'AWS': ['Terraform', 'Docker', 'Kubernetes', 'CI/CD'],
  'Git': ['CI/CD', 'GitHub Actions', 'Docker', 'Code Review'],
  'MongoDB': ['Redis', 'Elasticsearch', 'GraphQL', 'Node.js'],
  'Machine Learning': ['TensorFlow', 'PyTorch', 'MLOps', 'Data Engineering'],
  'TensorFlow': ['PyTorch', 'Keras', 'MLOps', 'Computer Vision'],
  'Angular': ['TypeScript', 'RxJS', 'NgRx', 'Testing'],
  'Vue.js': ['TypeScript', 'Nuxt.js', 'Pinia', 'Vite'],
  'C++': ['Rust', 'Go', 'Systems Design', 'Algorithms'],
  'Figma': ['Adobe XD', 'Prototyping', 'Design Systems', 'CSS'],
  'Flutter': ['Dart', 'Firebase', 'Mobile CI/CD', 'iOS'],
  'React Native': ['TypeScript', 'Expo', 'Mobile CI/CD', 'iOS'],
};

// Role mappings based on detected skills
const SKILL_TO_ROLES = {
  'React': ['Frontend Developer', 'React Developer', 'UI Engineer'],
  'Node.js': ['Backend Developer', 'Full-Stack Developer', 'Node.js Developer'],
  'Python': ['Python Developer', 'Backend Engineer', 'Data Engineer'],
  'Machine Learning': ['ML Engineer', 'Data Scientist', 'AI Researcher'],
  'Docker': ['DevOps Engineer', 'Platform Engineer', 'SRE'],
  'AWS': ['Cloud Engineer', 'Solutions Architect', 'DevOps Engineer'],
  'Java': ['Java Developer', 'Backend Engineer', 'Enterprise Developer'],
  'Flutter': ['Mobile Developer', 'Flutter Developer', 'Cross-Platform Developer'],
  'React Native': ['Mobile Developer', 'React Native Developer', 'Cross-Platform Developer'],
  'Figma': ['UI/UX Designer', 'Product Designer', 'Design Engineer'],
  'SQL': ['Database Developer', 'Data Analyst', 'Backend Developer'],
  'Kubernetes': ['DevOps Engineer', 'Platform Engineer', 'Cloud Architect'],
  'TypeScript': ['Full-Stack Developer', 'Frontend Engineer', 'Software Engineer'],
  'Angular': ['Angular Developer', 'Frontend Engineer', 'UI Developer'],
  'Vue.js': ['Vue.js Developer', 'Frontend Developer', 'UI Engineer'],
  'TensorFlow': ['ML Engineer', 'Deep Learning Engineer', 'AI Developer'],
  'C++': ['Systems Engineer', 'Embedded Developer', 'Game Developer'],
  'Go': ['Backend Engineer', 'Systems Developer', 'Cloud Engineer'],
};

// Action verbs that indicate strong professional writing
const ACTION_VERBS = [
  'developed', 'managed', 'implemented', 'designed', 'optimized', 'architected',
  'led', 'built', 'created', 'deployed', 'improved', 'reduced', 'increased',
  'maintained', 'delivered', 'launched', 'streamlined', 'migrated', 'automated',
  'integrated', 'collaborated', 'mentored', 'spearheaded', 'engineered',
  'refactored', 'scaled', 'orchestrated', 'established', 'transformed',
];

// Resume sections that ATS systems expect
const RESUME_SECTIONS = [
  'experience', 'education', 'skills', 'projects', 'certifications',
  'summary', 'objective', 'work history', 'professional experience',
  'technical skills', 'achievements', 'publications', 'awards',
];

/**
 * Generate a YouTube search URL for a given skill name.
 */
function generateYoutubeUrl(skillName) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(skillName + ' tutorial for beginners 2024')}`;
}

/**
 * Simple deterministic hash of a string to generate consistent but unique values.
 */
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * Extract skills from resume text by matching against known skill patterns.
 */
function extractSkillsFromText(text) {
  const textLower = text.toLowerCase();
  const found = new Set();

  for (const [pattern, displayName] of Object.entries(SKILL_PATTERNS)) {
    // Use word boundary matching for short patterns, contains for longer ones
    if (pattern.length <= 3) {
      // For very short patterns (e.g., 'go', 'ml'), require word boundaries
      const regex = new RegExp(`\\b${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (regex.test(text)) {
        found.add(displayName);
      }
    } else {
      if (textLower.includes(pattern)) {
        found.add(displayName);
      }
    }
  }

  return [...found];
}

/**
 * Produces dynamic mock analysis data based on actual resume content.
 * Computes a unique ATS score and extracts real skills from the text.
 *
 * @param {string} resumeText - The raw resume text
 * @returns {Object} Mock analysis matching the expected schema
 */
function generateMockAnalysis(resumeText) {
  const text = resumeText || '';
  const textLower = text.toLowerCase();
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  // --- Extract candidate name from first line ---
  const firstLine = text
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  const name = firstLine && firstLine.length < 60 ? firstLine : 'John Doe';

  // --- Extract skills from text ---
  const detectedSkills = extractSkillsFromText(text);

  // =============================================
  // ATS SCORE HEURISTIC COMPUTATION
  // =============================================
  let atsScore = 0;

  // 1. Resume Length (0-10 pts)
  if (wordCount >= 300 && wordCount <= 1500) {
    atsScore += 10;
  } else if (wordCount >= 150 && wordCount < 300) {
    atsScore += 7;
  } else if (wordCount > 1500 && wordCount <= 2500) {
    atsScore += 7;
  } else if (wordCount >= 100) {
    atsScore += 4;
  } else if (wordCount >= 50) {
    atsScore += 2;
  }

  // 2. Section Detection (0-20 pts, ~3 pts each)
  let sectionsFound = 0;
  for (const section of RESUME_SECTIONS) {
    if (textLower.includes(section)) {
      sectionsFound++;
    }
  }
  atsScore += Math.min(20, sectionsFound * 3);

  // 3. Contact Info (0-10 pts)
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasPhone = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/.test(text);
  const hasLinkedIn = textLower.includes('linkedin');
  if (hasEmail) atsScore += 4;
  if (hasPhone) atsScore += 3;
  if (hasLinkedIn) atsScore += 3;

  // 4. Technical Skills Density (0-20 pts)
  const skillCount = detectedSkills.length;
  if (skillCount >= 10) atsScore += 20;
  else if (skillCount >= 7) atsScore += 16;
  else if (skillCount >= 5) atsScore += 12;
  else if (skillCount >= 3) atsScore += 8;
  else if (skillCount >= 1) atsScore += 4;

  // 5. Quantifiable Achievements (0-15 pts)
  const quantMatches = text.match(/\d+%|\$[\d,]+|\d+\+|#\d+/g) || [];
  const quantCount = quantMatches.length;
  if (quantCount >= 5) atsScore += 15;
  else if (quantCount >= 3) atsScore += 12;
  else if (quantCount >= 2) atsScore += 8;
  else if (quantCount >= 1) atsScore += 4;

  // 6. Action Verbs (0-15 pts)
  let verbCount = 0;
  for (const verb of ACTION_VERBS) {
    if (textLower.includes(verb)) {
      verbCount++;
    }
  }
  if (verbCount >= 10) atsScore += 15;
  else if (verbCount >= 7) atsScore += 12;
  else if (verbCount >= 4) atsScore += 8;
  else if (verbCount >= 2) atsScore += 5;
  else if (verbCount >= 1) atsScore += 2;

  // 7. Formatting Quality (0-10 pts)
  const allCapsWords = (text.match(/\b[A-Z]{4,}\b/g) || []).length;
  const hasMultipleParagraphs = (text.match(/\n\s*\n/g) || []).length >= 2;
  const hasReasonableLineLength = text.split('\n').some(l => l.trim().length > 20 && l.trim().length < 200);

  if (allCapsWords < 15) atsScore += 3;
  if (hasMultipleParagraphs) atsScore += 4;
  if (hasReasonableLineLength) atsScore += 3;

  // 8. Deterministic hash-based offset (±3 pts) for uniqueness
  const hashVal = simpleHash(text);
  const offset = (hashVal % 7) - 3; // Range: -3 to +3
  atsScore += offset;

  // Clamp to 0-100
  atsScore = Math.max(0, Math.min(100, atsScore));

  // --- Determine missing skills ---
  const missingSkillNames = new Set();
  for (const skill of detectedSkills) {
    const complements = SKILL_COMPLEMENTS[skill] || [];
    for (const c of complements) {
      if (!detectedSkills.includes(c)) {
        missingSkillNames.add(c);
      }
    }
  }
  // If we don't have enough, add some general high-value skills
  const generalMissing = ['TypeScript', 'Docker', 'CI/CD', 'Cloud services (AWS/GCP)', 'Testing', 'GraphQL', 'Kubernetes'];
  for (const gm of generalMissing) {
    if (missingSkillNames.size >= 5) break;
    if (!detectedSkills.includes(gm)) {
      missingSkillNames.add(gm);
    }
  }

  const missingSkills = [...missingSkillNames].slice(0, 6).map(skillName => ({
    name: skillName,
    youtubeUrl: generateYoutubeUrl(skillName),
  }));

  // --- Dynamic suggestions based on what's missing ---
  const suggestions = [];
  if (quantCount === 0) {
    suggestions.push('Add quantifiable achievements (e.g., "Improved page load time by 40%", "Reduced costs by $50K").');
  }
  if (!textLower.includes('skills') && !textLower.includes('technical')) {
    suggestions.push('Include a dedicated "Technical Skills" section at the top of your resume.');
  }
  if (!textLower.includes('summary') && !textLower.includes('objective')) {
    suggestions.push('Add a professional summary or objective statement tailored to your target role.');
  }
  if (!hasLinkedIn) {
    suggestions.push('Add a link to your LinkedIn profile to strengthen your professional presence.');
  }
  if (!textLower.includes('github') && !textLower.includes('portfolio')) {
    suggestions.push('Include links to your GitHub profile or portfolio to showcase your work.');
  }
  if (verbCount < 4) {
    suggestions.push('Use more action verbs (e.g., "developed", "implemented", "optimized") to describe your accomplishments.');
  }
  if (wordCount < 200) {
    suggestions.push('Your resume appears short. Consider adding more detail about your projects and experience.');
  }
  if (sectionsFound < 3) {
    suggestions.push('Structure your resume with clear sections: Experience, Education, Skills, and Projects.');
  }
  // Ensure at least 3 suggestions
  const fallbackSuggestions = [
    'Tailor your resume summary to match each specific job description.',
    'Use industry-standard keywords that ATS systems scan for.',
    'Keep your resume to 1-2 pages for optimal readability.',
  ];
  while (suggestions.length < 3) {
    suggestions.push(fallbackSuggestions[suggestions.length]);
  }

  // --- Dynamic recommended roles based on detected skills ---
  const roleSet = new Set();
  for (const skill of detectedSkills) {
    const roles = SKILL_TO_ROLES[skill] || [];
    for (const r of roles) {
      roleSet.add(r);
    }
  }
  // Fallback roles if none detected
  if (roleSet.size === 0) {
    roleSet.add('Software Developer');
    roleSet.add('Junior Developer');
    roleSet.add('IT Support Specialist');
  }
  const recommendedRoles = [...roleSet].slice(0, 5);

  // --- Education (attempt to detect from text) ---
  const education = [];
  if (textLower.includes('bachelor') || textLower.includes('b.s.') || textLower.includes('b.tech') || textLower.includes('bsc')) {
    education.push('Bachelor\'s Degree');
  }
  if (textLower.includes('master') || textLower.includes('m.s.') || textLower.includes('m.tech') || textLower.includes('msc')) {
    education.push('Master\'s Degree');
  }
  if (textLower.includes('phd') || textLower.includes('doctorate')) {
    education.push('PhD / Doctorate');
  }
  if (textLower.includes('certificate') || textLower.includes('certification') || textLower.includes('certified')) {
    education.push('Professional Certification');
  }
  if (education.length === 0) {
    education.push('Education details not clearly identified');
  }

  // --- Experience summary ---
  let experience = 'Experience details extracted from resume.';
  const yearMatches = text.match(/(\d+)\+?\s*years?\s*(of\s*)?experience/i);
  if (yearMatches) {
    experience = `Approximately ${yearMatches[1]}+ years of professional experience.`;
  } else if (detectedSkills.length > 7) {
    experience = 'Extensive experience indicated by a diverse set of technical skills across multiple domains.';
  } else if (detectedSkills.length > 3) {
    experience = 'Moderate professional experience with a solid foundation in key technologies.';
  } else {
    experience = 'Early-career professional building foundational skills in technology.';
  }

  // --- Resume summary ---
  const topSkillsStr = detectedSkills.slice(0, 3).join(', ') || 'various technologies';
  const resumeSummary = detectedSkills.length > 0
    ? `A technology professional with skills in ${topSkillsStr} and ${detectedSkills.length - Math.min(3, detectedSkills.length)} more. ${experience}`
    : 'A professional seeking opportunities in the technology industry. Resume content analysis suggests further detail would strengthen the profile.';

  // Use detected skills or provide minimal fallback
  const finalSkills = detectedSkills.length > 0
    ? detectedSkills
    : ['Communication', 'Problem Solving', 'Teamwork'];

  return {
    name,
    skills: finalSkills,
    education,
    experience,
    atsScore,
    resumeSummary,
    missingSkills,
    suggestions: suggestions.slice(0, 5),
    recommendedRoles,
  };
}
