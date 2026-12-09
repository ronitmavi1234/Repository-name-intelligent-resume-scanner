// ============================================================
// utils/careerTrendService.js — Dynamic Emerging Career Discovery
// ============================================================
import { getCached, setCached } from './apiCache.js';
import { searchLiveJobs } from './jobSearchService.js';
import { extractResumeSections } from './heatmapService.js';

// Published workforce research references (canonical official report homepages)
const PUBLISHED_TREND_SOURCES = {
  wef: {
    sourceName: 'World Economic Forum — Future of Jobs Report',
    sourceUrl: 'https://www.weforum.org/publications/the-future-of-jobs-report-2025/',
    publicationDate: '2025-01',
    evidenceType: 'Published Workforce Forecast',
  },
  linkedin: {
    sourceName: 'LinkedIn Economic Graph — Jobs on the Rise',
    sourceUrl: 'https://economicgraph.linkedin.com/',
    publicationDate: '2025-01',
    evidenceType: 'Published Workforce Research',
  },
  coursera: {
    sourceName: 'Coursera Global Skills Report',
    sourceUrl: 'https://www.coursera.org/skills-reports/global',
    publicationDate: '2024-06',
    evidenceType: 'Published Learning & Skills Demand Report',
  },
  nasscom: {
    sourceName: 'India Digital & AI Talent Trends (MeitY / Industry)',
    sourceUrl: 'https://www.meity.gov.in/',
    publicationDate: '2025-01',
    evidenceType: 'Regional Employment & Skills Trend',
  },
};

