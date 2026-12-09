import { useState, useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { optimizeResumeApi, uploadResume } from '../services/api'
import UploadBox from '../components/UploadBox'

function OptimizeResume() {
  const location = useLocation()
  const navigate = useNavigate()

  // State management
  const [analysisData, setAnalysisData] = useState(null)
  const [jobTitle, setJobTitle] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [uploadingResume, setUploadingResume] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [activeSectionTab, setActiveSectionTab] = useState('Summary')
  const [activePriorityFilter, setActivePriorityFilter] = useState('All')
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [draftReviewed, setDraftReviewed] = useState(false)
  const [draftCopied, setDraftCopied] = useState(false)

  // Presets for rapid testing
  const JOB_PRESETS = [
    {
      title: 'Senior Frontend Engineer (React/TypeScript)',
      description: `We are looking for a Senior Frontend Engineer proficient in React, TypeScript, and modern web application development.
Key Responsibilities:
- Build responsive, accessible, and highly scalable user interfaces using React and Tailwind CSS.
- Optimize web application performance, bundle size, and rendering speed.
- Collaborate with UX designers, backend engineers, and product managers.
- Write unit tests and maintain CI/CD automated deployment pipelines.
Requirements:
- 3+ years experience with React, JavaScript (ES6+), and TypeScript.
- Strong understanding of REST APIs, GraphQL, and State Management (Redux/Zustand).
- Experience with Docker, Git, and automated testing tools (Jest/Testing Library).`
    },
    {
      title: 'Backend Node.js & Cloud Engineer',
      description: `Seeking a Backend Engineer to build robust microservices and cloud infrastructure.
Key Responsibilities:
- Design and implement scalable RESTful and GraphQL APIs using Node.js and Express.
- Work with relational (PostgreSQL) and NoSQL (MongoDB, Redis) databases.
- Deploy applications on AWS cloud infrastructure using Docker and Kubernetes.
- Implement security best practices, authentication, and database query optimization.
Requirements:
- Strong experience in Node.js, Python, or Java.
- Proven experience with AWS (S3, EC2, Lambda), Docker, and Terraform.
- Solid understanding of CI/CD pipelines, Git, and Microservices architecture.`
    },
    {
      title: 'Full-Stack AI Developer',
      description: `Join our team to develop cutting-edge AI-driven software solutions.
Key Responsibilities:
- Build end-to-end full-stack web applications integrating LLMs and Machine Learning models.
- Develop fast backend services in Python (FastAPI/Django) or Node.js.
- Create dynamic React frontend interfaces with modern design systems.
Requirements:
- Proficiency in Python, JavaScript/TypeScript, React, and SQL.
- Experience with OpenAI APIs, LangChain, TensorFlow, or PyTorch.
- Knowledge of Docker, REST APIs, and Cloud Deployment.`
    }
  ]

  // On mount, load existing resume data from location state or localStorage
  useEffect(() => {
    let existingData = location.state?.analysisData
    if (!existingData) {
      const stored = localStorage.getItem('resume_analysis_data')
      if (stored) {
        try {
          existingData = JSON.parse(stored)
        } catch (e) {
          console.error('Failed to parse stored resume analysis:', e)
        }
      }
    }

    if (existingData) {
      setAnalysisData(existingData)
    }

    // Check if target job was passed from JobCard
    if (location.state?.targetJob) {
      const target = location.state.targetJob
      setJobTitle(target.title || '')
      if (target.description) {
        setJobDescription(target.description)
      } else if (target.company || target.location) {
        setJobDescription(`Position: ${target.title}\nCompany: ${target.company || 'N/A'}\nLocation: ${target.location || 'N/A'}\n\nRequired Skills: ${Array.isArray(target.skills) ? target.skills.join(', ') : 'Software Engineering'}`)
      }
    }
  }, [location.state])

  // Handle uploading a new resume directly from this page
  const handleDirectFileUpload = async (file) => {
    setUploadingResume(true)
    setError('')
    try {
      const res = await uploadResume(file)
      setAnalysisData(res)
      setResumeFile(file)
      localStorage.setItem('resume_analysis_data', JSON.stringify(res))
    } catch (err) {
      console.error('Failed to upload resume in optimize page:', err)
      setError(err.response?.data?.error || err.message || 'Failed to parse resume.')
    } finally {
      setUploadingResume(false)
    }
  }

  // Handle optimization execution with simulated multi-stage progress
  const handleAnalyzeMatch = async () => {
    if (!jobDescription.trim()) {
      setError('Please provide a job description to perform matching.')
      return
    }

    if (!analysisData && !resumeFile) {
      setError('Please upload your resume first before running job optimization.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    setLoadingStep(1)

    // Simulate step progress for user feedback
    const timer1 = setTimeout(() => setLoadingStep(2), 600)
    const timer2 = setTimeout(() => setLoadingStep(3), 1200)
    const timer3 = setTimeout(() => setLoadingStep(4), 1800)

    try {
      let payload
      if (resumeFile) {
        payload = new FormData()
        payload.append('resume', resumeFile)
        payload.append('jobTitle', jobTitle)
        payload.append('jobDescription', jobDescription)
      } else {
        const rawAnalysis = analysisData.analysis || analysisData
        payload = {
          resumeId: analysisData.resumeId || '',
          jobTitle,
          jobDescription,
          analysis: rawAnalysis,
          resumeText: rawAnalysis.resumeText || ''
        }
      }

      const response = await optimizeResumeApi(payload)

      if (response.success && response.optimization) {
        setResult(response.optimization)
        setDraftReviewed(false)
      } else {
        throw new Error(response.error || 'Failed to complete job optimization.')
      }
    } catch (err) {
      console.error('Optimization request failed:', err)
      setError(err.response?.data?.error || err.message || 'Optimization process failed. Please check backend connection.')
    } finally {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
      setLoading(false)
    }
  }

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  const analysisObj = analysisData?.analysis || analysisData

  return (
    <div className="min-h-screen pb-20">
      {/* Background decoration */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/3 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 animate-fade-in">
            <Link to="/" className="hover:text-gray-300 transition-colors">Home</Link>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <Link to="/dashboard" className="hover:text-gray-300 transition-colors">Dashboard</Link>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <span className="text-gray-400">Optimize Resume</span>
          </div>

          <div className="animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-semibold mb-4">
              <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.24a6 6 0 00-2.12 4.13m0 0H2.25m4.13 0a6 6 0 004.13-2.12" />
              </svg>
              Job-Specific AI Optimization
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold text-white mb-3">
              Tailor Your Resume to <span className="gradient-text">Any Target Job</span>
            </h1>
            <p className="text-gray-400 max-w-3xl text-sm sm:text-base leading-relaxed">
              Compare your current resume directly against a job description to calculate your job match score, pinpoint skill & keyword gaps, and get AI section rewrites.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main 2-Column Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
          
          {/* STEP 1: Select / Active Resume */}
          <div className="glass rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden animate-fade-in-up">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-primary-500/20 text-primary-400 flex items-center justify-center text-xs font-bold">1</span>
                  Your Resume
                </h3>
                {analysisObj && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    ✓ Resume Loaded
                  </span>
                )}
              </div>

              {analysisObj ? (
                <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10 mb-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-blue-500/20 flex items-center justify-center text-primary-400 flex-shrink-0">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-base font-semibold text-white truncate">
                        {analysisObj.name || 'Analyzed Candidate'}
                      </h4>
                      <p className="text-xs text-gray-400 truncate mt-0.5">
                        Base ATS Score: <span className="text-primary-300 font-medium">{analysisObj.atsScore || 75}/100</span>
                      </p>
                    </div>
                  </div>

                  {/* Skills badges */}
                  {analysisObj.skills && analysisObj.skills.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Detected Skills</p>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {analysisObj.skills.slice(0, 10).map((skill, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-300 text-xs font-medium">
                            {skill}
                          </span>
                        ))}
                        {analysisObj.skills.length > 10 && (
                          <span className="px-2 py-1 text-xs text-gray-500 font-medium">
                            +{analysisObj.skills.length - 10} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Change Resume trigger */}
                  <button
                    onClick={() => setAnalysisData(null)}
                    className="text-xs text-primary-400 hover:text-primary-300 font-medium flex items-center gap-1 transition-colors mt-2"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M21.014 4.356v4.992" />
                    </svg>
                    Upload a different PDF or DOCX resume
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-400">
                    No active resume detected. Upload your PDF or DOCX resume below to enable job matching analysis:
                  </p>
                  <UploadBox onUploadComplete={handleDirectFileUpload} />
                  {uploadingResume && (
                    <div className="flex items-center gap-2 text-primary-400 text-sm py-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Parsing uploaded PDF resume...
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="text-xs text-gray-500 pt-4 border-t border-white/5 flex items-center gap-1.5">
              <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
              Your resume text is extracted securely for job evaluation.
            </div>
          </div>

          {/* STEP 2: Provide Target Job Description */}
          <div className="glass rounded-2xl p-6 sm:p-8 flex flex-col justify-between animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center text-xs font-bold">2</span>
                  Target Job Details
                </h3>
              </div>

              {/* Quick Presets */}
              <div className="mb-4">
                <span className="text-xs text-gray-500 uppercase tracking-wider block mb-2">Try a Sample Job Template</span>
                <div className="flex flex-wrap gap-2">
                  {JOB_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setJobTitle(preset.title)
                        setJobDescription(preset.description)
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 hover:border-white/20 hover:text-white transition-all text-left truncate max-w-[200px]"
                      title={preset.title}
                    >
                      ⚡ {preset.title.split(' ')[0]} {preset.title.split(' ')[1]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Job Title Input */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Job Title (Optional)
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Software Engineer"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-white text-sm outline-none focus:border-primary-500/50 transition-colors"
                />
              </div>

              {/* Job Description Textarea */}
              <div className="mb-5">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                  Job Description / Requirements *
                </label>
                <textarea
                  rows={6}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the target job description, qualifications, and requirements here..."
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 text-white text-sm outline-none focus:border-primary-500/50 transition-colors leading-relaxed placeholder-gray-500 resize-y"
                />
              </div>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                {error}
              </div>
            )}

            {/* Submit Action */}
            <button
              onClick={handleAnalyzeMatch}
              disabled={loading || !jobDescription.trim() || (!analysisData && !resumeFile)}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base font-semibold shadow-lg shadow-primary-500/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? (
                <>
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Analyzing Job Match...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                  Analyze Job Match
                </>
              )}
            </button>
          </div>
        </div>

        {/* STEP 3: Multi-stage Professional Loading State */}
        {loading && (
          <div className="glass rounded-2xl p-10 mb-12 text-center animate-fade-in">
            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-500/20 to-purple-500/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-primary-400 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Analyzing Job Match & Resume Alignment</h3>
            <p className="text-gray-400 text-sm max-w-md mx-auto mb-8">
              Comparing your resume qualifications against target job requirements...
            </p>

            {/* Checklist */}
            <div className="max-w-md mx-auto space-y-3 text-left">
              <div className={`flex items-center gap-3 text-sm transition-all duration-300 ${loadingStep >= 1 ? 'text-emerald-400 font-medium' : 'text-gray-500'}`}>
                {loadingStep >= 1 ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-gray-600 flex items-center justify-center text-xs">○</span>
                )}
                Extracting technical skills & job requirements
              </div>
              <div className={`flex items-center gap-3 text-sm transition-all duration-300 ${loadingStep >= 2 ? 'text-emerald-400 font-medium' : 'text-gray-500'}`}>
                {loadingStep >= 2 ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-gray-600 flex items-center justify-center text-xs">○</span>
                )}
                Comparing candidate experience & skill coverage
              </div>
              <div className={`flex items-center gap-3 text-sm transition-all duration-300 ${loadingStep >= 3 ? 'text-emerald-400 font-medium' : 'text-gray-500'}`}>
                {loadingStep >= 3 ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-gray-600 flex items-center justify-center text-xs">○</span>
                )}
                Calculating weighted Job Match Score (35% Skill, 20% Keyword...)
              </div>
              <div className={`flex items-center gap-3 text-sm transition-all duration-300 ${loadingStep >= 4 ? 'text-emerald-400 font-medium' : 'text-gray-500'}`}>
                {loadingStep >= 4 ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">✓</span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-gray-600 flex items-center justify-center text-xs">○</span>
                )}
                Generating priority recommendations & section rewrites
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Comprehensive Optimization Results Dashboard */}
        {result && !loading && (
          <div className="space-y-10 animate-fade-in-up">
            
            {/* 1. Job Match Score Hero Banner */}
            <div className="glass rounded-2xl p-6 sm:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-primary-500/15 via-blue-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col lg:flex-row items-center justify-between gap-8 relative">
                {/* Left: Score Donut / Gauge */}
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="50" fill="transparent" stroke="currentColor" strokeWidth="10" className="text-white/10" />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="transparent"
                        stroke="url(#matchGradient)"
                        strokeWidth="10"
                        strokeDasharray={314}
                        strokeDashoffset={314 - (314 * result.matchScore) / 100}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                      <defs>
                        <linearGradient id="matchGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#6366f1" />
                          <stop offset="100%" stopColor="#3b82f6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center text-center">
                      <span className="text-3xl font-extrabold text-white tracking-tight">{result.matchScore}%</span>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">Match</span>
                    </div>
                  </div>

                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-semibold mb-2">
                      Job Match Assessment
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1">
                      {result.jobTitle || 'Target Job'}
                    </h2>
                    <p className="text-gray-400 text-sm max-w-md">
                      {result.matchScore >= 80 ? (
                        <span className="text-emerald-400 font-semibold">Excellent match! Your profile aligns strongly with key job criteria.</span>
                      ) : result.matchScore >= 60 ? (
                        <span className="text-amber-400 font-semibold">Good match. A few targeted improvements will make your resume stand out.</span>
                      ) : (
                        <span className="text-red-400 font-semibold">Moderate gap. Follow the optimization steps below to bridge the skill & keyword gaps.</span>
                      )}
                    </p>

                    {/* Score Improvement Estimate Banner */}
                    <div className="mt-4 inline-flex flex-wrap items-center gap-3 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10">
                      <span className="text-xs text-gray-400">
                        Original ATS: <strong className="text-white">{result.originalAtsScore ?? result.matchScore}%</strong>
                      </span>
                      <span className="text-xs text-gray-400">
                        Job Match: <strong className="text-white">{result.matchScore}%</strong>
                      </span>
                      <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                      </svg>
                      <span className="text-xs text-emerald-400 font-semibold">
                        Estimated Optimized ATS: <strong className="text-emerald-300 text-sm">{result.estimatedOptimizedAtsScore ?? result.potentialMatchScore}%</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Component Breakdown (Skill 35%, Keyword 20%, Experience 20%...) */}
                <div className="w-full lg:w-80 space-y-3 bg-white/[0.02] p-4 rounded-xl border border-white/5">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Matching Breakdown</h4>
                  
                  {[
                    { label: 'Skill Match (35%)', score: result.scoreBreakdown?.skillMatch || 75, color: 'bg-primary-500' },
                    { label: 'Keyword Match (20%)', score: result.scoreBreakdown?.keywordMatch || 70, color: 'bg-blue-500' },
                    { label: 'Experience Match (20%)', score: result.scoreBreakdown?.experienceMatch || 80, color: 'bg-purple-500' },
                    { label: 'Education Match (10%)', score: result.scoreBreakdown?.educationMatch || 90, color: 'bg-emerald-500' },
                    { label: 'Responsibility Match (10%)', score: result.scoreBreakdown?.responsibilityMatch || 75, color: 'bg-amber-500' },
                    { label: 'Resume Quality (5%)', score: result.scoreBreakdown?.resumeQuality || 85, color: 'bg-indigo-500' }
                  ].map((item, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-300 font-medium">{item.label}</span>
                        <span className="text-gray-400 font-bold">{item.score}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Skill Matching Categories */}
            <div className="glass rounded-2xl p-6 sm:p-8">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/20 to-blue-500/20 flex items-center justify-center">
                  <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                Skill Match Categories
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Strong Match */}
                <div className="p-5 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Strong Match ({result.skillMatching?.strongMatch?.length || 0})
                    </h4>
                    <span className="text-xs text-emerald-400/70 font-semibold">Found in Resume</span>
                  </div>
                  {result.skillMatching?.strongMatch?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {result.skillMatching.strongMatch.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">No exact skill matches identified.</p>
                  )}
                </div>

                {/* Partial Match */}
                <div className="p-5 rounded-xl bg-amber-500/5 border border-amber-500/20">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      Partial Match ({result.skillMatching?.partialMatch?.length || 0})
                    </h4>
                    <span className="text-xs text-amber-400/70 font-semibold">Related Skills</span>
                  </div>
                  {result.skillMatching?.partialMatch?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {result.skillMatching.partialMatch.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                          </svg>
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">No partial matches identified.</p>
                  )}
                </div>

                {/* Missing Skills */}
                <div className="p-5 rounded-xl bg-red-500/5 border border-red-500/20">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-red-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-400" />
                      Missing Skills ({result.skillMatching?.missingSkills?.length || 0})
                    </h4>
                    <span className="text-xs text-red-400/70 font-semibold">Action Needed</span>
                  </div>
                  {result.skillMatching?.missingSkills?.length > 0 ? (
                    <div className="space-y-2">
                      {result.skillMatching.missingSkills.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                          <span className="text-xs text-red-300 font-semibold truncate flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            {typeof item === 'string' ? item : item.name}
                          </span>
                          {typeof item === 'object' && item.youtubeUrl && (
                            <a
                              href={item.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-red-400 hover:text-red-300 underline font-medium whitespace-nowrap flex items-center gap-0.5"
                            >
                              Learn
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                              </svg>
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">No missing skills detected! Great job.</p>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Keyword Analysis & Weakness Detection */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Keywords Found vs Missing */}
              <div className="glass rounded-2xl p-6 sm:p-8">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                  </svg>
                  Target Keywords Analysis
                </h3>

                <div className="space-y-4">
                  <div>
                    <span className="text-xs text-gray-400 font-semibold block mb-2">Keywords Found in Resume</span>
                    <div className="flex flex-wrap gap-2">
                      {(result.keywordAnalysis?.foundKeywords || []).map((kw, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs font-medium">
                          ✓ {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs text-gray-400 font-semibold block mb-2">Keywords Missing from Resume</span>
                    <div className="flex flex-wrap gap-2">
                      {(result.keywordAnalysis?.missingKeywords || []).map((kw, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-400 text-xs font-medium">
                          ✗ {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Weaknesses Detected */}
              <div className="glass rounded-2xl p-6 sm:p-8">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                  </svg>
                  Job-Specific Weaknesses Detected
                </h3>

                <div className="space-y-3">
                  {(result.weaknesses || []).map((weakness, i) => (
                    <div key={i} className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 leading-relaxed flex items-start gap-2.5">
                      <span className="text-amber-400 font-bold mt-0.5">⚠</span>
                      <span>{weakness}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Priority Recommendations */}
            <div className="glass rounded-2xl p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/20 to-purple-500/20 flex items-center justify-center">
                      <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                      </svg>
                    </div>
                    Priority Optimization Recommendations
                  </h3>
                  <p className="text-gray-400 text-xs mt-1">High, medium, and low priority actions to maximize job compatibility</p>
                </div>

                {/* Priority Filter */}
                <div className="flex rounded-xl bg-white/5 p-1 border border-white/10">
                  {['All', 'High', 'Medium', 'Low'].map((pri) => (
                    <button
                      key={pri}
                      onClick={() => setActivePriorityFilter(pri)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        activePriorityFilter === pri
                          ? 'bg-primary-500 text-white shadow-md'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {pri}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {(result.recommendations || [])
                  .filter(rec => activePriorityFilter === 'All' || rec.priority === activePriorityFilter)
                  .map((rec, i) => {
                    const badgeColor =
                      rec.priority === 'High'
                        ? 'bg-red-500/15 text-red-300 border-red-500/30'
                        : rec.priority === 'Medium'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-blue-500/15 text-blue-300 border-blue-500/30'

                    return (
                      <div key={i} className="p-5 rounded-xl bg-white/[0.02] border border-white/10 hover:border-primary-500/30 transition-all flex flex-col justify-between">
                        <div>
                          <span className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-bold border uppercase tracking-wider mb-3 ${badgeColor}`}>
                            {rec.priority} Priority
                          </span>
                          <h4 className="text-base font-bold text-white mb-2">{rec.title}</h4>
                          <p className="text-gray-400 text-xs leading-relaxed">{rec.description}</p>
                        </div>
                      </div>
                    )
                  })}
              </div>
            </div>

            {/* 5. Resume Section Optimization (Before / After Comparison) */}
            <div className="glass rounded-2xl p-6 sm:p-8">
              <div className="mb-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold mb-2">
                  ✓ Factual Rewrites Only
                </div>
                <h3 className="text-xl font-bold text-white mb-1">
                  Resume Section Optimization (Before / After)
                </h3>
                <p className="text-gray-400 text-xs">
                  Select a section to inspect tailored ATS wording improvements based strictly on facts present in your resume.
                </p>
              </div>

              {/* Section Tabs */}
              <div className="flex flex-wrap gap-2 mb-6 border-b border-white/10 pb-4">
                {(result.sectionSuggestions || []).map((sec, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveSectionTab(sec.section)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      activeSectionTab === sec.section
                        ? 'bg-gradient-to-r from-primary-500 to-purple-600 text-white shadow-lg shadow-primary-500/20'
                        : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    {sec.section} Section
                  </button>
                ))}
              </div>

              {/* Selected Section Before vs After Card */}
              {(result.sectionSuggestions || [])
                .filter(sec => sec.section === activeSectionTab)
                .map((sec, idx) => (
                  <div key={idx} className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
                    {/* Before / Current */}
                    <div className="p-5 rounded-xl bg-white/[0.02] border border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-gray-500" />
                          Current Resume Wording
                        </span>
                      </div>
                      <p className="text-gray-300 text-xs sm:text-sm leading-relaxed p-4 rounded-lg bg-black/30 font-mono border border-white/5">
                        "{sec.current}"
                      </p>
                    </div>

                    {/* After / Suggested */}
                    <div className="p-5 rounded-xl bg-primary-500/5 border border-primary-500/30 relative">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-primary-400 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-primary-400" />
                          Suggested Job-Optimized Version
                        </span>
                        <button
                          onClick={() => copyToClipboard(sec.suggested, idx)}
                          className="px-3 py-1 rounded-lg bg-primary-500/20 hover:bg-primary-500/30 text-primary-300 text-xs font-semibold flex items-center gap-1 transition-all"
                        >
                          {copiedIndex === idx ? '✓ Copied!' : 'Copy Text'}
                        </button>
                      </div>
                      <p className="text-white text-xs sm:text-sm leading-relaxed p-4 rounded-lg bg-black/40 font-mono border border-primary-500/20">
                        "{sec.suggested}"
                      </p>
                    </div>
                  </div>
                ))}
            </div>

            {/* 6. Before/After Summary, Irrelevant Content & Optimized Draft (Requires User Review) */}
            <div className="glass rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                  <p className="font-bold text-emerald-300 uppercase tracking-wider mb-2">Keywords Aligned</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(result.keywordsAdded || []).map((kw, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{kw}</span>
                    ))}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                  <p className="font-bold text-primary-300 uppercase tracking-wider mb-2">Sections Modified</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(result.sectionsModified || []).map((sec, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-primary-500/15 text-primary-300">{sec}</span>
                    ))}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                  <p className="font-bold text-amber-300 uppercase tracking-wider mb-2">Lower-Alignment Content</p>
                  {(result.irrelevantContent || []).length > 0 ? (
                    <ul className="space-y-1 text-gray-300">
                      {result.irrelevantContent.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-400">No major off-target items detected.</p>
                  )}
                </div>
              </div>

              {result.optimizedResumeDraft && (
                <div className="p-5 rounded-xl bg-black/35 border border-primary-500/25 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-base font-bold text-white">Optimized Resume Draft</h4>
                      <p className="text-xs text-gray-400">
                        Generated strictly from your verified facts. Review carefully before copying or downloading.
                      </p>
                    </div>
                  </div>

                  <pre className="p-4 rounded-xl bg-black/50 border border-white/10 text-xs text-gray-200 whitespace-pre-wrap font-mono leading-relaxed max-h-72 overflow-y-auto">
                    {result.optimizedResumeDraft}
                  </pre>

                  <label className="flex items-start gap-2.5 text-xs text-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftReviewed}
                      onChange={(e) => setDraftReviewed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/30 bg-surface-300 text-primary-500"
                    />
                    <span>
                      I have reviewed this optimized draft and verified that all skills, dates, projects, and claims accurately reflect my real experience.
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={!draftReviewed}
                      onClick={() => {
                        navigator.clipboard.writeText(result.optimizedResumeDraft)
                        setDraftCopied(true)
                        setTimeout(() => setDraftCopied(false), 2000)
                      }}
                      className="btn-primary py-2 px-4 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {draftCopied ? '✓ Draft Copied' : 'Copy Optimized Draft'}
                    </button>
                    <button
                      type="button"
                      disabled={!draftReviewed}
                      onClick={() => {
                        const blob = new Blob([result.optimizedResumeDraft], { type: 'text/plain;charset=utf-8' })
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = `optimized-resume-${(result.jobTitle || 'role').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`
                        a.click()
                        URL.revokeObjectURL(url)
                      }}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Download Draft (.txt)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Back to top or Dashboard action */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                </svg>
                Back to Top
              </button>
              <button
                onClick={() => navigate('/dashboard', { state: { analysisData } })}
                className="btn-primary flex items-center gap-2 px-6 py-3"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default OptimizeResume
