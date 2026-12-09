// ============================================================
// utils/roadmapService.js — AI Career Roadmap & Skill Gap Engine
// ============================================================
import crypto from 'crypto';
import OpenAI from 'openai';

let openai = null;
function getClient() {
  if (!openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

export const EXPERIENCE_LEVELS = ['Fresher', 'Beginner', 'Intermediate', 'Experienced'];
export const LEARNING_DURATIONS = ['1 month', '3 months', '6 months', '12 months'];

// Canonical official documentation & reputable platform landing URLs (never invented)
const VERIFIED_RESOURCE_CATALOG = {
  python: { title: 'Python Official Documentation', provider: 'Python.org', url: 'https://docs.python.org/3/', type: 'Documentation' },
  javascript: { title: 'MDN JavaScript Guide', provider: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', type: 'Documentation' },
  typescript: { title: 'TypeScript Handbook', provider: 'TypeScript', url: 'https://www.typescriptlang.org/docs/', type: 'Documentation' },
  react: { title: 'React Official Learn Guide', provider: 'React.dev', url: 'https://react.dev/learn', type: 'Documentation' },
  nextjs: { title: 'Next.js Documentation', provider: 'Vercel / Next.js', url: 'https://nextjs.org/docs', type: 'Documentation' },
  nodejs: { title: 'Node.js Documentation', provider: 'OpenJS Foundation', url: 'https://nodejs.org/en/docs', type: 'Documentation' },
  express: { title: 'Express.js Guide', provider: 'Express', url: 'https://expressjs.com/', type: 'Documentation' },
  tailwind: { title: 'Tailwind CSS Documentation', provider: 'Tailwind Labs', url: 'https://tailwindcss.com/docs', type: 'Documentation' },
  sql: { title: 'PostgreSQL Official Documentation', provider: 'PostgreSQL', url: 'https://www.postgresql.org/docs/', type: 'Documentation' },
  mongodb: { title: 'MongoDB Manual', provider: 'MongoDB', url: 'https://www.mongodb.com/docs/', type: 'Documentation' },
  docker: { title: 'Docker Official Documentation', provider: 'Docker', url: 'https://docs.docker.com/', type: 'Documentation' },
  kubernetes: { title: 'Kubernetes Documentation', provider: 'CNCF / Kubernetes', url: 'https://kubernetes.io/docs/home/', type: 'Documentation' },
  aws: { title: 'AWS Documentation', provider: 'Amazon Web Services', url: 'https://docs.aws.amazon.com/', type: 'Documentation' },
  git: { title: 'Pro Git & Official Reference', provider: 'Git', url: 'https://git-scm.com/doc', type: 'Documentation' },
  pandas: { title: 'Pandas User Guide', provider: 'PyData', url: 'https://pandas.pydata.org/docs/', type: 'Documentation' },
  sklearn: { title: 'Scikit-learn User Guide', provider: 'Scikit-learn', url: 'https://scikit-learn.org/stable/user_guide.html', type: 'Documentation' },
  pytorch: { title: 'PyTorch Tutorials & Docs', provider: 'PyTorch', url: 'https://pytorch.org/docs/stable/index.html', type: 'Documentation' },
  tensorflow: { title: 'TensorFlow Guide', provider: 'TensorFlow', url: 'https://www.tensorflow.org/learn', type: 'Documentation' },
  fastapi: { title: 'FastAPI Documentation', provider: 'FastAPI', url: 'https://fastapi.tiangolo.com/', type: 'Documentation' },
  kaggle: { title: 'Kaggle Micro-Courses', provider: 'Kaggle', url: 'https://www.kaggle.com/learn', type: 'Course' },
  roadmap: { title: 'Developer Roadmaps', provider: 'roadmap.sh', url: 'https://roadmap.sh/', type: 'Tutorial' },
  leetcode: { title: 'Coding Interview Practice', provider: 'LeetCode', url: 'https://leetcode.com/', type: 'Practice' },
  owasp: { title: 'OWASP Top Ten Security Guide', provider: 'OWASP Foundation', url: 'https://owasp.org/www-project-top-ten/', type: 'Documentation' },
  figma: { title: 'Figma Design Resources', provider: 'Figma', url: 'https://www.figma.com/resource-library/', type: 'Tutorial' },
  mdn_web: { title: 'MDN Web Development Docs', provider: 'MDN Web Docs', url: 'https://developer.mozilla.org/', type: 'Documentation' },
  system_design: { title: 'System Design Roadmap', provider: 'roadmap.sh', url: 'https://roadmap.sh/system-design', type: 'Tutorial' },
};

// Role-specific curriculum & skill blueprints
const ROLE_BLUEPRINTS = {
  'data scientist': {
    canonicalRole: 'Data Scientist',
    includesDSA: false,
    coreSkills: [
      { name: 'Python', importance: 'Critical', time: '2-3 weeks', prereqs: ['Programming basics'], why: 'Primary language for data manipulation, statistical modeling, and ML pipelines.' },
      { name: 'SQL', importance: 'Critical', time: '1-2 weeks', prereqs: ['Relational database concepts'], why: 'Essential for extracting, joining, and aggregating production datasets.' },
      { name: 'Statistics & Probability', importance: 'Critical', time: '2-3 weeks', prereqs: ['High school math / linear algebra'], why: 'Underpins hypothesis testing, A/B testing, and model assumptions.' },
      { name: 'Pandas & NumPy', importance: 'Critical', time: '1-2 weeks', prereqs: ['Python'], why: 'Industry-standard libraries for tabular data cleaning and vectorized math.' },
      { name: 'Data Visualization', importance: 'High', time: '1 week', prereqs: ['Pandas'], why: 'Communicates analytical insights clearly to technical and business stakeholders.' },
      { name: 'Machine Learning (Scikit-learn)', importance: 'Critical', time: '3-4 weeks', prereqs: ['Python', 'Statistics & Probability'], why: 'Builds supervised and unsupervised predictive models.' },
      { name: 'Feature Engineering & EDA', importance: 'High', time: '1-2 weeks', prereqs: ['Pandas & NumPy'], why: 'Drives real-world model accuracy far more than algorithm tuning alone.' },
      { name: 'Deep Learning / PyTorch', importance: 'Medium', time: '3 weeks', prereqs: ['Machine Learning (Scikit-learn)'], why: 'Required for unstructured text, vision, and neural modeling tasks.' },
      { name: 'Git & Reproducible Notebooks', importance: 'High', time: '1 week', prereqs: ['CLI basics'], why: 'Ensures version-controlled experiments and collaborative code review.' },
      { name: 'Model Deployment (FastAPI / Docker)', importance: 'Medium', time: '2 weeks', prereqs: ['Python', 'REST APIs'], why: 'Turns offline models into production inference endpoints.' },
    ],
    phases: {
      foundation: {
        topics: ['Python data structures & scripting', 'Descriptive & inferential statistics, probability distributions', 'SQL queries, joins, window functions & CTEs', 'Git version control & Jupyter workflows'],
        assignments: ['Analyze a public CSV dataset with SQL + Python summary statistics', 'Run a simulated A/B test and compute p-values and confidence intervals'],
        outcomes: ['Write clean analytical Python and SQL queries independently', 'Explain statistical significance and bias-variance basics'],
        resources: ['python', 'sql', 'kaggle'],
      },
      intermediate: {
        topics: ['Exploratory Data Analysis (EDA) with Pandas & Matplotlib/Seaborn', 'Supervised learning: Linear/Logistic Regression, Trees, Random Forests, XGBoost', 'Cross-validation, hyperparameter tuning, precision/recall/ROC-AUC', 'Unsupervised clustering & dimensionality reduction (PCA)'],
        assignments: ['Build an end-to-end churn or credit-risk classifier with scikit-learn Pipelines', 'Document feature importance and error analysis in a clean notebook'],
        outcomes: ['Train, validate, and evaluate classical ML models without data leakage', 'Engineer domain-relevant features from raw data'],
        resources: ['pandas', 'sklearn', 'kaggle'],
      },
      advanced: {
        topics: ['Gradient boosting, time-series forecasting, or NLP embeddings', 'Experiment tracking, model calibration & drift monitoring', 'Serving ML models via FastAPI and Docker containers', 'Communicating ROI & business metrics from model outputs'],
        assignments: ['Package a trained model as a FastAPI inference service inside Docker', 'Add automated input schema validation and unit tests for preprocessing'],
        outcomes: ['Deploy reproducible ML APIs ready for production integration', 'Translate model metrics into clear stakeholder recommendations'],
        resources: ['fastapi', 'docker', 'pytorch'],
      },
      projects: [
        { level: 'Beginner', title: 'Exploratory Business & Cohort Insights Dashboard', description: 'Clean a multi-table dataset using SQL and Pandas, uncover retention drivers, and publish visual findings.', techStack: ['Python', 'SQL', 'Pandas'] },
        { level: 'Intermediate', title: 'End-to-End Predictive Churn / Risk Engine', description: 'Train and compare Logistic Regression, Random Forest, and Gradient Boosting models with SHAP explainability.', techStack: ['Python', 'Scikit-learn', 'Pandas'] },
        { level: 'Advanced', title: 'Production ML Inference & Monitoring API', description: 'Serve an ML model via FastAPI + Docker with automated validation tests, metrics logging, and clean GitHub README.', techStack: ['Python', 'FastAPI', 'Docker', 'Scikit-learn'] },
      ],
      jobPrep: {
        topics: ['SQL & Python data manipulation coding rounds', 'ML case studies (metric selection, leakage, cold-start, A/B testing)', 'Resume quantification of model impact & dataset scale', 'Mock technical & behavioral interviews + targeted applications'],
        assignments: ['Complete 20 timed SQL window-function & Python Pandas problems', 'Conduct 2 mock ML system/case-study walkthroughs using your portfolio projects'],
        outcomes: ['Confidently defend project trade-offs and modeling assumptions in interviews'],
        resources: ['leetcode', 'kaggle', 'roadmap'],
      },
    },
  },
  'ai engineer': {
    canonicalRole: 'AI Engineer',
    includesDSA: true,
    coreSkills: [
      { name: 'Python', importance: 'Critical', time: '2-3 weeks', prereqs: ['Programming basics'], why: 'Core language for LLM orchestration, ML inference, and backend services.' },
      { name: 'Machine Learning & Deep Learning', importance: 'Critical', time: '3-4 weeks', prereqs: ['Python', 'Linear Algebra'], why: 'Provides essential intuition on embeddings, transformers, and training dynamics.' },
      { name: 'PyTorch', importance: 'High', time: '3 weeks', prereqs: ['Python', 'Deep Learning'], why: 'Dominant framework for custom neural architectures and model fine-tuning.' },
      { name: 'LLM APIs & Prompt Engineering', importance: 'Critical', time: '1-2 weeks', prereqs: ['Python', 'REST APIs'], why: 'Enables structured JSON outputs, tool calling, and reliable AI workflows.' },
      { name: 'RAG & Vector Databases', importance: 'Critical', time: '2 weeks', prereqs: ['Embeddings', 'Python'], why: 'Grounds LLM responses in private or real-time knowledge bases.' },
      { name: 'FastAPI / Backend APIs', importance: 'High', time: '2 weeks', prereqs: ['Python', 'HTTP'], why: 'Powers scalable streaming and async AI microservices.' },
      { name: 'Evaluation & Guardrails', importance: 'High', time: '1-2 weeks', prereqs: ['LLM APIs'], why: 'Measures hallucination rate, latency, token cost, and safety in production.' },
      { name: 'Docker & Cloud Deployment', importance: 'High', time: '2 weeks', prereqs: ['Linux CLI', 'Git'], why: 'Packages GPU/API services cleanly across environments.' },
      { name: 'Git & Testing', importance: 'High', time: '1 week', prereqs: ['Python'], why: 'Maintains reliability across prompts, retrieval pipelines, and APIs.' },
    ],
    phases: {
      foundation: {
        topics: ['Modern Python (typing, async/await, virtual environments)', 'Linear algebra, embeddings & transformer architecture fundamentals', 'REST APIs, JSON schemas, and HTTP streaming', 'Git workflows & automated testing with pytest'],
        assignments: ['Build an async Python CLI that calls a chat/embedding endpoint with structured JSON validation', 'Implement cosine similarity search over text chunks from scratch'],
        outcomes: ['Write production-grade async Python', 'Explain how tokenization, embeddings, and attention work'],
        resources: ['python', 'pytorch', 'git'],
      },
      intermediate: {
        topics: ['Retrieval-Augmented Generation (RAG): chunking, hybrid search, reranking', 'Structured tool calling & multi-step agent workflows', 'FastAPI streaming endpoints & rate limiting', 'Model fine-tuning concepts (LoRA / PEFT) with PyTorch'],
        assignments: ['Build a document Q&A RAG pipeline with citation grounding and chunk-size benchmarks', 'Expose the RAG engine via FastAPI with request validation'],
        outcomes: ['Architect grounded RAG applications', 'Expose reliable streaming AI endpoints'],
        resources: ['fastapi', 'pytorch', 'sklearn'],
      },
      advanced: {
        topics: ['LLM evaluation harnesses (faithfulness, relevance, latency & cost)', 'Caching, fallback routing, and prompt injection defenses', 'Containerizing AI services with Docker & cloud deployment', 'Observability & regression testing for AI outputs'],
        assignments: ['Create a 30-case evaluation suite comparing two retrieval strategies', 'Containerize your AI backend with Docker and multi-stage builds'],
        outcomes: ['Ship measurable, cost-aware, and resilient AI systems'],
        resources: ['docker', 'aws', 'owasp'],
      },
      projects: [
        { level: 'Beginner', title: 'Semantic Knowledge Search Engine', description: 'Index technical documents into vector embeddings and serve fast semantic search with citations.', techStack: ['Python', 'Embeddings', 'FastAPI'] },
        { level: 'Intermediate', title: 'Grounded RAG Assistant with Evaluation Harness', description: 'Build a domain Q&A assistant with hybrid retrieval, source citations, and automated accuracy evaluation.', techStack: ['Python', 'FastAPI', 'Vector Search'] },
        { level: 'Advanced', title: 'Containerized Multi-Tool AI Workflow Service', description: 'Deploy an observable AI microservice with tool calling, caching, guardrails, Docker, and CI tests.', techStack: ['Python', 'PyTorch', 'FastAPI', 'Docker'] },
      ],
      jobPrep: {
        topics: ['Python coding & data structures/algorithms practice', 'AI System Design (RAG scale, latency budgets, evals, caching)', 'Portfolio walkthrough & architecture diagrams on GitHub', 'Mock interviews & targeted AI Engineer applications'],
        assignments: ['Write architecture decision records (ADRs) in your top 2 GitHub repos', 'Practice 2 AI system design scenarios (e.g., Enterprise RAG at scale)'],
        outcomes: ['Ready for AI Engineering coding, architecture, and behavioral interviews'],
        resources: ['leetcode', 'system_design', 'roadmap'],
      },
    },
  },
  'full stack developer': {
    canonicalRole: 'Full Stack Developer',
    includesDSA: true,
    coreSkills: [
      { name: 'JavaScript', importance: 'Critical', time: '2-3 weeks', prereqs: ['Programming basics'], why: 'Core language across browser and Node.js runtimes.' },
      { name: 'TypeScript', importance: 'High', time: '1-2 weeks', prereqs: ['JavaScript'], why: 'Prevents runtime bugs and is standard in modern full-stack codebases.' },
      { name: 'HTML & CSS / Tailwind CSS', importance: 'Critical', time: '1-2 weeks', prereqs: ['None'], why: 'Builds accessible, responsive user interfaces.' },
      { name: 'React', importance: 'Critical', time: '3 weeks', prereqs: ['JavaScript', 'HTML/CSS'], why: 'Leading component library for interactive frontend applications.' },
      { name: 'Node.js & Express', importance: 'Critical', time: '2-3 weeks', prereqs: ['JavaScript'], why: 'Powers REST/GraphQL backends, auth, and business logic.' },
      { name: 'SQL / PostgreSQL', importance: 'Critical', time: '2 weeks', prereqs: ['Data modeling basics'], why: 'Ensures ACID transactions, relational schemas, and indexed queries.' },
      { name: 'MongoDB', importance: 'Medium', time: '1 week', prereqs: ['JSON / JavaScript'], why: 'Useful document store for flexible schemas.' },
      { name: 'Authentication & Security', importance: 'High', time: '1-2 weeks', prereqs: ['Node.js', 'HTTP'], why: 'Protects user sessions (JWT/cookies, hashing, RBAC, OWASP).' },
      { name: 'Git & Automated Testing', importance: 'High', time: '1 week', prereqs: ['JavaScript'], why: 'Enables safe team collaboration and regression testing.' },
      { name: 'Docker & CI/CD', importance: 'Medium', time: '1-2 weeks', prereqs: ['CLI basics', 'Git'], why: 'Standardizes builds and cloud deployments.' },
    ],
    phases: {
      foundation: {
        topics: ['Semantic HTML5, responsive CSS Flexbox/Grid, Tailwind CSS', 'Modern JavaScript (ES6+, closures, promises, async/await, DOM)', 'Git branching, pull requests & CLI fundamentals', 'HTTP, REST principles, and JSON APIs'],
        assignments: ['Build a responsive multi-view UI layout without frameworks, then style with Tailwind', 'Create an async API consumer with loading, error, and empty states'],
        outcomes: ['Build accessible responsive pages and clean async JavaScript'],
        resources: ['mdn_web', 'javascript', 'git'],
      },
      intermediate: {
        topics: ['React components, hooks, state management & React Router', 'TypeScript interfaces, generics, and type-safe API clients', 'Node.js & Express REST APIs, middleware, and input validation', 'Relational database design in PostgreSQL + indexing & migrations'],
        assignments: ['Build a CRUD REST API in Node.js + PostgreSQL with schema validation', 'Connect a React + TypeScript frontend with optimistic UI updates'],
        outcomes: ['Architect end-to-end full-stack features with typed contracts'],
        resources: ['react', 'typescript', 'nodejs', 'sql'],
      },
      advanced: {
        topics: ['Authentication (JWT / HTTP-only cookies, password hashing, RBAC)', 'Caching (Redis concepts), pagination, and query optimization', 'Automated integration & component testing', 'Dockerizing frontend + backend and setting up CI pipelines'],
        assignments: ['Add role-based auth and rate limiting to your full-stack app', 'Write a Dockerfile + docker-compose setup for app and database'],
        outcomes: ['Deploy secure, tested, containerized full-stack applications'],
        resources: ['docker', 'nextjs', 'owasp'],
      },
      projects: [
        { level: 'Beginner', title: 'Interactive Task & Analytics Tracker', description: 'Responsive React + Tailwind dashboard with filtering, persistent storage, and clean accessibility.', techStack: ['React', 'JavaScript', 'Tailwind CSS'] },
        { level: 'Intermediate', title: 'Full-Stack Collaboration Platform with Auth & SQL', description: 'REST API in Node.js/Express backed by PostgreSQL, role-based auth, and TypeScript React UI.', techStack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'] },
        { level: 'Advanced', title: 'Multi-Tenant SaaS Starter with Docker & CI', description: 'Production-structured app with caching, automated tests, pagination, error tracking, and containerized deployment.', techStack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Docker'] },
      ],
      jobPrep: {
        topics: ['DSA (Arrays, HashMaps, Trees, Graphs, Sliding Window) in JS/TS', 'Frontend & Backend machine coding + REST API design', 'Resume impact bullets & live deployed portfolio links', 'Mock interviews & targeted job applications'],
        assignments: ['Solve 35 curated medium/easy DSA problems and 2 React machine-coding tasks', 'Ensure every portfolio project has a live link, screenshots, and architecture README'],
        outcomes: ['Prepared for full-stack technical screens, coding rounds, and system design'],
        resources: ['leetcode', 'roadmap', 'system_design'],
      },
    },
  },
  'software engineer': {
    canonicalRole: 'Software Engineer',
    includesDSA: true,
    coreSkills: [
      { name: 'Data Structures & Algorithms', importance: 'Critical', time: '4 weeks', prereqs: ['One core language'], why: 'Core problem-solving foundation tested in software engineering interviews.' },
      { name: 'Python / Java / JavaScript', importance: 'Critical', time: '3 weeks', prereqs: ['Programming basics'], why: 'Primary production engineering language.' },
      { name: 'Object-Oriented & Modular Design', importance: 'High', time: '2 weeks', prereqs: ['Core language'], why: 'Produces maintainable, extensible production codebases.' },
      { name: 'SQL & Databases', importance: 'Critical', time: '2 weeks', prereqs: ['Basic programming'], why: 'Every scalable backend relies on data modeling, transactions, and indexing.' },
      { name: 'REST APIs & Backend Services', importance: 'High', time: '2 weeks', prereqs: ['HTTP', 'Core language'], why: 'Connects distributed services and client applications.' },
      { name: 'Git & Code Review', importance: 'High', time: '1 week', prereqs: ['CLI'], why: 'Mandatory workflow for collaborative software delivery.' },
      { name: 'Automated Testing', importance: 'High', time: '1-2 weeks', prereqs: ['Core language'], why: 'Prevents regressions and enables confident refactoring.' },
      { name: 'System Design & Scalability', importance: 'High', time: '2-3 weeks', prereqs: ['APIs', 'Databases'], why: 'Essential for designing reliable, low-latency distributed systems.' },
      { name: 'Docker & Linux', importance: 'Medium', time: '1-2 weeks', prereqs: ['CLI'], why: 'Standardizes runtime environments and debugging.' },
    ],
    phases: {
      foundation: {
        topics: ['Core language mastery (Python, Java, C++, or TypeScript/Node.js)', 'Time & space complexity, Arrays, Strings, HashMaps, Stacks, Queues', 'Git workflows, debugging tools, and Linux command line', 'Clean code principles and modular functions'],
        assignments: ['Solve 15 foundational array/hashing/two-pointer problems with complexity notes', 'Build a CLI utility with modular tests and clean error handling'],
        outcomes: ['Write clean, tested code and reason about algorithmic complexity'],
        resources: ['git', 'python', 'leetcode'],
      },
      intermediate: {
        topics: ['Trees, Graphs, Recursion, Dynamic Programming & Heaps', 'Relational database design, ACID transactions, SQL indexing', 'Building RESTful services with input validation and structured logging', 'Unit & integration testing patterns'],
        assignments: ['Implement a REST service backed by PostgreSQL with 80%+ test coverage', 'Solve 20 tree/graph/BFS/DFS problems'],
        outcomes: ['Build reliable backend APIs and solve medium algorithmic challenges'],
        resources: ['sql', 'nodejs', 'leetcode'],
      },
      advanced: {
        topics: ['System Design: load balancing, caching, queues, rate limiting, sharding', 'Concurrency, async processing, and fault tolerance', 'Containerization with Docker & CI/CD pipelines', 'Observability: structured logs, metrics, and tracing'],
        assignments: ['Design and document a URL shortener or notification queue architecture', 'Containerize your backend service with Docker and automated CI checks'],
        outcomes: ['Design scalable systems and ship production-ready services'],
        resources: ['system_design', 'docker', 'aws'],
      },
      projects: [
        { level: 'Beginner', title: 'CLI Task & Log Analyzer with Unit Tests', description: 'Modular command-line tool demonstrating clean abstractions, file parsing, and comprehensive tests.', techStack: ['Python / Node.js', 'Git', 'Testing'] },
        { level: 'Intermediate', title: 'Rate-Limited API Service with SQL Persistence', description: 'RESTful backend featuring authentication, indexed SQL queries, pagination, and integration tests.', techStack: ['Node.js / Python', 'PostgreSQL', 'REST API'] },
        { level: 'Advanced', title: 'Distributed Job Queue & Webhook Processor', description: 'Event-driven service handling retries, idempotency, Docker containerization, and load-test benchmarks.', techStack: ['TypeScript / Python', 'PostgreSQL', 'Docker'] },
      ],
      jobPrep: {
        topics: ['Timed DSA coding interviews & explaining trade-offs aloud', 'Low-level (OOP) & High-level System Design interviews', 'Resume bullet optimization with quantified engineering impact', 'Mock interviews & referral/application pipeline'],
        assignments: ['Complete 3 timed 45-minute mock coding + design sessions', 'Polish top 2 GitHub projects with benchmarks and setup docs'],
        outcomes: ['Confident across coding, design, and behavioral SWE interviews'],
        resources: ['leetcode', 'system_design', 'roadmap'],
      },
    },
  },
  'frontend developer': {
    canonicalRole: 'Frontend Developer',
    includesDSA: true,
    coreSkills: [
      { name: 'HTML & CSS', importance: 'Critical', time: '2 weeks', prereqs: ['None'], why: 'Foundation of semantic markup, accessibility, and responsive layouts.' },
      { name: 'JavaScript', importance: 'Critical', time: '3 weeks', prereqs: ['HTML/CSS'], why: 'Powers all browser interactivity, async data fetching, and state.' },
      { name: 'React', importance: 'Critical', time: '3 weeks', prereqs: ['JavaScript'], why: 'Most widely adopted UI component framework.' },
      { name: 'TypeScript', importance: 'High', time: '1-2 weeks', prereqs: ['JavaScript'], why: 'Catches prop/API mismatches before runtime.' },
      { name: 'Tailwind CSS', importance: 'High', time: '1 week', prereqs: ['CSS'], why: 'Accelerates consistent design-system styling.' },
      { name: 'REST APIs / GraphQL Integration', importance: 'High', time: '1 week', prereqs: ['JavaScript'], why: 'Connects frontend interfaces to backend services cleanly.' },
      { name: 'Web Accessibility & Performance', importance: 'High', time: '1-2 weeks', prereqs: ['HTML', 'React'], why: 'Improves Core Web Vitals, SEO, and inclusive usability.' },
      { name: 'Git & Frontend Testing', importance: 'Medium', time: '1 week', prereqs: ['React'], why: 'Verifies UI behavior across components and user flows.' },
    ],
    phases: {
      foundation: {
        topics: ['Semantic HTML5, WCAG accessibility, Flexbox & CSS Grid', 'JavaScript fundamentals: event loop, closures, promises, Fetch API', 'Responsive design & Tailwind CSS utility architecture', 'Git & browser DevTools profiling'],
        assignments: ['Build an accessible, keyboard-navigable landing & dashboard layout', 'Create a debounced search interface using Fetch API'],
        outcomes: ['Craft responsive, accessible UIs without layout bugs'],
        resources: ['mdn_web', 'javascript', 'tailwind'],
      },
      intermediate: {
        topics: ['React component composition, hooks, custom hooks & context', 'TypeScript for React props, events, and API responses', 'Routing, form validation, and error boundaries', 'State management & data-fetching patterns'],
        assignments: ['Build a multi-page React + TypeScript app with complex filtering and forms', 'Refactor duplicated UI logic into reusable custom hooks'],
        outcomes: ['Build maintainable, type-safe React applications'],
        resources: ['react', 'typescript', 'tailwind'],
      },
      advanced: {
        topics: ['Core Web Vitals optimization, code splitting & memoization', 'Next.js SSR/SSG & SEO patterns', 'Component & end-to-end testing', 'Design systems & micro-interaction polish'],
        assignments: ['Audit an app with Lighthouse and improve performance & accessibility scores', 'Write unit/component tests for critical user flows'],
        outcomes: ['Deliver fast, production-grade frontend architectures'],
        resources: ['nextjs', 'react', 'figma'],
      },
      projects: [
        { level: 'Beginner', title: 'Accessible Responsive Portfolio & Component Kit', description: 'Semantic HTML/Tailwind component library with dark mode and full keyboard support.', techStack: ['HTML', 'Tailwind CSS', 'JavaScript'] },
        { level: 'Intermediate', title: 'Interactive Data Explorer Dashboard', description: 'React + TypeScript analytics dashboard with charts, sorting, URL-synced filters, and API integration.', techStack: ['React', 'TypeScript', 'REST APIs'] },
        { level: 'Advanced', title: 'SEO-Ready Full-Featured Web App in Next.js', description: 'SSR/optimized web application with code-splitting, automated UI tests, and Lighthouse score > 90.', techStack: ['Next.js', 'TypeScript', 'Tailwind CSS'] },
      ],
      jobPrep: {
        topics: ['JavaScript/DOM & React machine coding challenges', 'Frontend system design (caching, virtualization, state architecture)', 'Portfolio showcase & resume polish', 'Mock interviews & targeted applications'],
        assignments: ['Build 2 timed React machine-coding widgets (e.g. autocomplete, data table)', 'Ensure every project has a live deployed URL'],
        outcomes: ['Ready for frontend coding, UI architecture, and behavioral rounds'],
        resources: ['roadmap', 'react', 'leetcode'],
      },
    },
  },
  'backend engineer': {
    canonicalRole: 'Backend Engineer',
    includesDSA: true,
    coreSkills: [
      { name: 'Node.js / Python / Java', importance: 'Critical', time: '3 weeks', prereqs: ['Programming basics'], why: 'Core server-side runtime for building APIs and services.' },
      { name: 'REST APIs & Microservices', importance: 'Critical', time: '2 weeks', prereqs: ['HTTP'], why: 'Defines reliable contracts between clients and services.' },
      { name: 'SQL & PostgreSQL', importance: 'Critical', time: '2-3 weeks', prereqs: ['Data modeling'], why: 'Handles transactional consistency, joins, and query performance.' },
      { name: 'Redis & Caching', importance: 'High', time: '1 week', prereqs: ['Backend basics'], why: 'Dramatically reduces database load and response latency.' },
      { name: 'Authentication & Security', importance: 'Critical', time: '1-2 weeks', prereqs: ['HTTP', 'APIs'], why: 'Secures endpoints, credentials, and sensitive user data.' },
      { name: 'Docker & CI/CD', importance: 'High', time: '2 weeks', prereqs: ['Linux CLI', 'Git'], why: 'Standardizes deployments across staging and production.' },
      { name: 'AWS / Cloud Infrastructure', importance: 'High', time: '2-3 weeks', prereqs: ['Docker', 'Networking'], why: 'Hosts scalable services, storage, and managed databases.' },
      { name: 'Automated Testing', importance: 'High', time: '1 week', prereqs: ['Backend language'], why: 'Validates business logic and API contracts.' },
    ],
    phases: {
      foundation: {
        topics: ['HTTP lifecycle, status codes, RESTful conventions & validation', 'Server-side runtime mastery (Node.js/Express or Python/FastAPI)', 'Relational schema modeling, normalization & SQL queries', 'Git & structured error logging'],
        assignments: ['Design a normalized SQL schema for an e-commerce or booking domain', 'Build a validated CRUD API with clean error middleware'],
        outcomes: ['Design clean relational schemas and REST endpoints'],
        resources: ['nodejs', 'sql', 'git'],
      },
      intermediate: {
        topics: ['Authentication (JWT, OAuth2 concepts, RBAC) & OWASP API security', 'PostgreSQL indexing, transactions & query plan analysis', 'Integration testing with isolated test databases', 'Background jobs & asynchronous message queues'],
        assignments: ['Implement RBAC authentication and pagination on a multi-resource API', 'Optimize a slow SQL query using EXPLAIN ANALYZE and indexes'],
        outcomes: ['Build secure, performant, tested backend services'],
        resources: ['express', 'owasp', 'sql'],
      },
      advanced: {
        topics: ['Caching strategies (cache-aside, TTL, invalidation) & rate limiting', 'Containerization with Docker & multi-service orchestration', 'Cloud deployment on AWS (compute, RDS, object storage)', 'Backend System Design & observability'],
        assignments: ['Containerize API + PostgreSQL + Redis using Docker Compose', 'Implement idempotent webhook handling or background worker retries'],
        outcomes: ['Architect resilient, production-ready backend systems'],
        resources: ['docker', 'aws', 'system_design'],
      },
      projects: [
        { level: 'Beginner', title: 'RESTful URL Shortener with Analytics', description: 'Clean backend API with validation, redirect tracking, and SQL persistence.', techStack: ['Node.js / Python', 'SQL'] },
        { level: 'Intermediate', title: 'Role-Based Auth & Inventory API', description: 'Secure API featuring JWT/refresh flow, transactional updates, indexing, and automated tests.', techStack: ['Express / FastAPI', 'PostgreSQL'] },
        { level: 'Advanced', title: 'Containerized Event-Driven Order Service', description: 'Scalable service with caching, rate limiting, worker queue, Docker setup, and benchmarks.', techStack: ['Node.js', 'PostgreSQL', 'Docker', 'AWS'] },
      ],
      jobPrep: {
        topics: ['DSA coding rounds & concurrency/API debugging scenarios', 'Backend System Design (scalability, consistency, caching)', 'Resume quantification of throughput, latency & reliability', 'Mock interviews & targeted backend applications'],
        assignments: ['Practice 3 backend system design prompts (Rate Limiter, Feed, Payment Ledger)', 'Add API benchmarks & OpenAPI/Swagger docs to your top repo'],
        outcomes: ['Prepared for backend coding, database, and system design interviews'],
        resources: ['system_design', 'leetcode', 'roadmap'],
      },
    },
  },
  'devops engineer': {
    canonicalRole: 'DevOps Engineer',
    includesDSA: false,
    coreSkills: [
      { name: 'Linux & Shell Scripting', importance: 'Critical', time: '2 weeks', prereqs: ['CLI basics'], why: 'Every cloud server and container runs on Linux fundamentals.' },
      { name: 'Git & CI/CD Pipelines', importance: 'Critical', time: '2 weeks', prereqs: ['Git'], why: 'Automates testing, builds, and safe zero-downtime releases.' },
      { name: 'Docker', importance: 'Critical', time: '2 weeks', prereqs: ['Linux'], why: 'Packages applications reproducibly across environments.' },
      { name: 'Kubernetes', importance: 'High', time: '3 weeks', prereqs: ['Docker', 'Networking'], why: 'Orchestrates containers at scale with self-healing and rollouts.' },
      { name: 'AWS / Cloud Platforms', importance: 'Critical', time: '3 weeks', prereqs: ['Networking', 'Linux'], why: 'Provides compute, IAM, VPC networking, and managed services.' },
      { name: 'Infrastructure as Code (Terraform)', importance: 'High', time: '2 weeks', prereqs: ['Cloud basics'], why: 'Makes cloud infrastructure version-controlled and repeatable.' },
      { name: 'Monitoring & Observability', importance: 'High', time: '1-2 weeks', prereqs: ['Docker', 'Linux'], why: 'Detects incidents early via metrics, logs, and alerts.' },
      { name: 'Python / Bash Automation', importance: 'Medium', time: '1-2 weeks', prereqs: ['CLI'], why: 'Eliminates manual operational toil.' },
    ],
    phases: {
      foundation: {
        topics: ['Linux permissions, processes, systemd & networking (DNS, TCP/IP, TLS)', 'Bash scripting & Python automation basics', 'Git workflows & branching strategies', 'Reverse proxies (Nginx) & SSL termination'],
        assignments: ['Write a Bash/Python health-check and log-rotation automation script', 'Configure Nginx as a reverse proxy for a local web service'],
        outcomes: ['Troubleshoot Linux systems and automate routine server tasks'],
        resources: ['git', 'python', 'roadmap'],
      },
      intermediate: {
        topics: ['Dockerfiles, multi-stage builds, volumes & container networking', 'CI/CD pipelines (build, lint, test, image push, deploy)', 'Cloud fundamentals on AWS (IAM, VPC, EC2, S3, RDS)', 'Infrastructure as Code with modular Terraform'],
        assignments: ['Build a CI pipeline that tests an app and pushes a multi-stage Docker image', 'Provision a VPC + compute + storage stack declaratively'],
        outcomes: ['Automate build-to-cloud pipelines reproducibly'],
        resources: ['docker', 'aws', 'roadmap'],
      },
      advanced: {
        topics: ['Kubernetes pods, deployments, services, ingress & autoscaling', 'Observability: Prometheus metrics, Grafana dashboards & log aggregation', 'DevSecOps: secrets management, least-privilege IAM, image scanning', 'Incident response, SLOs, and disaster recovery drills'],
        assignments: ['Deploy a multi-tier app to Kubernetes with liveness probes and rolling updates', 'Create alerting rules and an incident runbook'],
        outcomes: ['Operate resilient, observable cloud-native platforms'],
        resources: ['kubernetes', 'docker', 'owasp'],
      },
      projects: [
        { level: 'Beginner', title: 'Automated Multi-Container App with Nginx & Docker Compose', description: 'Containerized web app + database behind Nginx reverse proxy with automated health checks.', techStack: ['Docker', 'Linux', 'Nginx'] },
        { level: 'Intermediate', title: 'Zero-Touch CI/CD & Infrastructure-as-Code Pipeline', description: 'Automated test/build/deploy workflow provisioning cloud infrastructure cleanly with rollback support.', techStack: ['CI/CD', 'AWS', 'Docker', 'Terraform'] },
        { level: 'Advanced', title: 'Observable Kubernetes Production Blueprint', description: 'K8s manifests with autoscaling, secrets hygiene, Prometheus/Grafana monitoring, and runbooks.', techStack: ['Kubernetes', 'Docker', 'AWS'] },
      ],
      jobPrep: {
        topics: ['Linux/networking troubleshooting & incident scenarios', 'CI/CD, Docker, Kubernetes & cloud architecture deep dives', 'Resume metrics (deployment frequency, MTTR, cost savings)', 'Mock interviews & targeted DevOps/SRE applications'],
        assignments: ['Document 2 failure-recovery scenarios and architecture diagrams in GitHub', 'Practice live troubleshooting questions (high CPU, DNS failure, pod CrashLoopBackOff)'],
        outcomes: ['Ready for DevOps, Cloud Engineer, and SRE interviews'],
        resources: ['roadmap', 'kubernetes', 'aws'],
      },
    },
  },
};

function getPhaseSchedule(duration) {
  switch (duration) {
    case '1 month':
      return [
        { weeks: 1, label: 'Week 1' },
        { weeks: 1, label: 'Week 2' },
        { weeks: 0.5, label: 'Week 3 (Days 1–4)' },
        { weeks: 1, label: 'Week 3 (Day 5) – Week 4 (Day 3)' },
        { weeks: 0.5, label: 'Week 4 (Days 4–7)' },
      ];
    case '6 months':
      return [
        { weeks: 4, label: 'Weeks 1–4 (Month 1)' },
        { weeks: 6, label: 'Weeks 5–10 (Months 2–2.5)' },
        { weeks: 5, label: 'Weeks 11–15 (Months 3–4)' },
        { weeks: 6, label: 'Weeks 16–21 (Months 4–5.5)' },
        { weeks: 3, label: 'Weeks 22–24 (Month 6)' },
      ];
    case '12 months':
      return [
        { weeks: 8, label: 'Months 1–2 (Weeks 1–8)' },
        { weeks: 12, label: 'Months 3–5 (Weeks 9–20)' },
        { weeks: 10, label: 'Months 6–8 (Weeks 21–30)' },
        { weeks: 12, label: 'Months 9–10.5 (Weeks 31–42)' },
        { weeks: 6, label: 'Months 11–12 (Weeks 43–48)' },
      ];
    case '3 months':
    default:
      return [
        { weeks: 2, label: 'Weeks 1–2' },
        { weeks: 3, label: 'Weeks 3–5' },
        { weeks: 2, label: 'Weeks 6–7' },
        { weeks: 3, label: 'Weeks 8–10' },
        { weeks: 2, label: 'Weeks 11–12' },
      ];
  }
}

function selectBlueprint(targetRole = '') {
  const lower = targetRole.toLowerCase();
  if (/data\s*scien|machine\s*learning|\bml\b/.test(lower)) return ROLE_BLUEPRINTS['data scientist'];
  if (/\bai\b|llm|genai|nlp|computer\s*vision/.test(lower)) return ROLE_BLUEPRINTS['ai engineer'];
  if (/full[\s\-]*stack|mern|mean/.test(lower)) return ROLE_BLUEPRINTS['full stack developer'];
  if (/front[\s\-]*end|\breact\b|\bangular\b|\bvue\b|\bui\b/.test(lower)) return ROLE_BLUEPRINTS['frontend developer'];
  if (/back[\s\-]*end|\bapi\b|node\.?js|django|spring/.test(lower)) return ROLE_BLUEPRINTS['backend engineer'];
  if (/devops|sre|cloud|platform|kubernetes|infrastructure/.test(lower)) return ROLE_BLUEPRINTS['devops engineer'];
  if (/data\s*analy|business\s*intellig|bi\b/.test(lower)) return ROLE_BLUEPRINTS['data scientist'];
  return ROLE_BLUEPRINTS['software engineer'];
}

function normalizeSkillToken(s = '') {
  return String(s).toLowerCase().replace(/[^a-z0-9+#.]/g, '');
}

function skillMatchesCandidate(reqSkillName, candidateSkillsLower, resumeTextLower) {
  const reqLower = reqSkillName.toLowerCase();
  const parts = reqLower.split(/[\/,&()]+/).map((p) => p.trim()).filter((p) => p.length >= 2);
  for (const part of parts) {
    const normPart = normalizeSkillToken(part);
    if (candidateSkillsLower.some((cs) => normalizeSkillToken(cs).includes(normPart) || normPart.includes(normalizeSkillToken(cs)))) {
      return true;
    }
    if (part.length >= 3 && resumeTextLower.includes(part)) {
      return true;
    }
  }
  return false;
}

function mapResources(resourceKeys = []) {
  const unique = new Set(resourceKeys);
  return Array.from(unique)
    .map((key) => VERIFIED_RESOURCE_CATALOG[key])
    .filter(Boolean);
}

function buildPhaseTasks(phaseNumber, topics = [], assignments = [], projects = []) {
  const tasks = [];
  topics.forEach((t, idx) => {
    tasks.push({
      id: `p${phaseNumber}_topic_${idx + 1}`,
      title: `Study: ${t}`,
      category: 'topic',
      completed: false,
    });
  });
  assignments.forEach((a, idx) => {
    tasks.push({
      id: `p${phaseNumber}_exercise_${idx + 1}`,
      title: `Practice: ${a}`,
      category: 'exercise',
      completed: false,
    });
  });
  projects.forEach((p, idx) => {
    tasks.push({
      id: `p${phaseNumber}_project_${idx + 1}`,
      title: `Build (${p.level}): ${p.title}`,
      category: 'project',
      completed: false,
    });
  });
  return tasks;
}

/**
 * Performs Skill Gap Analysis comparing resume context to target role requirements.
 */
function computeSkillGapAnalysis({ candidateSkills = [], resumeText = '', blueprint, experienceLevel }) {
  const resumeTextLower = String(resumeText || '').toLowerCase();
  const candidateSkillsClean = Array.from(new Set(candidateSkills.filter(Boolean)));
  const candidateSkillsLower = candidateSkillsClean.map((s) => s.toLowerCase());

  const existingSkills = [];
  const missingSkills = [];
  const skillsToImprove = [];

  for (const reqSkill of blueprint.coreSkills) {
    const matched = skillMatchesCandidate(reqSkill.name, candidateSkillsLower, resumeTextLower);
    if (matched) {
      existingSkills.push({
        name: reqSkill.name,
        importance: reqSkill.importance,
        evidence: 'Demonstrated in uploaded resume',
      });

      // Skills the candidate already has that need deeper mastery for production / target level
      const needsDeepening =
        experienceLevel === 'Fresher' ||
        experienceLevel === 'Beginner' ||
        reqSkill.importance === 'Critical' ||
        skillsToImprove.length < 3;

      if (needsDeepening && skillsToImprove.length < 5) {
        skillsToImprove.push({
          name: reqSkill.name,
          currentSignal: 'Listed in resume',
          targetDepth: experienceLevel === 'Intermediate' || experienceLevel === 'Experienced'
            ? 'Production architecture, edge cases, and performance optimization'
            : 'End-to-end project implementation and interview fluency',
          recommendation: `Apply ${reqSkill.name} in a measurable project with automated tests and documented trade-offs.`,
        });
      }
    } else {
      missingSkills.push({
        name: reqSkill.name,
        importance: reqSkill.importance,
        whyItMatters: reqSkill.why,
        estimatedLearningTime: reqSkill.time,
        prerequisites: reqSkill.prereqs,
      });
    }
  }

  // Also include additional candidate skills outside the core role list
  for (const cs of candidateSkillsClean) {
    const alreadyListed = existingSkills.some((e) => normalizeSkillToken(e.name) === normalizeSkillToken(cs));
    if (!alreadyListed && existingSkills.length < 12) {
      existingSkills.push({
        name: cs,
        importance: 'Supporting',
        evidence: 'Extracted from resume',
      });
    }
  }

  return {
    existingSkills,
    missingSkills,
    skillsToImprove,
  };
}

/**
 * Generates a personalized 5-phase Career Roadmap + Skill Gap Analysis.
 */
export async function generateCareerRoadmap({
  resumeId = null,
  resumeText = '',
  analysis = {},
  heatmap = null,
  targetRole,
  experienceLevel = 'Beginner',
  duration = '3 months',
  industry = '',
}) {
  const cleanRole = String(targetRole || '').trim() || 'Software Engineer';
  const cleanLevel = EXPERIENCE_LEVELS.includes(experienceLevel) ? experienceLevel : 'Beginner';
  const cleanDuration = LEARNING_DURATIONS.includes(duration) ? duration : '3 months';
  const cleanIndustry = String(industry || '').trim();

  const candidateProfile = {
    name: analysis?.name || heatmap?.extractedProfile?.name || 'Candidate',
    skills: Array.from(
      new Set([
        ...(Array.isArray(analysis?.skills) ? analysis.skills : []),
        ...(Array.isArray(heatmap?.extractedProfile?.skills) ? heatmap.extractedProfile.skills : []),
      ])
    ),
    education: Array.isArray(analysis?.education) && analysis.education.length > 0
      ? analysis.education
      : (heatmap?.extractedProfile?.education || []),
    experience: analysis?.experience || '',
    projects: heatmap?.extractedProfile?.projects || [],
  };

  const blueprint = selectBlueprint(cleanRole);
  const skillGap = computeSkillGapAnalysis({
    candidateSkills: candidateProfile.skills,
    resumeText,
    blueprint,
    experienceLevel: cleanLevel,
  });

  const schedule = getPhaseSchedule(cleanDuration);
  const industryNote = cleanIndustry ? ` (tailored for the ${cleanIndustry} domain)` : '';
  const isAccelerated = cleanLevel === 'Intermediate' || cleanLevel === 'Experienced';
  const missingNames = skillGap.missingSkills.map((m) => m.name);

  let phases = [
    {
      id: 'phase_1',
      phaseNumber: 1,
      title: 'Foundation',
      subtitle: isAccelerated
        ? `Close core gaps & standardize engineering fundamentals for ${cleanRole}`
        : `Master essential building blocks required for ${cleanRole}`,
      estimatedDuration: schedule[0].label,
      durationWeeks: schedule[0].weeks,
      topics: isAccelerated
        ? [...blueprint.phases.foundation.topics.slice(0, 2), ...(missingNames.slice(0, 2).map((s) => `Rapid onboarding on missing foundation: ${s}`))]
        : blueprint.phases.foundation.topics,
      requiredSkills: blueprint.coreSkills.slice(0, 4).map((s) => s.name),
      practicalAssignments: blueprint.phases.foundation.assignments,
      projectSuggestions: [],
      expectedOutcomes: blueprint.phases.foundation.outcomes,
      resources: mapResources(blueprint.phases.foundation.resources),
    },
    {
      id: 'phase_2',
      phaseNumber: 2,
      title: 'Intermediate Skills',
      subtitle: `Role-specific frameworks, libraries & practical implementation${industryNote}`,
      estimatedDuration: schedule[1].label,
      durationWeeks: schedule[1].weeks,
      topics: blueprint.phases.intermediate.topics,
      requiredSkills: [...missingNames.slice(0, 3), ...blueprint.coreSkills.slice(3, 6).map((s) => s.name)].slice(0, 5),
      practicalAssignments: blueprint.phases.intermediate.assignments,
      projectSuggestions: [],
      expectedOutcomes: blueprint.phases.intermediate.outcomes,
      resources: mapResources(blueprint.phases.intermediate.resources),
    },
    {
      id: 'phase_3',
      phaseNumber: 3,
      title: 'Advanced Learning',
      subtitle: `Production architecture, optimization & industry tooling${industryNote}`,
      estimatedDuration: schedule[2].label,
      durationWeeks: schedule[2].weeks,
      topics: blueprint.phases.advanced.topics,
      requiredSkills: blueprint.coreSkills.slice(5).map((s) => s.name),
      practicalAssignments: blueprint.phases.advanced.assignments,
      projectSuggestions: [],
      expectedOutcomes: blueprint.phases.advanced.outcomes,
      resources: mapResources(blueprint.phases.advanced.resources),
    },
    {
      id: 'phase_4',
      phaseNumber: 4,
      title: 'Projects and Portfolio',
      subtitle: `Progressive Beginner -> Intermediate -> Industry-Level Builds & GitHub Portfolio${industryNote}`,
      estimatedDuration: schedule[3].label,
      durationWeeks: schedule[3].weeks,
      topics: [
        'Beginner project: Validate core syntax and clean structure',
        'Intermediate project: Multi-component integration with persistent data',
        `Advanced industry-level project: Production-grade ${cleanIndustry || cleanRole} capstone`,
        'GitHub portfolio polish: Architecture READMEs, live demos, tests & clean commit history',
      ],
      requiredSkills: Array.from(new Set([...candidateProfile.skills.slice(0, 3), ...missingNames.slice(0, 3)])),
      practicalAssignments: [
        'Deploy at least 2 portfolio projects with live links or reproducible Docker setup',
        'Write concise READMEs highlighting problem statement, architecture, and measured benchmarks',
      ],
      projectSuggestions: blueprint.phases.projects.map((p) => ({
        ...p,
        description: cleanIndustry
          ? `${p.description} Contextualize data/workflows for ${cleanIndustry} use cases.`
          : p.description,
      })),
      expectedOutcomes: [
        '3 tiered portfolio projects (Beginner, Intermediate, Advanced) ready for recruiter & hiring manager review',
        'Structured GitHub profile demonstrating real-world engineering depth',
      ],
      resources: mapResources(['git', 'docker', 'roadmap']),
    },
    {
      id: 'phase_5',
      phaseNumber: 5,
      title: 'Job Preparation',
      subtitle: `Interview readiness, resume optimization & targeted ${cleanRole} applications`,
      estimatedDuration: schedule[4].label,
      durationWeeks: schedule[4].weeks,
      topics: blueprint.phases.jobPrep.topics,
      requiredSkills: [
        blueprint.includesDSA ? 'DSA & Problem Solving' : 'Role-Specific Technical Case Studies',
        'System / Architecture Communication',
        'ATS Resume Optimization',
      ],
      practicalAssignments: blueprint.phases.jobPrep.assignments,
      projectSuggestions: [],
      expectedOutcomes: blueprint.phases.jobPrep.outcomes,
      resources: mapResources(blueprint.phases.jobPrep.resources),
    },
  ];

  // Optional OpenAI customization when API key is configured (keeps verified resources & schema)
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
    try {
      const client = getClient();
      const completion = await client.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are a Principal Career Architect. Personalize the candidate's 5-phase learning roadmap and skill gap explanation for their exact target role, experience level, duration, and existing resume skills.
CRITICAL RULES:
- Do NOT invent URLs. Do NOT include any URLs in your JSON output; resource links are attached separately from a verified catalog.
- Adapt Phase 1-5 strictly to the target role and experience level.`,
          },
          {
            role: 'user',
            content: `Target Role: ${cleanRole}
Experience Level: ${cleanLevel}
Duration: ${cleanDuration}
Industry: ${cleanIndustry || 'General Technology'}
Existing Skills: ${candidateProfile.skills.join(', ') || 'None detected'}
Missing Core Skills: ${missingNames.join(', ') || 'None'}
Education: ${candidateProfile.education.join(', ') || 'Not specified'}

Return JSON:
{
  "roleSummary": "2 concise sentences on how this candidate transitions to ${cleanRole}",
  "phases": [
    {
      "phaseNumber": 1,
      "subtitle": "Tailored subtitle",
      "topics": ["topic1", "topic2", "topic3", "topic4"],
      "practicalAssignments": ["assignment1", "assignment2"],
      "expectedOutcomes": ["outcome1", "outcome2"]
    }
  ]
}`,
          },
        ],
      });

      const aiData = JSON.parse(completion.choices[0].message.content);
      if (Array.isArray(aiData?.phases)) {
        const aiPhaseMap = new Map(aiData.phases.map((p) => [p.phaseNumber, p]));
        phases = phases.map((phase) => {
          const aiP = aiPhaseMap.get(phase.phaseNumber);
          if (!aiP) return phase;
          return {
            ...phase,
            subtitle: aiP.subtitle || phase.subtitle,
            topics: Array.isArray(aiP.topics) && aiP.topics.length > 0 ? aiP.topics : phase.topics,
            practicalAssignments: Array.isArray(aiP.practicalAssignments) && aiP.practicalAssignments.length > 0 ? aiP.practicalAssignments : phase.practicalAssignments,
            expectedOutcomes: Array.isArray(aiP.expectedOutcomes) && aiP.expectedOutcomes.length > 0 ? aiP.expectedOutcomes : phase.expectedOutcomes,
          };
        });
      }
    } catch (err) {
      console.warn('⚠️  Roadmap OpenAI personalization skipped, using blueprint engine:', err.message);
    }
  }

  // Build interactive tasks for every phase
  phases = phases.map((phase) => ({
    ...phase,
    tasks: buildPhaseTasks(
      phase.phaseNumber,
      phase.topics,
      phase.practicalAssignments,
      phase.projectSuggestions
    ),
  }));

  const roadmapId = crypto.randomUUID();
  const totalTasks = phases.reduce((sum, p) => sum + p.tasks.length, 0);

  return {
    roadmapId,
    resumeId,
    targetRole: cleanRole,
    matchedBlueprint: blueprint.canonicalRole,
    experienceLevel: cleanLevel,
    duration: cleanDuration,
    industry: cleanIndustry || null,
    candidateProfile,
    skillGap,
    phases,
    progress: {
      totalTasks,
      completedTasks: 0,
      completionPercentage: 0,
      phaseProgress: phases.map((p) => ({
        phaseId: p.id,
        phaseNumber: p.phaseNumber,
        title: p.title,
        totalTasks: p.tasks.length,
        completedTasks: 0,
        percentage: 0,
      })),
    },
  };
}