// Starting taxonomy across 6 emerging domains (filtered & ranked dynamically by evidence + profile)
const EMERGING_ROLE_TAXONOMY = [
  // Artificial Intelligence
  {
    title: 'AI Engineer',
    domain: 'Artificial Intelligence',
    searchKeywords: ['AI Engineer', 'Artificial Intelligence'],
    demandLevel: 'Explosive',
    experienceRequirement: '1–4 years (or strong AI project portfolio)',
    requiredSkills: ['Python', 'LLM', 'RAG Architecture', 'FastAPI', 'Docker', 'PyTorch'],
    hiringSectors: ['SaaS & Enterprise Software', 'FinTech', 'HealthTech', 'AI Startups'],
    shortDescription: 'Designs, integrates, and ships production AI applications powered by foundation models and retrieval systems.',
    whyEmerging: 'Rapid enterprise shift from AI prototypes to production copilots, structured extraction, and automated workflows.',
    industryAdoptionScore: 94,
    demandGrowthScore: 95,
    sourceRef: 'wef',
  },
  {
    title: 'Generative AI Engineer',
    domain: 'Artificial Intelligence',
    searchKeywords: ['Generative AI', 'GenAI', 'LLM'],
    demandLevel: 'Explosive',
    experienceRequirement: '1–3 years',
    requiredSkills: ['Python', 'LLM', 'LangChain', 'Prompt Engineering', 'Vector Databases', 'REST APIs'],
    hiringSectors: ['IT Services & GCCs (India)', 'E-Commerce', 'EdTech', 'MediaTech'],
    shortDescription: 'Builds multimodal and text-generation workflows, custom fine-tuned pipelines, and enterprise knowledge assistants.',
    whyEmerging: 'Global Capability Centers (Bengaluru, Hyderabad, Pune) and product firms are scaling GenAI product teams.',
    industryAdoptionScore: 92,
    demandGrowthScore: 96,
    sourceRef: 'linkedin',
  },
  {
    title: 'Agentic AI Engineer',
    domain: 'Artificial Intelligence',
    searchKeywords: ['AI Agent', 'Agentic', 'LLM'],
    demandLevel: 'Explosive',
    experienceRequirement: '2–5 years',
    requiredSkills: ['Python', 'AI Agent Development', 'LLM Evaluation', 'LangChain', 'FastAPI', 'TypeScript'],
    hiringSectors: ['Developer Tools', 'Enterprise Automation', 'FinTech', 'Customer Operations'],
    shortDescription: 'Architects autonomous multi-step AI agents equipped with tool calling, memory, and human-in-the-loop safety.',
    whyEmerging: 'Industry workflows are evolving beyond single-turn chat into autonomous task execution across APIs.',
    industryAdoptionScore: 86,
    demandGrowthScore: 94,
    sourceRef: 'wef',
  },
  {
    title: 'RAG Engineer',
    domain: 'Artificial Intelligence',
    searchKeywords: ['RAG', 'Vector', 'Search'],
    demandLevel: 'Very High',
    experienceRequirement: '1–3 years',
    requiredSkills: ['Python', 'RAG Architecture', 'Vector Databases', 'NLP', 'PostgreSQL', 'LLM Evaluation'],
    hiringSectors: ['LegalTech', 'Enterprise Search', 'HealthTech', 'FinTech'],
    shortDescription: 'Specializes in hybrid retrieval, document chunking, reranking, and citation grounding for enterprise AI.',
    whyEmerging: 'Enterprises require verifiable, hallucination-resistant answers over proprietary knowledge repositories.',
    industryAdoptionScore: 88,
    demandGrowthScore: 90,
    sourceRef: 'coursera',
  },
  {
    title: 'AI Evaluation Engineer',
    domain: 'Artificial Intelligence',
    searchKeywords: ['AI Evaluation', 'LLM', 'Quality'],
    demandLevel: 'Very High',
    experienceRequirement: '2–4 years',
    requiredSkills: ['Python', 'LLM Evaluation', 'Unit Testing', 'NLP', 'CI/CD'],
    hiringSectors: ['AI Labs', 'SaaS Platforms', 'Regulated FinTech'],
    shortDescription: 'Builds automated evaluation harnesses measuring AI faithfulness, regression safety, latency, and cost.',
    whyEmerging: 'Production LLM rollouts fail without continuous automated quality benchmarks before deployment.',
    industryAdoptionScore: 82,
    demandGrowthScore: 89,
    sourceRef: 'wef',
  },
  // Data and Machine Learning
  {
    title: 'MLOps Engineer',
    domain: 'Data and Machine Learning',
    searchKeywords: ['MLOps', 'Machine Learning', 'Kubernetes'],
    demandLevel: 'Very High',
    experienceRequirement: '2–5 years',
    requiredSkills: ['Python', 'MLOps', 'Docker', 'Kubernetes', 'AWS', 'CI/CD'],
    hiringSectors: ['Cloud & SaaS', 'Banking & FinTech', 'Retail Analytics', 'Telecom'],
    shortDescription: 'Automates model training pipelines, registries, serving infrastructure, and drift monitoring in production.',
    whyEmerging: 'Organizations scaling multiple ML/LLM models require reproducible CI/CD/CT pipelines.',
    industryAdoptionScore: 90,
    demandGrowthScore: 91,
    sourceRef: 'linkedin',
  },
  {
    title: 'Machine Learning Engineer',
    domain: 'Data and Machine Learning',
    searchKeywords: ['Machine Learning', 'PyTorch', 'ML'],
    demandLevel: 'Very High',
    experienceRequirement: '1–4 years',
    requiredSkills: ['Python', 'Machine Learning', 'PyTorch', 'Scikit-learn', 'SQL', 'Docker'],
    hiringSectors: ['E-Commerce', 'FinTech', 'Mobility', 'HealthTech'],
    shortDescription: 'Develops, optimizes, and deploys predictive and deep learning systems at scale.',
    whyEmerging: 'Sustained demand across recommendation, fraud detection, pricing, and computer vision products.',
    industryAdoptionScore: 93,
    demandGrowthScore: 88,
    sourceRef: 'coursera',
  },
  {
    title: 'AI Data Engineer',
    domain: 'Data and Machine Learning',
    searchKeywords: ['Data Engineer', 'Spark', 'Pipeline'],
    demandLevel: 'Very High',
    experienceRequirement: '2–4 years',
    requiredSkills: ['Python', 'SQL', 'Apache Spark', 'Airflow', 'Snowflake', 'Vector Databases'],
    hiringSectors: ['Enterprise Data Platforms', 'FinTech', 'Retail', 'IT GCCs'],
    shortDescription: 'Builds unstructured and structured data pipelines feeding analytics, ML training, and RAG indexes.',
    whyEmerging: 'AI quality depends directly on clean, fresh, governed multimodal data pipelines.',
    industryAdoptionScore: 89,
    demandGrowthScore: 89,
    sourceRef: 'wef',
  },
  // Software Engineering
  {
    title: 'Full-Stack AI Developer',
    domain: 'Software Engineering',
    searchKeywords: ['Full Stack', 'React', 'AI'],
    demandLevel: 'Explosive',
    experienceRequirement: '1–4 years',
    requiredSkills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'LLM'],
    hiringSectors: ['Product Startups', 'SaaS', 'EdTech', 'Developer Platforms'],
    shortDescription: 'Builds end-to-end interactive web applications natively powered by AI streaming, RAG, and agent workflows.',
    whyEmerging: 'Startups and product teams seek engineers who own both modern React/Node UX and AI API integration.',
    industryAdoptionScore: 93,
    demandGrowthScore: 94,
    sourceRef: 'linkedin',
  },
  {
    title: 'AI Integration Engineer',
    domain: 'Software Engineering',
    searchKeywords: ['Backend', 'API', 'AI'],
    demandLevel: 'High',
    experienceRequirement: '1–3 years',
    requiredSkills: ['Node.js', 'Python', 'REST APIs', 'TypeScript', 'PostgreSQL', 'Docker'],
    hiringSectors: ['Enterprise SaaS', 'CRM/ERP Vendors', 'Digital Agencies'],
    shortDescription: 'Connects legacy business systems, webhooks, and databases with modern LLM and automation APIs.',
    whyEmerging: 'Traditional software companies are embedding AI capabilities into existing customer workflows.',
    industryAdoptionScore: 86,
    demandGrowthScore: 87,
    sourceRef: 'nasscom',
  },
  {
    title: 'Backend Systems Engineer',
    domain: 'Software Engineering',
    searchKeywords: ['Backend', 'Distributed', 'Node.js'],
    demandLevel: 'High',
    experienceRequirement: '2–5 years',
    requiredSkills: ['Node.js', 'Python', 'PostgreSQL', 'Redis', 'Docker', 'System Design'],
    hiringSectors: ['FinTech', 'Payments', 'SaaS', 'Logistics'],
    shortDescription: 'Architects high-throughput APIs, event queues, caching layers, and fault-tolerant microservices.',
    whyEmerging: 'AI-heavy and real-time digital products place higher concurrency demands on backend infrastructure.',
    industryAdoptionScore: 91,
    demandGrowthScore: 82,
    sourceRef: 'nasscom',
  },
  // Cloud and Infrastructure
  {
    title: 'Platform Engineer',
    domain: 'Cloud and Infrastructure',
    searchKeywords: ['Platform Engineer', 'Kubernetes', 'Terraform'],
    demandLevel: 'Very High',
    experienceRequirement: '2–5 years',
    requiredSkills: ['Kubernetes', 'Docker', 'Terraform', 'AWS', 'CI/CD', 'Linux'],
    hiringSectors: ['Cloud SaaS', 'FinTech', 'Enterprise IT'],
    shortDescription: 'Builds internal developer platforms, golden deployment paths, and self-service cloud infrastructure.',
    whyEmerging: 'Organizations are replacing ad-hoc DevOps tickets with standardized internal developer platforms.',
    industryAdoptionScore: 89,
    demandGrowthScore: 88,
    sourceRef: 'linkedin',
  },
  {
    title: 'Cloud-Native Engineer',
    domain: 'Cloud and Infrastructure',
    searchKeywords: ['Cloud', 'AWS', 'Docker'],
    demandLevel: 'High',
    experienceRequirement: '1–4 years',
    requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Go', 'Linux'],
    hiringSectors: ['Cloud Providers', 'Enterprise SaaS', 'E-Commerce'],
    shortDescription: 'Designs resilient microservices, serverless architectures, and automated cloud deployments.',
    whyEmerging: 'Ongoing enterprise cloud modernization and multi-region reliability requirements.',
    industryAdoptionScore: 88,
    demandGrowthScore: 84,
    sourceRef: 'coursera',
  },
  // Cybersecurity
  {
    title: 'DevSecOps Engineer',
    domain: 'Cybersecurity',
    searchKeywords: ['DevSecOps', 'Security', 'Kubernetes'],
    demandLevel: 'Very High',
    experienceRequirement: '2–5 years',
    requiredSkills: ['DevSecOps', 'CI/CD', 'Docker', 'AWS', 'OWASP', 'Linux'],
    hiringSectors: ['Banking & FinTech', 'Cloud Security', 'Healthcare', 'SaaS'],
    shortDescription: 'Integrates automated vulnerability scanning, secrets management, and compliance checks into CI/CD.',
    whyEmerging: 'Rising software supply-chain threats and regulatory audits require automated shift-left security.',
    industryAdoptionScore: 88,
    demandGrowthScore: 90,
    sourceRef: 'wef',
  },
  {
    title: 'AI Security Engineer',
    domain: 'Cybersecurity',
    searchKeywords: ['Security', 'AI', 'Cybersecurity'],
    demandLevel: 'Very High',
    experienceRequirement: '2–5 years',
    requiredSkills: ['Cybersecurity', 'Python', 'OWASP', 'LLM', 'AWS', 'DevSecOps'],
    hiringSectors: ['Cybersecurity Vendors', 'FinTech', 'Enterprise AI'],
    shortDescription: 'Defends AI pipelines against prompt injection, data exfiltration, model poisoning, and API abuse.',
    whyEmerging: 'Enterprise adoption of LLMs and agents has opened new AI-specific threat surfaces.',
    industryAdoptionScore: 82,
    demandGrowthScore: 92,
    sourceRef: 'wef',
  },
  // Other Emerging Domains
  {
    title: 'Sustainability Data Analyst',
    domain: 'Other Emerging Domains',
    searchKeywords: ['Sustainability', 'ESG', 'Data Analyst'],
    demandLevel: 'Moderate',
    experienceRequirement: '1–3 years',
    requiredSkills: ['SQL', 'Python', 'Power BI', 'Tableau', 'Pandas'],
    hiringSectors: ['Energy & CleanTech', 'Manufacturing', 'ESG Consulting'],
    shortDescription: 'Analyzes carbon accounting, supply-chain emissions, and ESG compliance datasets.',
    whyEmerging: 'Global ESG reporting mandates are creating specialized sustainability analytics teams.',
    industryAdoptionScore: 76,
    demandGrowthScore: 79,
    sourceRef: 'wef',
  },
];

