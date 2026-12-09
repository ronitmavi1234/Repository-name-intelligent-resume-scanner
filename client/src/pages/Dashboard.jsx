import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import ATSCard from '../components/ATSCard'
import SkillsCard from '../components/SkillsCard'
import SuggestionsCard from '../components/SuggestionsCard'
import JobCard from '../components/JobCard'
import ClassificationCard from '../components/ClassificationCard'
import FutureJobsCard from '../components/FutureJobsCard'
import OptimizeCard from '../components/OptimizeCard'
import ResumeHeatmap from '../components/ResumeHeatmap'
import CareerRoadmap from '../components/CareerRoadmap'
import ApplicationTracker from '../components/ApplicationTracker'
import { fetchRecommendedJobsApi, fetchHeatmapApi } from '../services/api'

function Dashboard({ analysisData: propData }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [jobResults, setJobResults] = useState([])
  const [marketTrends, setMarketTrends] = useState(null)
  const [loadingJobs, setLoadingJobs] = useState(false)
  const [activeTab, setActiveTab] = useState(location.state?.activeTab || 'overview')
  const [heatmapData, setHeatmapData] = useState(null)
  const [loadingHeatmap, setLoadingHeatmap] = useState(false)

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

  useEffect(() => {
    if (rawData) {
      localStorage.setItem('resume_analysis_data', JSON.stringify(rawData))
    }
  }, [rawData])

  const resumeId = rawData?.resumeId || null
  const analysis = rawData?.analysis || rawData
  const data = analysis
  const serverJobs = rawData?.jobs || []
  const classification = rawData?.classification || null
  const futureJobs = rawData?.futureJobs || []
  const skillRecommendations = rawData?.skillRecommendations || null
  const emergingCareerIntel = rawData?.emergingCareerIntel || null

  useEffect(() => {
    if (rawData?.heatmap) {
      setHeatmapData(rawData.heatmap)
    } else if (data) {
      loadHeatmap(rawData)
    }
  }, [resumeId])

  useEffect(() => {
    if (rawData?.marketTrends) {
      setMarketTrends(rawData.marketTrends)
    }
    if (serverJobs.length === 0 && data?.skills && data.skills.length > 0) {
      loadJobs()
    } else if (serverJobs.length > 0) {
      setJobResults(serverJobs)
    }
  }, [rawData])

  const loadHeatmap = async (sourceData) => {
    setLoadingHeatmap(true)
    try {
      const res = await fetchHeatmapApi({
        resumeId: sourceData?.resumeId,
        analysis: sourceData?.analysis || sourceData,
      })
      if (res?.success && res.heatmap) {
        setHeatmapData(res.heatmap)
        const updated = { ...sourceData, heatmap: res.heatmap }
        localStorage.setItem('resume_analysis_data', JSON.stringify(updated))
      }
    } catch (err) {
      console.error('Failed to load heatmap:', err)
    } finally {
      setLoadingHeatmap(false)
    }
  }

  const loadJobs = async () => {
    setLoadingJobs(true)
    try {
      const response = await fetchRecommendedJobsApi({ resumeId: resumeId || '', limit: 9 })
      const jobs = response.jobs || response.bestCareerMatches || []
      setJobResults(Array.isArray(jobs) ? jobs : [])
      if (response.marketTrends) setMarketTrends(response.marketTrends)
    } catch (error) {
      console.error('Failed to fetch recommended jobs:', error)
      setJobResults([])
    } finally {
      setLoadingJobs(false)
    }
  }

  if (!data) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="text-center animate-fade-in-up">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-white/5 flex items-center justify-center">
            <svg className="w-10 h-10 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-white mb-3">No Analysis Data</h2>
          <p className="text-gray-400 mb-8 max-w-md mx-auto">
            Upload your resume first to see your personalized dashboard with ATS scores, Resume Heatmap, Career Roadmap, and live job matches.
          </p>

          <Link to="/" className="btn-primary inline-flex items-center gap-2">
            Upload Resume
          </Link>
        </div>
      </div>
    )
  }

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
  const bestMatchesTop5 = displayJobs.slice(0, 5)
  const skillsNext = skillRecommendations?.skillsToLearnNext || []

  return (
    <div className="min-h-screen pb-16">
      {/* Hero header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-500/8 rounded-full blur-3xl" />
          <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 animate-fade-in">
            <Link to="/" className="hover:text-gray-300 transition-colors">Home</Link>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <span className="text-gray-400">Dashboard</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 animate-fade-in-up">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
                Analysis for <span className="gradient-text">{displayName}</span>
              </h1>
              {displaySummary && (
                <p className="text-gray-400 max-w-3xl leading-relaxed text-sm sm:text-base">
                  {displaySummary}
                </p>
              )}
            </div>

            {/* Dashboard Feature Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white/[0.04] border border-white/10 self-start lg:self-auto">
              {[
                { id: 'overview', label: 'Overview & ATS' },
                { id: 'heatmap', label: 'Resume Heatmap', badge: heatmapData?.overallScore },
                { id: 'roadmap', label: 'Career Roadmap' },
                { id: 'tracker', label: 'Saved & Applications' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                  {tab.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded bg-black/25 text-[11px] font-bold">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {activeTab === 'heatmap' && (
          <ResumeHeatmap
            heatmap={heatmapData}
            loading={loadingHeatmap}
            onRefresh={() => loadHeatmap(rawData)}
            onOpenRoadmap={() => setActiveTab('roadmap')}
          />
        )}

        {activeTab === 'roadmap' && <CareerRoadmap analysisData={rawData} />}

        {activeTab === 'tracker' && (
          <ApplicationTracker
            resumeId={resumeId}
            onOptimizeJob={(job) =>
              navigate('/optimize', {
                state: {
                  targetJob: {
                    title: job.title,
                    company: job.company,
                    location: job.location,
                    description: job.description || `Position: ${job.title} at ${job.company}`,
                  },
                },
              })
            }
          />
        )}

        {activeTab === 'overview' && (
          <>
            {/* Quick Intelligence Cards: Resume Heatmap & Career Roadmap */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 animate-fade-in-up">
              <div className="glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-primary-500/30 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-500/15 border border-primary-500/25 text-primary-300">
                      Section-Wise Diagnostic
                    </span>
                    {heatmapData && (
                      <span className="text-sm font-bold text-white">
                        Quality: <span className="text-primary-300">{heatmapData.overallScore}/100</span>
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">AI Resume Heatmap</h3>
                  <p className="text-xs text-gray-400 leading-relaxed mb-4">
                    {heatmapData
                      ? `${heatmapData.presentCount} of ${heatmapData.sectionCount} sections detected (${heatmapData.missingCount} missing). Click to inspect section scores and AI rewrite suggestions.`
                      : 'Inspect color-coded quality scores across 11 resume sections with detailed feedback and rewrites.'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveTab('heatmap')}
                    className="btn-primary py-2.5 px-4 text-xs font-semibold"
                  >
                    Open Resume Heatmap
                  </button>
                  <Link
                    to="/heatmap"
                    state={{ analysisData: rawData }}
                    className="text-xs text-gray-400 hover:text-white transition-colors"
                  >
                    Full Page →
                  </Link>
                </div>
              </div>

              <div className="glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-blue-500/30 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-500/25 text-blue-300">
                      Personalized Skill Path
                    </span>
                    <span className="text-xs text-gray-400">
                      {displaySkills.length} skills extracted
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">AI Career Roadmap Generator</h3>
                  <p className="text-xs text-gray-400 leading-relaxed mb-4">
                    Compare your extracted skills against your target job role, uncover skill gaps, and follow a 5-phase interactive learning timeline.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveTab('roadmap')}
                    className="btn-primary py-2.5 px-4 text-xs font-semibold"
                  >
                    Build Career Roadmap
                  </button>
                  <Link
                    to="/roadmap"
                    state={{ analysisData: rawData }}
                    className="text-xs text-gray-400 hover:text-white transition-colors"
                  >
                    Full Page →
                  </Link>
                </div>
              </div>
            </div>

            {/* ATS Score Card */}
            <div className="max-w-md mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              <ATSCard score={displayScore} />
            </div>

            {/* NLP Classification */}
            {classification && (
              <div className="max-w-2xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                <ClassificationCard classification={classification} />
              </div>
            )}

            {/* Module 7: Career Market Intelligence Strip */}
            {(marketTrends || skillsNext.length > 0 || bestMatchesTop5.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 animate-fade-in-up">
                {/* A. Trending Skills This Month */}
                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2">Trending Skills This Month</h3>
                  <p className="text-[11px] text-gray-400 mb-3">Most frequent skills in recent live postings</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(marketTrends?.trendingSkills || []).slice(0, 8).map((t) => (
                      <span key={t.skill} className="px-2.5 py-1 rounded-md bg-cyan-500/15 border border-cyan-500/25 text-cyan-300 text-xs">
                        {t.skill} ({t.count})
                      </span>
                    ))}
                    {(!marketTrends?.trendingSkills || marketTrends.trendingSkills.length === 0) && (
                      <span className="text-xs text-gray-500">Refresh Job Portal to populate live trends.</span>
                    )}
                  </div>
                </div>

                {/* B. Most In-Demand Job Roles */}
                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2">Most In-Demand Job Roles</h3>
                  <p className="text-[11px] text-gray-400 mb-3">Active hiring roles observed in job feeds</p>
                  <div className="space-y-1.5">
                    {(marketTrends?.inDemandRoles || []).slice(0, 4).map((r) => (
                      <div key={r.role} className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/[0.03]">
                        <span className="text-gray-200 truncate pr-2">{r.role}</span>
                        <span className="text-primary-300 font-semibold">{r.count}</span>
                      </div>
                    ))}
                    {(!marketTrends?.inDemandRoles || marketTrends.inDemandRoles.length === 0) && (
                      <span className="text-xs text-gray-500">Live job role counts load with job feeds.</span>
                    )}
                  </div>
                </div>

                {/* D. Skills You Need to Learn Next */}
                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2">Skills You Need to Learn Next</h3>
                  <p className="text-[11px] text-gray-400 mb-3">Highest-impact missing skills for your target path</p>
                  <div className="space-y-1.5">
                    {skillsNext.slice(0, 4).map((s) => (
                      <div key={s.name} className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/[0.03]">
                        <span className="text-gray-200 font-medium">{s.name}</span>
                        <span className="text-amber-300 font-semibold">{s.relevanceScore}% fit</span>
                      </div>
                    ))}
                    {skillsNext.length === 0 && (
                      <span className="text-xs text-gray-500">Personalized missing skills appear below.</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Job-Specific Resume Optimization Promotion */}
            <div className="max-w-7xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.18s' }}>
              <OptimizeCard analysisData={rawData} />
            </div>

            {/* Two-column grid: Upgraded Skills + Suggestions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
              <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <SkillsCard
                  skills={displaySkills}
                  missingSkills={displayMissing}
                  resumeId={resumeId}
                  analysis={data}
                  initialRecommendations={skillRecommendations}
                />
              </div>
              <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                <SuggestionsCard
                  suggestions={displaySuggestions}
                  recommendedRoles={displayRoles}
                  resumeSummary={displaySummary}
                />
              </div>
            </div>

            {/* Module 2: Dynamic Future & Emerging Roles */}
            {futureJobs.length > 0 && (
              <div className="mb-10 animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
                <FutureJobsCard
                  futureJobs={futureJobs}
                  emergingCareerIntel={emergingCareerIntel}
                  resumeId={resumeId}
                  analysis={data}
                />
              </div>
            )}

            {/* Module 3 & 7C: Best Career Matches & Live Job Recommendations */}
            <div className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/20 to-blue-500/20 flex items-center justify-center">
                      <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
                      </svg>
                    </div>
                    Best Career Matches &amp; Live Jobs
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    Ranked by Resume Compatibility (Skills 35%, Experience 20%, Projects 15%, Education 10%, Keywords 10%, Location 10%)
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {loadingJobs && <span className="text-xs text-gray-400">Loading live jobs...</span>}
                  <Link
                    to="/admin"
                    className="px-4 py-2 rounded-xl bg-primary-500/20 hover:bg-primary-500/30 border border-primary-500/35 text-primary-200 text-xs font-semibold"
                  >
                    Open Full Job Discovery Portal →
                  </Link>
                </div>
              </div>

              {displayJobs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
                  {displayJobs.map((job, index) => (
                    <JobCard key={job.id || index} job={job} resumeId={resumeId} />
                  ))}
                </div>
              ) : !loadingJobs ? (
                <div className="glass rounded-2xl p-10 text-center">
                  <p className="text-gray-400 text-sm mb-3">
                    No live job recommendations loaded yet. Open the Live Job Discovery Portal to search across active providers.
                  </p>
                  <Link to="/admin" className="btn-primary text-xs inline-block">
                    Explore Live Job Portal
                  </Link>
                </div>
              ) : null}
            </div>

            <div className="text-center mt-12 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
              <button
                onClick={() => navigate('/')}
                className="btn-primary inline-flex items-center gap-2"
              >
                Analyze Another Resume
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Dashboard
