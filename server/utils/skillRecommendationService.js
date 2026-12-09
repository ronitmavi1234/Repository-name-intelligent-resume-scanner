// ============================================================
// utils/skillRecommendationService.js — Personalized Skill Engine
// ============================================================
import OpenAI from 'openai';
import { extractResumeSections } from './heatmapService.js';
import { getLiveMarketSnapshot } from './jobSearchService.js';

let openai = null;
function getClient() {
  if (!openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

const SKILL_TAXONOMY = {
  'Programming Languages': ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'R'],
  'Frameworks': ['React', 'Next.js', 'Angular', 'Vue.js', 'Node.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'Tailwind CSS', 'Flutter', 'React Native'],
  'Libraries': ['Pandas', 'NumPy', 'Scikit-learn', 'PyTorch', 'TensorFlow', 'Keras', 'LangChain', 'Redux', 'GraphQL', 'Matplotlib', 'Jest'],
  'Databases': ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Firebase', 'DynamoDB', 'Pinecone', 'Qdrant', 'Vector Databases'],
  'Cloud Platforms': ['AWS', 'Azure', 'GCP', 'Vercel', 'Cloudflare'],
  'Development Tools': ['Git', 'GitHub', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'Jenkins', 'Linux', 'Nginx', 'Postman', 'Jira'],
  'AI/ML Technologies': ['Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'LLM', 'RAG Architecture', 'LLM Evaluation', 'AI Agent Development', 'Prompt Engineering', 'Fine-tuning'],
  'Data Engineering Technologies': ['Apache Spark', 'Kafka', 'Airflow', 'Snowflake', 'dbt', 'ETL Pipelines', 'Data Warehousing'],
  'Soft Skills': ['Leadership', 'Communication', 'Teamwork', 'Collaboration', 'Problem Solving', 'Agile', 'Scrum', 'Mentoring', 'Stakeholder Management'],
  'Domain-Specific Skills': ['FinTech', 'E-Commerce', 'Healthcare Analytics', 'Cybersecurity', 'DevSecOps', 'OWASP', 'System Design', 'Microservices', 'REST APIs', 'Unit Testing'],
};

const OUTDATED_TECH = ['jquery', 'angularjs', 'flash', 'svn', 'subversion', 'vb.net', 'soap', 'bootstrap 3', 'backbone.js'];

// Detailed skill knowledge base for explanations, prerequisites & verified official docs
const SKILL_KNOWLEDGE = {
  'TypeScript': {
    whatItIs: 'A statically typed superset of JavaScript that catches type mismatches at compile time and improves IDE tooling.',
    whyCompaniesRequireIt: 'Large engineering teams mandate TypeScript to reduce production bugs and safely refactor full-stack codebases.',
    duration: '1–2 weeks',
    prerequisites: ['JavaScript (ES6+)'],
    projects: ['Convert a React + REST dashboard to strict TypeScript interfaces', 'Build a type-safe Express API client'],
    docs: { title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/' },
  },
  'PyTorch': {
    whatItIs: 'An open-source deep learning framework widely used for neural networks, NLP, and LLM fine-tuning.',
    whyCompaniesRequireIt: 'PyTorch dominates modern AI research and production ML engineering teams.',
    duration: '3–4 weeks',
    prerequisites: ['Python', 'Machine Learning fundamentals'],
    projects: ['Train a custom text classifier or LoRA fine-tuned model', 'Build an image classification pipeline with evaluation metrics'],
    docs: { title: 'PyTorch Documentation', url: 'https://pytorch.org/docs/stable/index.html' },
  },
  'LangChain': {
    whatItIs: 'An orchestration framework for composing LLM prompts, memory, tool calling, and retrieval workflows.',
    whyCompaniesRequireIt: 'Accelerates shipping production AI copilots, structured extraction pipelines, and multi-step agents.',
    duration: '1–2 weeks',
    prerequisites: ['Python or TypeScript', 'REST APIs'],
    projects: ['Build a multi-step document analysis agent with structured JSON output', 'Create a citation-grounded Q&A bot'],
    docs: { title: 'LangChain Documentation', url: 'https://python.langchain.com/docs/introduction/' },
  },
  'RAG Architecture': {
    whatItIs: 'Retrieval-Augmented Generation grounds LLM responses using semantic search over external knowledge bases.',
    whyCompaniesRequireIt: 'Enterprise AI products require accurate, cited answers over private company docs without retraining models.',
    duration: '2 weeks',
    prerequisites: ['Python', 'Embeddings', 'APIs'],
    projects: ['Index technical PDFs into chunks and build a cited Q&A service', 'Benchmark hybrid BM25 + vector retrieval accuracy'],
    docs: { title: 'OpenAI Retrieval & RAG Concepts', url: 'https://platform.openai.com/docs/guides/retrieval' },
  },
  'Vector Databases': {
    whatItIs: 'Specialized databases (e.g., pgvector, Qdrant, Pinecone) storing high-dimensional embeddings for fast similarity search.',
    whyCompaniesRequireIt: 'Power semantic search, recommendation engines, and production RAG memory layers.',
    duration: '1 week',
    prerequisites: ['Databases / SQL basics', 'Embeddings'],
    projects: ['Add pgvector semantic search to a PostgreSQL app', 'Build a resume-to-job semantic matcher'],
    docs: { title: 'PostgreSQL / pgvector Ecosystem', url: 'https://www.postgresql.org/docs/' },
  },
  'LLM Evaluation': {
    whatItIs: 'Systematic benchmarking of LLM accuracy, faithfulness, latency, and hallucination rates across test datasets.',
    whyCompaniesRequireIt: 'Teams cannot safely deploy AI features without automated regression gates on prompt and model changes.',
    duration: '1–2 weeks',
    prerequisites: ['Python', 'LLM APIs'],
    projects: ['Build a 30-prompt evaluation harness scoring groundedness and latency', 'Compare two retrieval strategies quantitatively'],
    docs: { title: 'OpenAI Evals Guide', url: 'https://platform.openai.com/docs/guides/evals' },
  },
  'AI Agent Development': {
    whatItIs: 'Designing autonomous tool-using AI systems capable of planning, executing multi-step tasks, and verifying results.',
    whyCompaniesRequireIt: 'Companies are shifting from basic chatbots to agentic workflows that automate real operational tasks.',
    duration: '2–3 weeks',
    prerequisites: ['Python', 'LLM APIs', 'Tool Calling'],
    projects: ['Build an automated code-review or research agent with human-in-the-loop checkpoints'],
    docs: { title: 'Anthropic / Industry Agent Patterns', url: 'https://roadmap.sh/ai-agents' },
  },
  'Docker': {
    whatItIs: 'Containerization platform packaging applications and dependencies into portable, reproducible environments.',
    whyCompaniesRequireIt: 'Eliminates environment drift across developer machines, CI pipelines, and cloud deployments.',
    duration: '1–2 weeks',
    prerequisites: ['Linux CLI basics', 'Git'],
    projects: ['Containerize a React + Node/Python + PostgreSQL stack using Docker Compose'],
    docs: { title: 'Docker Official Documentation', url: 'https://docs.docker.com/' },
  },
  'Kubernetes': {
    whatItIs: 'Container orchestration platform automating scaling, rolling updates, and self-healing across clusters.',
    whyCompaniesRequireIt: 'Standard control plane for scalable microservices, MLOps, and cloud-native platforms.',
    duration: '3 weeks',
    prerequisites: ['Docker', 'Networking basics'],
    projects: ['Deploy a containerized API with health probes and horizontal pod autoscaling'],
    docs: { title: 'Kubernetes Documentation', url: 'https://kubernetes.io/docs/home/' },
  },
  'PostgreSQL': {
    whatItIs: 'Enterprise-grade open-source relational database supporting ACID transactions, JSONB, and vector extensions.',
    whyCompaniesRequireIt: 'Backbone of reliable transactional SaaS backends and analytics systems.',
    duration: '2 weeks',
    prerequisites: ['SQL basics'],
    projects: ['Design a normalized schema with composite indexes and EXPLAIN ANALYZE optimization'],
    docs: { title: 'PostgreSQL Official Documentation', url: 'https://www.postgresql.org/docs/' },
  },
  'Next.js': {
    whatItIs: 'Production React framework providing server-side rendering, routing, API routes, and edge optimization.',
    whyCompaniesRequireIt: 'Widely adopted for SEO-critical, high-performance modern web applications.',
    duration: '2 weeks',
    prerequisites: ['React', 'JavaScript/TypeScript'],
    projects: ['Build an SSR SaaS dashboard with dynamic metadata and server actions'],
    docs: { title: 'Next.js Documentation', url: 'https://nextjs.org/docs' },
  },
  'AWS': {
    whatItIs: 'Leading cloud platform offering compute, managed databases, serverless functions, and AI infrastructure.',
    whyCompaniesRequireIt: 'Majority of production startups and enterprises host workloads on AWS.',
    duration: '3 weeks',
    prerequisites: ['Linux', 'Networking', 'Docker'],
    projects: ['Deploy a full-stack API with S3 file storage, IAM least-privilege roles, and RDS'],
    docs: { title: 'AWS Documentation', url: 'https://docs.aws.amazon.com/' },
  },
  'FastAPI': {
    whatItIs: 'High-performance async Python web framework with automatic OpenAPI schemas and Pydantic validation.',
    whyCompaniesRequireIt: 'Go-to framework for serving ML models, LLM APIs, and modern Python microservices.',
    duration: '1 week',
    prerequisites: ['Python', 'HTTP/REST basics'],
    projects: ['Expose an ML/NLP inference endpoint with strict Pydantic validation and pytest tests'],
    docs: { title: 'FastAPI Documentation', url: 'https://fastapi.tiangolo.com/' },
  },
  'CI/CD': {
    whatItIs: 'Automated pipelines (GitHub Actions, GitLab CI) that test, build, and deploy code changes safely.',
    whyCompaniesRequireIt: 'Ensures code quality and rapid, low-risk releases on every pull request.',
    duration: '1 week',
    prerequisites: ['Git', 'Unit Testing'],
    projects: ['Add automated lint, test, and Docker build workflows via GitHub Actions'],
    docs: { title: 'GitHub Actions Docs', url: 'https://docs.github.com/actions' },
  },
  'System Design': {
    whatItIs: 'Architectural discipline covering load balancing, caching, sharding, queues, and fault tolerance.',
    whyCompaniesRequireIt: 'Evaluated directly in mid/senior software, backend, and AI infrastructure interviews.',
    duration: '2–3 weeks',
    prerequisites: ['Backend APIs', 'Databases'],
    projects: ['Write architecture design docs for a rate limiter and distributed job queue'],
    docs: { title: 'System Design Roadmap', url: 'https://roadmap.sh/system-design' },
  },
  'MLOps': {
    whatItIs: 'Practices combining ML lifecycle management, experiment tracking, model registries, and drift monitoring.',
    whyCompaniesRequireIt: 'Bridges offline notebook prototypes with reliable production ML systems.',
    duration: '2–3 weeks',
    prerequisites: ['Python', 'Machine Learning', 'Docker'],
    projects: ['Build an automated model training, evaluation, and FastAPI deployment pipeline'],
    docs: { title: 'MLOps Roadmap', url: 'https://roadmap.sh/mlops' },
  },
  'DevSecOps': {
    whatItIs: 'Embedding automated security scanning, secrets hygiene, and least-privilege checks into CI/CD.',
    whyCompaniesRequireIt: 'Cloud breaches and AI security risks make shift-left security mandatory.',
    duration: '2 weeks',
    prerequisites: ['CI/CD', 'Docker', 'Cloud basics'],
    projects: ['Integrate dependency vulnerability scanning and container linting into CI'],
    docs: { title: 'OWASP Top Ten Guide', url: 'https://owasp.org/www-project-top-ten/' },
  },
  'Terraform': {
    whatItIs: 'Infrastructure-as-Code tool for declaratively provisioning and versioning cloud resources.',
    whyCompaniesRequireIt: 'Prevents manual console configuration drift across staging and production.',
    duration: '2 weeks',
    prerequisites: ['AWS/Cloud basics'],
    projects: ['Provision a reusable VPC + compute + database module in Terraform'],
    docs: { title: 'Terraform Documentation', url: 'https://developer.hashicorp.com/terraform/docs' },
  },
  'Unit Testing': {
    whatItIs: 'Automated verification of functions, API routes, and UI components using Jest, Vitest, or Pytest.',
    whyCompaniesRequireIt: 'Production teams require automated tests to prevent regressions during rapid iteration.',
    duration: '1 week',
    prerequisites: ['JavaScript or Python'],
    projects: ['Achieve 80%+ test coverage on an existing API or React app'],
    docs: { title: 'Pytest / Testing Docs', url: 'https://docs.pytest.org/' },
  },
};

const ROLE_SKILL_PROFILES = {
  'ai engineer': {
    essential: ['Python', 'LLM', 'RAG Architecture', 'FastAPI', 'Git'],
    highDemand: ['PyTorch', 'LangChain', 'Vector Databases', 'Docker', 'AWS'],
    emerging: ['AI Agent Development', 'LLM Evaluation', 'MLOps'],
    optional: ['Kubernetes', 'TypeScript', 'Next.js'],
  },
  'data scientist': {
    essential: ['Python', 'SQL', 'Pandas', 'Scikit-learn', 'Machine Learning'],
    highDemand: ['NumPy', 'PyTorch', 'Power BI', 'Docker', 'Git'],
    emerging: ['LLM', 'RAG Architecture', 'MLOps'],
    optional: ['Apache Spark', 'FastAPI', 'AWS'],
  },
  'full stack developer': {
    essential: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL'],
    highDemand: ['Next.js', 'Docker', 'CI/CD', 'REST APIs', 'Unit Testing'],
    emerging: ['AI Agent Development', 'RAG Architecture', 'System Design'],
    optional: ['Redis', 'AWS', 'GraphQL'],
  },
  'software engineer': {
    essential: ['Python', 'TypeScript', 'PostgreSQL', 'Git', 'Unit Testing'],
    highDemand: ['Docker', 'CI/CD', 'System Design', 'AWS', 'REST APIs'],
    emerging: ['LLM', 'AI Agent Development', 'Kubernetes'],
    optional: ['Redis', 'Go', 'Terraform'],
  },
  'frontend developer': {
    essential: ['JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'Git'],
    highDemand: ['Next.js', 'Unit Testing', 'REST APIs', 'CI/CD'],
    emerging: ['AI Agent Development', 'GraphQL'],
    optional: ['Docker', 'Node.js'],
  },
  'backend engineer': {
    essential: ['Node.js', 'Python', 'PostgreSQL', 'REST APIs', 'Docker'],
    highDemand: ['Redis', 'AWS', 'CI/CD', 'System Design', 'Unit Testing'],
    emerging: ['Kubernetes', 'Kafka', 'LLM'],
    optional: ['Go', 'Terraform', 'GraphQL'],
  },
  'devops engineer': {
    essential: ['Linux', 'Docker', 'CI/CD', 'AWS', 'Git'],
    highDemand: ['Kubernetes', 'Terraform', 'Python', 'DevSecOps'],
    emerging: ['MLOps', 'AI Agent Development'],
    optional: ['Go', 'Ansible'],
  },
  'cybersecurity engineer': {
    essential: ['Linux', 'OWASP', 'Cybersecurity', 'Python', 'CI/CD'],
    highDemand: ['DevSecOps', 'AWS', 'Docker', 'Kubernetes'],
    emerging: ['AI Agent Development', 'LLM Evaluation'],
    optional: ['Terraform', 'Go'],
  },
};

function selectRoleSkillProfile(targetRole = '') {
  const lower = String(targetRole || '').toLowerCase();
  if (/\bai\b|llm|genai|nlp/.test(lower)) return { role: 'AI Engineer', ...ROLE_SKILL_PROFILES['ai engineer'] };
  if (/data\s*scien|\bml\b|machine\s*learning/.test(lower)) return { role: 'Data Scientist', ...ROLE_SKILL_PROFILES['data scientist'] };
  if (/full[\s\-]*stack|mern/.test(lower)) return { role: 'Full Stack Developer', ...ROLE_SKILL_PROFILES['full stack developer'] };
  if (/front[\s\-]*end|react|ui/.test(lower)) return { role: 'Frontend Developer', ...ROLE_SKILL_PROFILES['frontend developer'] };
  if (/back[\s\-]*end|api/.test(lower)) return { role: 'Backend Engineer', ...ROLE_SKILL_PROFILES['backend engineer'] };
  if (/devops|cloud|sre|platform/.test(lower)) return { role: 'DevOps Engineer', ...ROLE_SKILL_PROFILES['devops engineer'] };
  if (/security|devsecops|cyber/.test(lower)) return { role: 'Cybersecurity Engineer', ...ROLE_SKILL_PROFILES['cybersecurity engineer'] };
  return { role: 'Software Engineer', ...ROLE_SKILL_PROFILES['software engineer'] };
}

function buildGenericSkillDetail(skillName) {
  const known = SKILL_KNOWLEDGE[skillName];
  if (known) return known;
  return {
    whatItIs: `${skillName} is an industry-relevant capability frequently requested in modern engineering job descriptions.`,
    whyCompaniesRequireIt: `Employers rely on ${skillName} to improve engineering velocity, reliability, and team scalability.`,
    duration: '1–2 weeks',
    prerequisites: ['Core programming & Git fundamentals'],
    projects: [`Build a focused mini-project applying ${skillName} with automated tests and clean documentation.`],
    docs: {
      title: `Learn ${skillName} on roadmap.sh`,
      url: 'https://roadmap.sh/',
    },
  };
}

/**
 * Extracts categorized skills and distinguishes demonstrated vs mentioned-only vs outdated skills.
 */
export function extractCategorizedResumeSkills(resumeText = '', analysis = {}, targetRole = '') {
  const parsed = extractResumeSections(resumeText, analysis);
  const fullLower = String(resumeText || '').toLowerCase();

  // Text from hands-on evidence sections (experience, internships, projects)
  const evidenceText = [
    parsed.sections.work_experience?.content || '',
    parsed.sections.internships?.content || '',
    parsed.sections.projects?.content || '',
  ]
    .join('\n')
    .toLowerCase();

  const candidateSkillSet = new Set(
    (Array.isArray(analysis?.skills) ? analysis.skills : []).map((s) => String(s).trim()).filter(Boolean)
  );

  const categorized = {};
  const stronglyDemonstrated = [];
  const mentionedNotDemonstrated = [];
  const outdatedOrLessRelevant = [];

  for (const [category, skillList] of Object.entries(SKILL_TAXONOMY)) {
    const matchedInCat = [];
    for (const skill of skillList) {
      const sLower = skill.toLowerCase();
      const escaped = sLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = sLower.length <= 3 ? new RegExp(`\\b${escaped}\\b`, 'i') : new RegExp(`\\b${escaped}`, 'i');

      const inResume =
        regex.test(fullLower) ||
        Array.from(candidateSkillSet).some((cs) => cs.toLowerCase() === sLower);

      if (inResume) {
        matchedInCat.push(skill);
        if (category !== 'Soft Skills') {
          if (evidenceText && regex.test(evidenceText)) {
            stronglyDemonstrated.push({ name: skill, category, evidence: 'Demonstrated in Work Experience / Projects' });
          } else {
            mentionedNotDemonstrated.push({ name: skill, category, evidence: 'Listed in Skills/Summary without project or work bullet proof' });
          }
        }
      }
    }
    categorized[category] = matchedInCat;
  }

  for (const legacy of OUTDATED_TECH) {
    if (fullLower.includes(legacy)) {
      outdatedOrLessRelevant.push({
        name: legacy.toUpperCase(),
        reason: 'Legacy technology; modern roles prefer updated equivalents.',
      });
    }
  }

  // Flag skills outside target role relevance if user selected a specific target role
  const roleProfile = selectRoleSkillProfile(targetRole);
  const roleRelevantLower = new Set(
    [...roleProfile.essential, ...roleProfile.highDemand, ...roleProfile.emerging, ...roleProfile.optional].map((s) =>
      s.toLowerCase()
    )
  );
  for (const sk of [...stronglyDemonstrated, ...mentionedNotDemonstrated]) {
    if (targetRole && !roleRelevantLower.has(sk.name.toLowerCase()) && outdatedOrLessRelevant.length < 5) {
      // Only flag as lower-relevance when clearly orthogonal (e.g. CSS for DevOps/Data Science)
      if (
        (roleProfile.role === 'Data Scientist' && ['HTML', 'CSS', 'Tailwind CSS', 'Bootstrap'].includes(sk.name)) ||
        (roleProfile.role === 'DevOps Engineer' && ['HTML', 'CSS', 'Tailwind CSS'].includes(sk.name))
      ) {
        outdatedOrLessRelevant.push({
          name: sk.name,
          reason: `Lower priority for ${roleProfile.role} applications; keep concise.`,
        });
      }
    }
  }

  return {
    categorized,
    stronglyDemonstrated,
    mentionedNotDemonstrated,
    outdatedOrLessRelevant,
    allExtractedNames: Array.from(
      new Set([...Object.values(categorized).flat(), ...candidateSkillSet])
    ),
  };
}

/**
 * Generates personalized, market-informed Recommended Skills grouped into 4 categories.
 */
export async function generateRecommendedSkills({
  resumeId = null,
  resumeText = '',
  analysis = {},
  targetRole = '',
} = {}) {
  const effectiveRole = String(targetRole || analysis?.recommendedRoles?.[0] || 'Software Engineer').trim();
  const skillProfile = extractCategorizedResumeSkills(resumeText, analysis, effectiveRole);
  const roleBlueprint = selectRoleSkillProfile(effectiveRole);

  // Pull live market frequency data from active job providers
  let marketSnapshot = { trendingSkills: [], totalObservedPostings: 0, fetchedAt: new Date().toISOString() };
  try {
    marketSnapshot = await getLiveMarketSnapshot(effectiveRole);
  } catch (err) {
    console.warn('⚠️  Could not fetch market snapshot for skills:', err.message);
  }

  const marketFreqMap = new Map(
    (marketSnapshot.trendingSkills || []).map((t) => [t.skill.toLowerCase(), t.count])
  );

  const demonstratedSet = new Set(skillProfile.stronglyDemonstrated.map((s) => s.name.toLowerCase()));
  const mentionedOnlySet = new Set(skillProfile.mentionedNotDemonstrated.map((s) => s.name.toLowerCase()));

  const buildSkillCard = (skillName, uiCategory, basePriority, baseScore) => {
    const sLower = skillName.toLowerCase();
    const isDemonstrated = demonstratedSet.has(sLower);
    const isMentionedOnly = mentionedOnlySet.has(sLower);
    const marketMentions = marketFreqMap.get(sLower) || 0;

    // Skip skills already strongly demonstrated in experience/projects
    if (isDemonstrated) return null;

    const detail = buildGenericSkillDetail(skillName);
    const scoreBoost = Math.min(12, marketMentions * 2);
    const relevanceScore = Math.min(99, Math.max(52, baseScore + scoreBoost - (isMentionedOnly ? 4 : 0)));

    const statusBadge = isMentionedOnly
      ? 'Improve (Mentioned, Needs Project Proof)'
      : uiCategory === 'Emerging Skills'
      ? 'Emerging Skill'
      : 'Recommended';

    const reason = isMentionedOnly
      ? `Listed on your resume without project/experience proof for ${roleBlueprint.role} roles.`
      : marketMentions > 0
      ? `Requested in ${marketMentions} recent live job posting(s) and core to ${roleBlueprint.role}.`
      : `Core ${uiCategory.toLowerCase().replace(' skills', '')} capability for ${roleBlueprint.role}.`;

    return {
      name: skillName,
      category: uiCategory,
      priority: basePriority,
      relevanceScore,
      statusBadge,
      reason,
      marketDemandCount: marketMentions,
      whatItIs: detail.whatItIs,
      whyRelevantToCandidate: isMentionedOnly
        ? `You already reference ${skillName} in your resume, but hiring managers look for hands-on project or work evidence.`
        : `Adding ${skillName} bridges a direct gap between your current stack (${skillProfile.allExtractedNames.slice(0, 4).join(', ') || 'foundational skills'}) and ${roleBlueprint.role} expectations.`,
      whyCompaniesRequireIt: detail.whyCompaniesRequireIt,
      estimatedLearningDuration: detail.duration,
      prerequisites: detail.prerequisites,
      practicalProjectIdeas: detail.projects,
      recommendedResources: [
        detail.docs,
        {
          title: `YouTube: ${skillName} Tutorials`,
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skillName} tutorial`)}`,
        },
      ],
      youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skillName} tutorial for beginners`)}`,
    };
  };

  const categories = {
    essentialSkills: [],
    highDemandSkills: [],
    emergingSkills: [],
    optionalSkills: [],
  };

  for (const sk of roleBlueprint.essential) {
    const item = buildSkillCard(sk, 'Essential Skills', 'Critical', 88);
    if (item) categories.essentialSkills.push(item);
  }
  for (const sk of roleBlueprint.highDemand) {
    const item = buildSkillCard(sk, 'High-Demand Skills', 'High', 82);
    if (item) categories.highDemandSkills.push(item);
  }
  for (const sk of roleBlueprint.emerging) {
    const item = buildSkillCard(sk, 'Emerging Skills', 'High', 78);
    if (item) categories.emergingSkills.push(item);
  }
  for (const sk of roleBlueprint.optional) {
    const item = buildSkillCard(sk, 'Optional Skills', 'Medium', 66);
    if (item) categories.optionalSkills.push(item);
  }

  // Also inject top trending skills observed from live job postings that aren't already covered
  const alreadyCovered = new Set([
    ...demonstratedSet,
    ...categories.essentialSkills.map((s) => s.name.toLowerCase()),
    ...categories.highDemandSkills.map((s) => s.name.toLowerCase()),
    ...categories.emergingSkills.map((s) => s.name.toLowerCase()),
    ...categories.optionalSkills.map((s) => s.name.toLowerCase()),
  ]);

  for (const trend of marketSnapshot.trendingSkills || []) {
    if (categories.highDemandSkills.length >= 6) break;
    if (!alreadyCovered.has(trend.skill.toLowerCase())) {
      const card = buildSkillCard(trend.skill, 'High-Demand Skills', 'High', 80);
      if (card) {
        categories.highDemandSkills.push(card);
        alreadyCovered.add(trend.skill.toLowerCase());
      }
    }
  }

  // Optional OpenAI refinement for candidate-specific reasons when OPENAI_API_KEY is configured
  const allRecommended = [
    ...categories.essentialSkills,
    ...categories.highDemandSkills,
    ...categories.emergingSkills,
    ...categories.optionalSkills,
  ];

  if (
    process.env.OPENAI_API_KEY &&
    process.env.OPENAI_API_KEY !== 'your_openai_api_key_here' &&
    allRecommended.length > 0 &&
    resumeText.trim().length > 0
  ) {
    try {
      const client = getClient();
      const completion = await client.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are a technical career advisor. Personalize the "reason" and "whyRelevantToCandidate" fields for each recommended skill strictly from the resume and target role. Return ONLY valid JSON.',
          },
          {
            role: 'user',
            content: `Target Role: ${effectiveRole}\nDemonstrated Skills: ${skillProfile.stronglyDemonstrated.map((s) => s.name).join(', ')}\nMentioned Only: ${skillProfile.mentionedNotDemonstrated.map((s) => s.name).join(', ')}\nRecommended Skills: ${allRecommended.map((s) => s.name).join(', ')}\n\nReturn JSON: { "reasons": { "SkillName": { "reason": "short 1-sentence reason", "whyRelevantToCandidate": "1-2 sentences" } } }`,
          },
        ],
      });
      const parsed = JSON.parse(completion.choices[0].message.content);
      if (parsed?.reasons) {
        for (const list of Object.values(categories)) {
          for (const item of list) {
            const custom = parsed.reasons[item.name];
            if (custom?.reason) item.reason = custom.reason;
            if (custom?.whyRelevantToCandidate) item.whyRelevantToCandidate = custom.whyRelevantToCandidate;
          }
        }
      }
    } catch (err) {
      console.warn('⚠️  OpenAI skill reason enrichment skipped:', err.message);
    }
  }

  const skillsToLearnNext = [
    ...categories.essentialSkills,
    ...categories.highDemandSkills,
    ...categories.emergingSkills,
  ]
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 6);

  return {
    resumeId: resumeId || null,
    targetRole: effectiveRole,
    matchedRoleProfile: roleBlueprint.role,
    resumeSkillAudit: {
      categorized: skillProfile.categorized,
      stronglyDemonstrated: skillProfile.stronglyDemonstrated,
      mentionedNotDemonstrated: skillProfile.mentionedNotDemonstrated,
      outdatedOrLessRelevant: skillProfile.outdatedOrLessRelevant,
    },
    categories,
    skillsToLearnNext,
    marketContext: {
      totalObservedPostings: marketSnapshot.totalObservedPostings,
      trendingSkills: marketSnapshot.trendingSkills,
      fetchedAt: marketSnapshot.fetchedAt,
    },
    generatedAt: new Date().toISOString(),
  };
}