function computeRoleOverlap(role, candidateSkillsLower, resumeLower, targetRoleLower) {
  const matched = [];
  const missing = [];

  for (const reqSkill of role.requiredSkills) {
    const reqLower = reqSkill.toLowerCase();
    const isPresent =
      candidateSkillsLower.some((cs) => cs.includes(reqLower) || reqLower.includes(cs)) ||
      (reqLower.length >= 3 && resumeLower.includes(reqLower));

    if (isPresent) {
      matched.push(reqSkill);
    } else {
      missing.push(reqSkill);
    }
  }

  const skillRatio = matched.length / Math.max(1, role.requiredSkills.length);
  let domainAffinity = 0;

  const hasAiSignals = candidateSkillsLower.some((s) => /python|machine learning|deep learning|pytorch|tensorflow|nlp|llm|rag|pandas|scikit/.test(s)) || /\b(?:machine learning|deep learning|nlp|pytorch|tensorflow|ai)\b/.test(resumeLower);
  const hasWebSignals = candidateSkillsLower.some((s) => /react|javascript|typescript|node|next\.js|html|css|express/.test(s));
  const hasCloudSignals = candidateSkillsLower.some((s) => /docker|kubernetes|aws|azure|gcp|terraform|linux|ci\/cd/.test(s));
  const hasSecSignals = candidateSkillsLower.some((s) => /security|owasp|devsecops|penetration|siem/.test(s));

  if (role.domain === 'Artificial Intelligence' || role.domain === 'Data and Machine Learning') {
    if (hasAiSignals) domainAffinity += 28;
    else if (hasWebSignals && role.title === 'Full-Stack AI Developer') domainAffinity += 25;
  }
  if (role.domain === 'Software Engineering') {
    if (hasWebSignals) domainAffinity += 28;
    if (hasAiSignals && role.title.includes('AI')) domainAffinity += 18;
  }
  if (role.domain === 'Cloud and Infrastructure' && hasCloudSignals) domainAffinity += 28;
  if (role.domain === 'Cybersecurity' && (hasSecSignals || hasCloudSignals)) domainAffinity += 24;

  // Target role bonus
  if (targetRoleLower && (role.title.toLowerCase().includes(targetRoleLower) || targetRoleLower.includes(role.title.toLowerCase().split(' ')[0]))) {
    domainAffinity += 15;
  }

  const compatibilityScore = Math.min(97, Math.max(22, Math.round(25 + skillRatio * 50 + domainAffinity)));

  return {
    matchedSkills: matched,
    missingSkills: missing,
    compatibilityScore,
    prepWeeks: missing.length <= 1 ? '2–4 weeks' : missing.length <= 3 ? '1–2 months' : '3–4 months',
  };
}

