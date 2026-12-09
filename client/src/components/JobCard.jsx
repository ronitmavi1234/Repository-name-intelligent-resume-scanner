import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveJobApi, upsertApplicationApi } from '../services/api'

function getCompatibilityStyle(score) {
  if (score >= 90) return { badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35', label: 'Excellent Match' }
  if (score >= 75) return { badge: 'bg-green-500/15 text-green-300 border-green-500/30', label: 'Strong Match' }
  if (score >= 60) return { badge: 'bg-amber-500/20 text-amber-300 border-amber-500/35', label: 'Moderate Match' }
  return { badge: 'bg-red-500/15 text-red-300 border-red-500/30', label: 'Low Match' }
}

function formatDateLabel(iso) {
  if (!iso) return 'Recent'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Recent'
  const days = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))
  if (days <= 0) return 'Today'
  if (days === 1) return '1d ago'
  if (days < 30) return `${days}d ago`
  return date.toLocaleDateString()
}

function JobCard({ job, resumeId = null, isInitiallySaved = false, onSavedChange }) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(isInitiallySaved)
  const [saving, setSaving] = useState(false)
  const [tracked, setTracked] = useState(false)
  const [showDetails, setShowDetails] = useState(false)

  const {
    title,
    company,
    companyLogo,
    salary,
    salaryDisclosed,
    location,
    workMode,
    employmentType,
    experienceLevel,
    datePosted,
    source,
    applyUrl,
    url,
    description,
    requiredSkills = [],
    portalSearchLinks,
    applyLinks,
    match,
  } = job || {}

  const linksList = portalSearchLinks || applyLinks || []
  const finalApplyUrl = applyUrl || url || ''

  const handleOptimizeClick = () => {
    navigate('/optimize', {
      state: {
        targetJob: {
          title,
          company,
          location,
          skills: requiredSkills,
          description:
            description ||
            `Position: ${title}\nCompany: ${company || ''}\nLocation: ${location || ''}\nRequired Skills: ${requiredSkills.join(', ')}`,
        },
      },
    })
  }

  const handleSaveJob = async () => {
    setSaving(true)
    try {
      const res = await saveJobApi(job, resumeId)
      if (res?.success) {
        setSaved(true)
        if (onSavedChange) onSavedChange(res.savedJobs)
      }
    } catch (err) {
      console.error('Failed to save job:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleTrackApplied = async () => {
    try {
      await upsertApplicationApi({
        resumeId,
        jobId: job.id,
        role: title,
        company,
        location,
        salary,
        source,
        applyUrl: finalApplyUrl,
        status: 'Applied',
      })
      setTracked(true)
    } catch (err) {
      console.error('Failed to track application:', err)
    }
  }

  const PlatformIcon = ({ icon }) => {
    if (icon === 'linkedin') {
      return (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      )
    }
    if (icon === 'indeed') {
      return (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.566 21.552v-8.088c0-.263.01-.536.042-.798.094-.828.48-1.497 1.202-1.878.378-.2.787-.294 1.214-.294.798 0 1.37.378 1.714.935.2.326.294.693.294 1.08v9.043h3.27v-9.454c0-.756-.116-1.476-.41-2.148-.577-1.318-1.623-2.053-3.018-2.274-.462-.074-.93-.063-1.392.02-.977.178-1.75.72-2.38 1.465-.042.052-.084.094-.147.168V8.45H8.685v13.102h2.88zM6.85 4.893c0 1.06-.862 1.922-1.923 1.922S3.005 5.953 3.005 4.893s.862-1.923 1.922-1.923 1.923.862 1.923 1.923z" />
        </svg>
      )
    }
    if (icon === 'google') {
      return (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
      )
    }
    return null
  }

  const compatStyle = match ? getCompatibilityStyle(match.compatibilityScore) : null
  const topMatching = match?.topMatchingSkills || requiredSkills.slice(0, 3)
  const missingSkills = match?.missingRequiredSkills || []

  return (
    <>
      <div className="glass rounded-2xl p-5 sm:p-6 group hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-500/10 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
        <div className="space-y-3">
          {/* Top Badges: Source, Date, Compatibility */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {source && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary-500/15 text-primary-300 border border-primary-500/25">
                  {source}
                </span>
              )}
              <span className="text-[11px] text-gray-400">{formatDateLabel(datePosted)}</span>
            </div>

            {match && compatStyle && (
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${compatStyle.badge}`}>
                {match.compatibilityScore}% • {compatStyle.label}
              </span>
            )}
          </div>

          {/* Title + Company + Logo */}
          <div className="flex items-start gap-3">
            {companyLogo ? (
              <img
                src={companyLogo}
                alt={company}
                className="w-10 h-10 rounded-xl object-contain bg-white/90 p-1 flex-shrink-0"
                onError={(e) => { e.currentTarget.style.display = 'none' }}
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-sm font-bold text-primary-300 flex-shrink-0">
                {(company || 'J').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h4 className="text-base font-bold text-white line-clamp-2 group-hover:text-primary-200 transition-colors">
                {title || 'Untitled Position'}
              </h4>
              <p className="text-xs text-gray-300 truncate">{company || 'Company not disclosed'}</p>
            </div>
          </div>

          {/* Location, Work Mode, Type, Experience */}
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="px-2 py-0.5 rounded-md bg-white/5 text-gray-300 border border-white/10 truncate max-w-[180px]">
              📍 {location || 'Location not specified'}
            </span>
            {workMode && (
              <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/20">
                {workMode}
              </span>
            )}
            {employmentType && (
              <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/20">
                {employmentType}
              </span>
            )}
            {experienceLevel && (
              <span className="px-2 py-0.5 rounded-md bg-white/5 text-gray-400 border border-white/10">
                {experienceLevel}
              </span>
            )}
          </div>

          {/* Salary (explicitly indicate when not disclosed) */}
          <div className={`text-xs font-medium ${salaryDisclosed ? 'text-emerald-400' : 'text-gray-500'}`}>
            💰 {salary || 'Salary not disclosed'}
          </div>

          {/* Matching & Missing Skills */}
          {topMatching.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-1">
                {match ? 'Matching Resume Skills' : 'Key Required Skills'}
              </p>
              <div className="flex flex-wrap gap-1">
                {topMatching.slice(0, 3).map((sk, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[11px]">
                    ✓ {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {missingSkills.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-1">Missing Required Skills</p>
              <div className="flex flex-wrap gap-1">
                {missingSkills.slice(0, 3).map((sk, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-red-500/10 border border-red-500/25 text-red-300 text-[11px]">
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {finalApplyUrl ? (
              <a
                href={finalApplyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-primary-500 to-blue-600 hover:from-primary-400 hover:to-blue-500 transition-all"
              >
                Apply Now ↗
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-gray-300 bg-white/5 border border-white/10"
              >
                View Details
              </button>
            )}

            <button
              type="button"
              onClick={handleOptimizeClick}
              className="px-3 py-2 rounded-xl text-xs font-bold text-primary-300 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/30 transition-all"
            >
              Optimize Resume
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSaveJob}
              disabled={saving || saved}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                saved
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-300'
              }`}
            >
              {saved ? '✓ Saved' : saving ? 'Saving...' : 'Save Job'}
            </button>

            <button
              type="button"
              onClick={() => setShowDetails(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-all"
            >
              View Details
            </button>
          </div>

          {/* Functional Portal Search Links (LinkedIn, Indeed, Google Jobs) */}
          {linksList.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {linksList.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Search ${title} on ${link.platform}`}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[10px] font-medium text-gray-300 hover:text-white transition-all"
                >
                  <PlatformIcon icon={link.icon} />
                  <span className="truncate">{link.platform}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full Job Details & Compatibility Modal */}
      {showDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-strong rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 border border-white/15 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs px-2 py-0.5 rounded bg-primary-500/20 text-primary-300 font-semibold">
                    {source || 'Job Listing'}
                  </span>
                  {match && compatStyle && (
                    <span className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${compatStyle.badge}`}>
                      {match.compatibilityScore}% • {compatStyle.label}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-bold text-white">{title}</h3>
                <p className="text-sm text-gray-300 mt-0.5">
                  {company} • {location} • {salary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Compatibility Breakdown */}
            {match && (
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3 text-xs">
                <p className="font-bold text-white">Resume Compatibility Explanation</p>
                <p className="text-gray-300">{match.matchExplanation}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <p className="font-semibold text-emerald-300 mb-1">Found in Resume</p>
                    <p className="text-gray-300">{match.resumeMatchedSkills?.join(', ') || 'None'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-cyan-300 mb-1">AI-Inferred Alignment</p>
                    <p className="text-gray-300">
                      {match.aiInferredSkills?.map((a) => `${a.skill} (from ${a.inferredFrom})`).join(', ') || 'None'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-red-300 mb-1">Missing Skills</p>
                    <p className="text-gray-300">{match.missingRequiredSkills?.join(', ') || 'None'}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Full Job Description */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Full Job Description
              </h4>
              <div className="p-4 rounded-xl bg-black/30 border border-white/10 text-xs text-gray-300 whitespace-pre-line leading-relaxed max-h-72 overflow-y-auto">
                {description || 'No detailed description provided by the source feed.'}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="flex flex-wrap gap-2">
                {finalApplyUrl && (
                  <a
                    href={finalApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary py-2 px-4 text-xs"
                  >
                    Apply Now ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleTrackApplied}
                  disabled={tracked}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-200 text-xs font-semibold"
                >
                  {tracked ? '✓ Added to Tracker' : '+ Track as Applied'}
                </button>
                <button
                  type="button"
                  onClick={handleOptimizeClick}
                  className="px-3.5 py-2 rounded-xl bg-primary-500/20 hover:bg-primary-500/30 border border-primary-500/30 text-primary-200 text-xs font-semibold"
                >
                  Optimize Resume for Job
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="px-3 py-2 rounded-xl bg-white/5 text-gray-300 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default JobCard
