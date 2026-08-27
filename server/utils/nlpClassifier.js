// ============================================================
// utils/nlpClassifier.js — NLP-based resume classification
// ============================================================

// Keyword dictionaries for 8 career domains
// Each domain has weighted keywords: higher weight = stronger signal
const DOMAIN_KEYWORDS = {
  'Software Engineering': {
    keywords: {
      'java': 3, 'c++': 3, 'python': 2, 'golang': 3, 'rust': 3,
      'algorithm': 3, 'data structure': 3, 'software engineer': 4,
      'backend': 2, 'systems': 2, 'microservices': 3, 'api': 2,
      'distributed': 3, 'multithreading': 3, 'concurrency': 3,
      'compiler': 3, 'operating system': 3, 'object oriented': 2,
      'design pattern': 3, 'solid': 2, 'agile': 1, 'scrum': 1,
      'git': 1, 'linux': 2, 'testing': 1, 'debugging': 2,
      'software development': 3, 'sdlc': 2, 'code review': 2
    },
    icon: '💻'
  },
  'Web Development': {
    keywords: {
      'html': 2, 'css': 2, 'javascript': 3, 'typescript': 3,
      'react': 3, 'angular': 3, 'vue': 3, 'next.js': 3, 'node.js': 3,
      'express': 2, 'frontend': 3, 'full stack': 3, 'fullstack': 3,
      'responsive': 2, 'tailwind': 2, 'bootstrap': 1, 'sass': 1,
      'webpack': 2, 'rest api': 2, 'graphql': 3, 'mongodb': 2,
      'postgresql': 2, 'mysql': 2, 'web developer': 4, 'spa': 2,
      'dom': 2, 'redux': 2, 'npm': 1, 'web application': 3
    },
    icon: '🌐'
  },
  'Data Science & ML': {
    keywords: {
      'machine learning': 4, 'deep learning': 4, 'data science': 4,
      'tensorflow': 3, 'pytorch': 3, 'scikit': 3, 'pandas': 3,
      'numpy': 2, 'neural network': 4, 'nlp': 3, 'computer vision': 3,
      'regression': 2, 'classification': 2, 'clustering': 2,
      'random forest': 3, 'gradient': 2, 'keras': 3, 'jupyter': 2,
      'r programming': 2, 'statistics': 2, 'data mining': 3,
      'feature engineering': 3, 'model training': 3, 'ai': 2,
      'artificial intelligence': 3, 'data analyst': 3, 'big data': 3,
      'hadoop': 3, 'spark': 3, 'tableau': 2, 'power bi': 2
    },
    icon: '🧠'
  },
  'DevOps & Cloud': {
    keywords: {
      'docker': 3, 'kubernetes': 4, 'aws': 3, 'azure': 3, 'gcp': 3,
      'terraform': 4, 'ansible': 3, 'jenkins': 3, 'ci/cd': 4,
      'devops': 4, 'cloud': 3, 'infrastructure': 3, 'monitoring': 2,
      'linux': 2, 'nginx': 2, 'load balancer': 3, 'serverless': 3,
      'lambda': 3, 'ec2': 2, 's3': 2, 'cloudformation': 3,
      'helm': 3, 'prometheus': 3, 'grafana': 3, 'pipeline': 2,
      'deployment': 2, 'sre': 4, 'site reliability': 4
    },
    icon: '☁️'
  },
  'Cybersecurity': {
    keywords: {
      'security': 3, 'cybersecurity': 4, 'penetration testing': 4,
      'vulnerability': 3, 'firewall': 3, 'encryption': 3, 'malware': 3,
      'siem': 4, 'soc': 3, 'incident response': 4, 'threat': 3,
      'compliance': 2, 'audit': 2, 'risk assessment': 3, 'iso 27001': 3,
      'nist': 3, 'owasp': 3, 'ethical hacking': 4, 'forensics': 3,
      'ids': 3, 'ips': 3, 'vpn': 2, 'ssl': 2, 'tls': 2
    },
    icon: '🔒'
  },
  'Product Management': {
    keywords: {
      'product manager': 4, 'product management': 4, 'roadmap': 3,
      'stakeholder': 3, 'user story': 3, 'sprint': 2, 'backlog': 3,
      'kpi': 3, 'metrics': 2, 'a/b testing': 3, 'user research': 3,
      'market analysis': 3, 'competitive analysis': 3, 'prd': 3,
      'go-to-market': 3, 'prioritization': 3, 'jira': 2, 'confluence': 2,
      'product strategy': 4, 'customer journey': 3, 'mvp': 3
    },
    icon: '📊'
  },
  'Marketing & Growth': {
    keywords: {
      'marketing': 3, 'seo': 3, 'sem': 3, 'content marketing': 3,
      'social media': 3, 'google analytics': 3, 'campaign': 3,
      'email marketing': 3, 'conversion': 3, 'funnel': 3, 'growth': 3,
      'brand': 2, 'copywriting': 3, 'advertising': 2, 'ppc': 3,
      'ctr': 3, 'roi': 2, 'lead generation': 3, 'hubspot': 3,
      'digital marketing': 4, 'influencer': 2, 'engagement': 2
    },
    icon: '📈'
  },
  'Design & UX': {
    keywords: {
      'ui': 3, 'ux': 3, 'user experience': 4, 'user interface': 4,
      'figma': 3, 'sketch': 3, 'adobe xd': 3, 'wireframe': 3,
      'prototype': 3, 'design system': 3, 'typography': 2,
      'color theory': 2, 'interaction design': 4, 'usability': 3,
      'accessibility': 2, 'photoshop': 2, 'illustrator': 2,
      'graphic design': 3, 'visual design': 3, 'responsive design': 3,
      'design thinking': 3, 'user testing': 3, 'heuristic': 3
    },
    icon: '🎨'
  }
};

/**
 * Classifies a resume into career domains using keyword-frequency NLP.
 * @param {string} resumeText - The extracted resume text
 * @returns {Object} Classification result
 */
export function classifyResume(resumeText) {
  if (!resumeText || resumeText.trim().length === 0) {
    return {
      primaryCategory: 'Unknown',
      confidence: 0,
      icon: '❓',
      allCategories: []
    };
  }

  const textLower = resumeText.toLowerCase();
  const scores = {};
  let totalScore = 0;

  // Score each domain
  for (const [domain, config] of Object.entries(DOMAIN_KEYWORDS)) {
    let domainScore = 0;
    for (const [keyword, weight] of Object.entries(config.keywords)) {
      // Count occurrences of this keyword in the text
      const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const matches = textLower.match(regex);
      if (matches) {
        domainScore += matches.length * weight;
      }
    }
    scores[domain] = domainScore;
    totalScore += domainScore;
  }

  // Build sorted results
  const allCategories = Object.entries(scores)
    .map(([name, score]) => ({
      name,
      score,
      percentage: totalScore > 0 ? Math.round((score / totalScore) * 100) : 0,
      icon: DOMAIN_KEYWORDS[name].icon
    }))
    .sort((a, b) => b.score - a.score);

  const top = allCategories[0];

  return {
    primaryCategory: top.name,
    confidence: top.percentage,
    icon: top.icon,
    allCategories: allCategories.filter(c => c.score > 0)
  };
}