/**
 * Discovers and ranks emerging roles grounded in live job postings + workforce reports + candidate profile.
 */
export async function discoverEmergingRoles({
  resumeId = null,
  resumeText = '',
  analysis = {},
  targetRole = '',
  forceRefresh = false,
} = {}) {
  const retrievalDate = new Date().toISOString();
  const marketCacheKey = 'emerging:market_signals';
  let marketPool = !forceRefresh ? getCached(marketCacheKey) : null;

  if (!marketPool) {
    // Query broad tech jobs from active live providers to observe real posting frequencies
    const [aiJobs, devJobs] = await Promise.all([
      searchLiveJobs({ query: 'AI Engineer Machine Learning Python', limit: 25 }),
      searchLiveJobs({ query: 'Full Stack Cloud DevOps Security', limit: 25 }),
    ]);
    const combinedJobs = [...(aiJobs.jobs || []), ...(devJobs.jobs || [])];
    marketPool = {
      jobs: combinedJobs,
      providerReports: aiJobs.providerReports || [],
      fetchedAt: retrievalDate,
    };
    setCached(marketCacheKey, marketPool, 6 * 60 * 60 * 1000); // 6h trend refresh window
  }

  const parsed = extractResumeSections(resumeText, analysis);
  const candidateSkills = Array.from(
    new Set([
      ...(Array.isArray(analysis?.skills) ? analysis.skills : []),
      ...(parsed.extractedProfile?.skills || []),
    ])
  );
  const candidateSkillsLower = candidateSkills.map((s) => s.toLowerCase());
  const resumeLower = String(resumeText || '').toLowerCase();
  const targetRoleLower = String(targetRole || '').toLowerCase();

  const evaluatedRoles = EMERGING_ROLE_TAXONOMY.map((role) => {
    // Count matching live postings & collect real disclosed salaries if any exist
    const matchingPostings = (marketPool.jobs || []).filter((j) => {
      const text = `${j.title} ${j.description} ${(j.requiredSkills || []).join(' ')}`.toLowerCase();
      return role.searchKeywords.some((kw) => text.includes(kw.toLowerCase()));
    });

    const observedPostingsCount = matchingPostings.length;
    const disclosedSalaries = matchingPostings.filter((j) => j.salaryDisclosed).map((j) => `${j.salary} (${j.source})`);
    const postingFrequencyScore = Math.min(95, 45 + observedPostingsCount * 6);

    const overlap = computeRoleOverlap(role, candidateSkillsLower, resumeLower, targetRoleLower);

    // Emerging Career Score (0-100): combines posting frequency, growth signal, adoption, and candidate relevance
    const emergingCareerScore = Math.min(
      98,
      Math.round(
        postingFrequencyScore * 0.25 +
          role.demandGrowthScore * 0.25 +
          role.industryAdoptionScore * 0.20 +
          overlap.compatibilityScore * 0.30
      )
    );

    const sourceInfo = PUBLISHED_TREND_SOURCES[role.sourceRef] || PUBLISHED_TREND_SOURCES.wef;

    return {
      title: role.title,
      domain: role.domain,
      demandLevel: role.demandLevel,
      growthTrend: role.demandLevel, // backwards-compatible field
      emergingCareerScore,
      compatibilityScore: overlap.compatibilityScore,
      experienceRequirement: role.experienceRequirement,
      requiredSkills: role.requiredSkills,
      matchedSkills: overlap.matchedSkills,
      skillGap: overlap.missingSkills,
      estimatedPrepTime: overlap.prepWeeks,
      timeframe: overlap.prepWeeks, // backwards-compatible field
      hiringSectors: role.hiringSectors,
      shortDescription: role.shortDescription,
      whyEmerging: role.whyEmerging,
      reason: role.whyEmerging, // backwards-compatible field
      salaryInfo: disclosedSalaries.length > 0
        ? disclosedSalaries.slice(0, 2).join(' | ')
        : 'Not disclosed in aggregate trend feed (check live jobs for employer-disclosed ranges)',
      evidence: {
        sourceName: sourceInfo.sourceName,
        sourceUrl: sourceInfo.sourceUrl,
        publicationDate: sourceInfo.publicationDate,
        evidenceType: observedPostingsCount > 0 ? 'Published Report + Observed Live Postings' : sourceInfo.evidenceType,
        observedPostingsCount,
        retrievalDate: marketPool.fetchedAt,
        lastUpdated: retrievalDate,
      },
    };
  });

  // Sort by candidate-personalized emerging score so unrelated domains sink cleanly
  const personalizedSorted = [...evaluatedRoles].sort(
    (a, b) => b.compatibilityScore * 0.65 + b.emergingCareerScore * 0.35 - (a.compatibilityScore * 0.65 + a.emergingCareerScore * 0.35)
  );

  // Top 6 personalized emerging roles
  const emergingRoles = personalizedSorted.slice(0, 6);

  // "Emerging Roles You Can Transition Into": high-demand roles where candidate has 1-4 bridge skills to learn
  const transitionRoles = evaluatedRoles
    .filter((r) => r.skillGap.length >= 1 && r.skillGap.length <= 5 && r.compatibilityScore >= 40)
    .sort((a, b) => b.emergingCareerScore - a.emergingCareerScore)
    .slice(0, 4)
    .map((r) => ({
      title: r.title,
      domain: r.domain,
      demandLevel: r.demandLevel,
      emergingCareerScore: r.emergingCareerScore,
      compatibilityScore: r.compatibilityScore,
      estimatedPrepTime: r.estimatedPrepTime,
      matchedSkills: r.matchedSkills,
      skillsNeededToTransition: r.skillGap,
      transitionGuidance: `Build on your existing ${r.matchedSkills.slice(0, 3).join(', ') || 'foundational'} experience by adding ${r.skillGap.slice(0, 3).join(', ')}.`,
      evidence: r.evidence,
    }));

  return {
    resumeId: resumeId || null,
    scoreMethodologyNote:
      'Emerging Career Score (0–100) is an internal estimated metric combining observed live posting frequency, published workforce reports, industry adoption, and your resume compatibility — not an official industry ranking.',
    emergingRoles,
    transitionRoles,
    trendFreshness: {
      observedPostingsPoolSize: (marketPool.jobs || []).length,
      lastRefreshedAt: marketPool.fetchedAt,
      publishedSources: Object.values(PUBLISHED_TREND_SOURCES),
    },
  };
}
