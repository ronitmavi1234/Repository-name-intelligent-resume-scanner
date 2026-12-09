import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import JobCard from '../components/JobCard'
import ApplicationTracker from '../components/ApplicationTracker'
import { searchJobsPortalApi, fetchProviderStatusApi } from '../services/api'

const INDIA_LOCATION_PRESETS = [
  'India',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Mumbai',
  'Delhi NCR',
  'Remote',
  'International',
]

function AdminDashboard() {
  const location = useLocation()
  const navigate = useNavigate()

  // Load resume context if available
  let storedData = null
  try {
    const raw = localStorage.getItem('resume_analysis_data')
    if (raw) storedData = JSON.parse(raw)
  } catch {
    storedData = null
  }
  const resumeId = storedData?.resumeId || null

  const [portalTab, setPortalTab] = useState('discover')
  const [query, setQuery] = useState(location.state?.presetQuery || '')
  const [locFilter, setLocFilter] = useState('India')
  const [workMode, setWorkMode] = useState('All')
  const [experienceLevel, setExperienceLevel] = useState('All')
  const [employmentType, setEmploymentType] = useState('All')
  const [salaryMin, setSalaryMin] = useState('')
  const [skillsInput, setSkillsInput] = useState('')
  const [companyFilter, setCompanyFilter] = useState('')
  const [datePosted, setDatePosted] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('All')
  const [sortBy, setSortBy] = useState('relevance')
  const [matchToResume, setMatchToResume] = useState(Boolean(resumeId))

  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [jobs, setJobs] = useState([])
  const [marketTrends, setMarketTrends] = useState(null)
  const [providerReports, setProviderReports] = useState([])
  const [providerConfig, setProviderConfig] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadProviderStatus()
    runSearch(1)
  }, [])

  useEffect(() => {
    if (location.state?.presetQuery) {
      setQuery(location.state.presetQuery)
      runSearch(1, { q: location.state.presetQuery })
    }
  }, [location.state?.presetQuery])

  const loadProviderStatus = async () => {
    try {
      const res = await fetchProviderStatusApi()
      if (res?.success) setProviderConfig(res.providers)
    } catch {
      // ignore
    }
  }

  const runSearch = async (targetPage = 1, overrides = {}) => {
    setLoading(true)
    setError('')
    try {
      const res = await searchJobsPortalApi({
        q: overrides.q !== undefined ? overrides.q : query,
        location: overrides.location !== undefined ? overrides.location : locFilter,
        workMode,
        experienceLevel,
        employmentType,
        salaryMin: Number(salaryMin) || 0,
        skills: skillsInput,
        company: companyFilter,
        datePosted,
        source: sourceFilter,
        sortBy,
        page: targetPage,
        limit: 9,
        resumeId: resumeId || '',
        matchToResume: matchToResume ? 'true' : 'false',
      })

      if (res?.success) {
        setJobs(res.jobs || [])
        setPagination(res.pagination || { page: targetPage, total: 0, totalPages: 1 })
        setMarketTrends(res.marketTrends || null)
        setProviderReports(res.providerReports || [])
        if (res.providerConfig) setProviderConfig(res.providerConfig)
        setPage(targetPage)
      }
    } catch (err) {
      console.error('Job portal search failed:', err)
      setError(err.response?.data?.error || err.message || 'Failed to fetch live job listings.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    runSearch(1)
  }

  const handleOptimizeFromSaved = (job) => {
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

  const pendingProviders = providerConfig
    ? Object.entries(providerConfig).filter(([, v]) => v.status === 'pending_configuration')
    : []

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
            <Link to="/" className="hover:text-gray-300 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/dashboard" className="hover:text-gray-300 transition-colors">Dashboard</Link>
            <span>/</span>
            <span className="text-gray-300">Live Job Portal</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-semibold mb-3">
                Multi-Provider Live Job Discovery &amp; Compatibility Matching
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold text-white">
                AI <span className="gradient-text">Job Discovery Portal</span>
              </h1>
              <p className="text-gray-400 text-sm mt-1 max-w-2xl">
                Search live tech &amp; remote roles, score compatibility against your uploaded resume, save listings, and track applications.
              </p>
            </div>

            {/* Portal Sub-tabs */}
            <div className="flex gap-1.5 p-1.5 rounded-xl bg-white/[0.04] border border-white/10 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setPortalTab('discover')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  portalTab === 'discover' ? 'bg-primary-500 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Discover Jobs
              </button>
              <button
                type="button"
                onClick={() => setPortalTab('tracker')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  portalTab === 'tracker' ? 'bg-primary-500 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Saved &amp; Application Tracker
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {portalTab === 'tracker' ? (
          <ApplicationTracker resumeId={resumeId} onOptimizeJob={handleOptimizeFromSaved} />
        ) : (
          <>
            {/* Provider Configuration Status Banner */}
            {pendingProviders.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold">Live Public Providers Active (Remotive, Arbeitnow).</span>{' '}
                  Optional India/International aggregators pending API key configuration:{' '}
                  {pendingProviders.map(([name, info]) => `${name.toUpperCase()} (${info.requiredEnvVars.join(', ')})`).join(' • ')}
                </div>
                <span className="text-[11px] text-amber-300/80 whitespace-nowrap">Configure in server/.env</span>
              </div>
            )}

            {/* Search & Advanced Filters Form */}
            <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 space-y-5">
              {/* Top Search Row */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Job role, title, or keywords (e.g., AI Engineer, React, Backend)..."
                  className="md:col-span-5 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white outline-none focus:border-primary-500/50"
                />
                <input
                  type="text"
                  value={locFilter}
                  onChange={(e) => setLocFilter(e.target.value)}
                  placeholder="Location (Bengaluru, India, Remote, International)..."
                  className="md:col-span-3 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white outline-none focus:border-primary-500/50"
                />
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Skills (comma-separated: Python, React)"
                  className="md:col-span-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white outline-none focus:border-primary-500/50"
                />
                <button type="submit" disabled={loading} className="md:col-span-2 btn-primary py-2.5 text-sm font-semibold">
                  {loading ? 'Searching...' : 'Search Jobs'}
                </button>
              </div>

              {/* Location Quick Chips (India Hubs + Remote + International) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-gray-500 uppercase tracking-wider mr-1">Locations:</span>
                {INDIA_LOCATION_PRESETS.map((loc) => (
                  <button
                    type="button"
                    key={loc}
                    onClick={() => {
                      setLocFilter(loc)
                      runSearch(1, { location: loc })
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      locFilter.toLowerCase() === loc.toLowerCase()
                        ? 'bg-primary-500 text-white'
                        : 'bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              {/* Secondary Filters Row */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 pt-2 border-t border-white/10">
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surface-200 border border-white/10 text-xs text-white outline-none"
                >
                  <option value="All">Work Mode: All</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>

                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surface-200 border border-white/10 text-xs text-white outline-none"
                >
                  <option value="All">Experience: All</option>
                  <option value="Fresher / Entry">Fresher / Entry</option>
                  <option value="Mid-Level">Mid-Level</option>
                  <option value="Senior">Senior</option>
                </select>

                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surface-200 border border-white/10 text-xs text-white outline-none"
                >
                  <option value="All">Type: All</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                </select>

                <input
                  type="number"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="Min Salary"
                  className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white outline-none"
                />

                <input
                  type="text"
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  placeholder="Company..."
                  className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white outline-none"
                />

                <select
                  value={datePosted}
                  onChange={(e) => setDatePosted(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surface-200 border border-white/10 text-xs text-white outline-none"
                >
                  <option value="all">Date: Any Time</option>
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                  <option value="14d">Last 14 days</option>
                  <option value="30d">Last 30 days</option>
                </select>

                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surface-200 border border-white/10 text-xs text-white outline-none"
                >
                  <option value="All">Source: All</option>
                  <option value="Remotive">Remotive</option>
                  <option value="Arbeitnow">Arbeitnow</option>
                  <option value="Adzuna">Adzuna</option>
                  <option value="Jooble">Jooble</option>
                  <option value="JSearch">JSearch</option>
                </select>
              </div>

              {/* Sort & Resume Match Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/10">
                <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs text-gray-200 font-medium">
                  <input
                    type="checkbox"
                    checked={matchToResume}
                    disabled={!resumeId}
                    onChange={(e) => setMatchToResume(e.target.checked)}
                    className="h-4 w-4 rounded border-white/30 bg-surface-300 text-primary-500"
                  />
                  <span>
                    Show jobs matching my resume
                    {!resumeId && <span className="text-gray-500 ml-1">(upload a resume first)</span>}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-surface-200 border border-white/10 text-xs text-white outline-none"
                  >
                    <option value="relevance">Relevance</option>
                    {resumeId && <option value="compatibility">Highest Resume Match</option>}
                    <option value="newest">Newest</option>
                    <option value="salary">Salary (Disclosed)</option>
                  </select>
                </div>
              </div>
            </form>

            {/* Market Snapshot Strip */}
            {marketTrends && (marketTrends.trendingSkills?.length > 0 || marketTrends.inDemandRoles?.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2">Trending Skills in Retrieved Listings</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(marketTrends.trendingSkills || []).slice(0, 10).map((t) => (
                      <button
                        type="button"
                        key={t.skill}
                        onClick={() => {
                          setSkillsInput(t.skill)
                          runSearch(1)
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/25 text-cyan-300 text-xs hover:bg-cyan-500/25"
                      >
                        {t.skill} ({t.count})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2">Active Feed Summary</h3>
                  <div className="flex flex-wrap gap-2">
                    {providerReports.map((pr) => (
                      <span
                        key={pr.provider}
                        className={`px-2.5 py-1 rounded-lg text-xs border ${
                          pr.status === 'active'
                            ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-300'
                            : 'bg-white/5 border-white/10 text-gray-400'
                        }`}
                      >
                        {pr.provider}: {pr.status === 'active' ? `${pr.count} jobs` : pr.status.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Results Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white">
                  Live Job Results ({pagination.total})
                </h2>
                <span className="text-xs text-gray-400">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
              </div>

              {loading ? (
                <div className="glass rounded-2xl p-12 text-center text-sm text-gray-300">
                  Fetching live job listings &amp; computing compatibility scores...
                </div>
              ) : jobs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {jobs.map((job) => (
                    <JobCard key={job.id} job={job} resumeId={resumeId} />
                  ))}
                </div>
              ) : (
                <div className="glass rounded-2xl p-10 text-center text-sm text-gray-400">
                  No jobs matched your exact filter combination. Try broadening location or clearing salary/company filters.
                </div>
              )}

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => runSearch(page - 1)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    ← Previous
                  </button>
                  <span className="text-xs text-gray-400">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages || loading}
                    onClick={() => runSearch(page + 1)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
