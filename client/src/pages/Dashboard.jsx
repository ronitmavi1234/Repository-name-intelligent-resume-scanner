import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import ATSCard from '../components/ATSCard'
import SkillsCard from '../components/SkillsCard'
import SuggestionsCard from '../components/SuggestionsCard'
import JobCard from '../components/JobCard'
import ClassificationCard from '../components/ClassificationCard'
import FutureJobsCard from '../components/FutureJobsCard'
import OptimizeCard from '../components/OptimizeCard'
import { fetchJobs } from '../services/api'

function Dashboard({ analysisData: propData }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [jobResults, setJobResults] = useState([])
  const [loadingJobs, setLoadingJobs] = useState(false)

  // Get raw data from navigation state, props, or localStorage
  let rawData = location.state?.analysisData || propData
  if (!rawData) {
    const stored = localStorage.getItem('resume_analysis_data')
    if (stored) {
      try {
        rawData = JSON.parse(stored)
      } catch (e) {
        console.error('Failed to parse stored resume analysis:', e)
      }
    }
  }

  // Save active resume analysis to localStorage whenever present
  useEffect(() => {
    if (rawData) {
      localStorage.setItem('resume_analysis_data', JSON.stringify(rawData))
    }
  }, [rawData])

  // The backend returns { success, analysis: {...}, jobs: [...] }
  // Unwrap the analysis object; also handle the case where data IS the analysis directly
  const analysis = rawData?.analysis || rawData
  const data = analysis
  const serverJobs = rawData?.jobs || []
  const classification = rawData?.classification || null
  const futureJobs = rawData?.futureJobs || []

  useEffect(() => {
    // Only fetch additional jobs if the server didn't already provide them
    if (serverJobs.length === 0 && data?.skills && data.skills.length > 0) {
      loadJobs(data.skills)
    } else if (serverJobs.length > 0) {
      setJobResults(serverJobs)
    }
  }, [rawData])

  const loadJobs = async (skills) => {
    setLoadingJobs(true)
    try {
      const response = await fetchJobs(skills)
      const jobs = response.jobs || response.data || response || []
      setJobResults(Array.isArray(jobs) ? jobs : [])
    } catch (error) {
      console.error('Failed to fetch jobs:', error)
      setJobResults([])
    } finally {
      setLoadingJobs(false)
    }
  }

  // No data available — show empty state
  if (!data) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="text-center animate-fade-in-up">
          {/* Icon */}
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-white/5 flex items-center justify-center">
            <svg className="w-10 h-10 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-white mb-3">No Analysis Data</h2>
          <p className="text-gray-400 mb-8 max-w-md mx-auto">
            Upload your resume first to see your personalized dashboard with ATS scores, skill analysis, and job recommendations.
          </p>

          <Link
            to="/"
            className="btn-primary inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            Upload Resume
          </Link>
        </div>
      </div>
    )
  }

  // Extract data fields with sensible defaults
  const {
    name,
    candidateName,
    atsScore,
    ats_score,
    score,
    skills = [],
    missingSkills = [],
    missing_skills = [],
    suggestions = [],
    recommendedRoles = [],
    recommended_roles = [],
    resumeSummary,
    resume_summary,
    summary,
  } = data

  const displayName = name || candidateName || 'Candidate'
  const displayScore = atsScore ?? ats_score ?? score ?? 0
  const displaySkills = skills
  const displayMissing = missingSkills.length > 0 ? missingSkills : missing_skills
  const displaySuggestions = suggestions
  const displayRoles = recommendedRoles.length > 0 ? recommendedRoles : recommended_roles
  const displaySummary = resumeSummary || resume_summary || summary || ''
  const displayJobs = jobResults


  return (
    <div className="min-h-screen pb-16">
      {/* Hero header */}
      <div className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-500/8 rounded-full blur-3xl" />
          <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 animate-fade-in">
            <Link to="/" className="hover:text-gray-300 transition-colors">Home</Link>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <span className="text-gray-400">Dashboard</span>
          </div>

          {/* Header */}
          <div className="animate-fade-in-up">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              Analysis for{' '}
              <span className="gradient-text">{displayName}</span>
            </h1>
            {displaySummary && (
              <p className="text-gray-400 max-w-3xl leading-relaxed text-sm sm:text-base">
                {displaySummary}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ATS Score Card — centered */}
        <div className="max-w-md mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <ATSCard score={displayScore} />
        </div>

        {/* NLP Classification */}
        {classification && (
          <div className="max-w-2xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
            <ClassificationCard classification={classification} />
          </div>
        )}

        {/* Job-Specific Resume Optimization Promotion */}
        <div className="max-w-7xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.18s' }}>
          <OptimizeCard analysisData={rawData} />
        </div>

        {/* Two-column grid: Skills + Suggestions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <SkillsCard skills={displaySkills} missingSkills={displayMissing} />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <SuggestionsCard
              suggestions={displaySuggestions}
              recommendedRoles={displayRoles}
              resumeSummary={displaySummary}
            />
          </div>
        </div>

        {/* Future & Emerging Roles */}
        {futureJobs.length > 0 && (
          <div className="mb-10 animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
            <FutureJobsCard futureJobs={futureJobs} />
          </div>
        )}

        {/* Job Recommendations */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/20 to-blue-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
                </svg>
              </div>
              Job Recommendations
            </h2>
            {loadingJobs && (
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Loading jobs...
              </div>
            )}
          </div>

          {displayJobs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
              {displayJobs.map((job, index) => (
                <JobCard key={index} job={job} />
              ))}
            </div>
          ) : !loadingJobs ? (
            <div className="glass rounded-2xl p-10 text-center">
              <svg className="w-12 h-12 text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
              </svg>
              <p className="text-gray-500 text-sm">
                No job recommendations available at this time.
              </p>
            </div>
          ) : null}
        </div>

        {/* Analyze Another Resume button */}
        <div className="text-center mt-12 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
          <button
            onClick={() => navigate('/')}
            className="btn-primary inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M21.014 4.356v4.992" />
            </svg>
            Analyze Another Resume
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
