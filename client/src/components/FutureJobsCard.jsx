import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { analyzeEmergingRolesApi } from '../services/api'

const TREND_COLORS = {
  Explosive: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', icon: '🔥' },
  'Very High': { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30', icon: '📈' },
  High: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', icon: '↗️' },
  Moderate: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30', icon: '🌱' },
}

function FutureJobsCard({
  futureJobs = [],
  emergingCareerIntel = null,
  resumeId = null,
  analysis = null,
}) {
  const navigate = useNavigate()
  const [intel, setIntel] = useState(emergingCareerIntel)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedRole, setSelectedRole] = useState(null)

  useEffect(() => {
    setIntel(emergingCareerIntel)
  }, [emergingCareerIntel])

  const rolesList = intel?.emergingRoles?.length > 0 ? intel.emergingRoles : futureJobs
  const transitionRoles = intel?.transitionRoles || []

  if (!rolesList || rolesList.length === 0) return null

  const handleRefreshTrends = async () => {
    setRefreshing(true)
    try {
      const res = await analyzeEmergingRolesApi({
        resumeId,
        analysis: analysis || {},
        targetRole: analysis?.recommendedRoles?.[0] || '',
        forceRefresh: true,
      })
      if (res?.success) {
        setIntel(res)
      }
    } catch (err) {
      console.error('Failed to refresh emerging career trends:', err)
    } finally {
      setRefreshing(false)
    }
  }

  const handleFindJobs = (roleTitle) => {
    navigate('/admin', {
      state: {
        presetQuery: roleTitle,
      },
    })
  }

  return (
    <div className="animate-fade-in-up space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
              <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.841m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
              </svg>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Future &amp; Emerging Roles</h2>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            {intel?.scoreMethodologyNote ||
              'Emerging Career Score (0–100) is an internal estimated metric based on live postings, workforce reports, and resume compatibility — not an official ranking.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefreshTrends}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 flex items-center gap-2 self-start sm:self-auto"
        >
          {refreshing ? 'Refreshing Trends...' : '↻ Refresh Market Trends'}
        </button>
      </div>

      {/* Dynamic Emerging Role Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
        {rolesList.map((job, index) => {
          const demand = job.demandLevel || job.growthTrend || 'High'
          const trend = TREND_COLORS[demand] || TREND_COLORS.High
          const careerScore = job.emergingCareerScore ?? null
          const compatScore = job.compatibilityScore ?? null
          const reqSkills = job.requiredSkills || job.skillGap || []

          return (
            <div
              key={`${job.title}-${index}`}
              className="glass rounded-2xl p-5 group hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-500/5 transition-all duration-500 relative overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" />

              <div className="relative space-y-3">
                {/* Demand + Emerging Score Badges */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${trend.bg} ${trend.text} ${trend.border} border text-xs font-medium`}>
                    <span>{trend.icon}</span>
                    <span>{demand} Demand</span>
                  </div>
                  {careerScore !== null && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary-500/15 text-primary-300 border border-primary-500/30">
                      Career Score: {careerScore}/100
                    </span>
                  )}
                </div>

                {/* Title & Domain */}
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-cyan-100 transition-colors">
                    {job.title}
                  </h3>
                  {job.domain && (
                    <p className="text-[11px] text-cyan-300/80 font-medium">{job.domain}</p>
                  )}
                </div>

                {/* Short description & Why growing */}
                {job.shortDescription && (
                  <p className="text-gray-300 text-xs leading-relaxed">{job.shortDescription}</p>
                )}
                <p className="text-gray-400 text-xs leading-relaxed">
                  <span className="text-gray-300 font-semibold">Why growing:</span> {job.whyEmerging || job.reason}
                </p>

                {/* Compatibility & Prep Time */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {compatScore !== null && (
                    <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                      <span className="text-gray-500 block">Compatibility</span>
                      <span className="font-bold text-emerald-400">{compatScore}% match</span>
                    </div>
                  )}
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <span className="text-gray-500 block">Est. Prep Time</span>
                    <span className="font-bold text-gray-200">{job.estimatedPrepTime || job.timeframe || '1–2 months'}</span>
                  </div>
                </div>

                {/* Required Skills */}
                {reqSkills.length > 0 && (
                  <div>
                    <p className="text-[11px] text-gray-500 mb-1.5">Required skills:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {reqSkills.slice(0, 6).map((skill, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Freshness / Evidence tag */}
                {job.evidence && (
                  <p className="text-[10px] text-gray-500 pt-1">
                    Evidence: {job.evidence.sourceName} ({job.evidence.publicationDate})
                    {job.evidence.observedPostingsCount > 0 && ` • ${job.evidence.observedPostingsCount} live posting(s)`}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="relative mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRole(job)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 transition-all"
                >
                  Explore Career
                </button>
                <button
                  type="button"
                  onClick={() => handleFindJobs(job.title)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-primary-500/20 hover:bg-primary-500/30 border border-primary-500/35 text-primary-200 transition-all"
                >
                  Find Jobs →
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Emerging Roles You Can Transition Into */}
      {transitionRoles.length > 0 && (
        <div className="glass rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white">Emerging Roles You Can Transition Into</h3>
            <p className="text-xs text-gray-400">
              High-growth paths aligned with your resume, showing the exact bridge skills to learn next.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transitionRoles.map((tr, i) => (
              <div key={i} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white">{tr.title}</h4>
                  <span className="text-xs font-semibold text-emerald-400">
                    {tr.compatibilityScore}% fit • {tr.estimatedPrepTime}
                  </span>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">{tr.transitionGuidance}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(tr.skillsNeededToTransition || []).map((sk, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[11px]">
                      + {sk}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Explore Career Modal */}
      {selectedRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-strong rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 border border-white/15 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 font-semibold">
                  {selectedRole.domain || 'Emerging Career'}
                </span>
                <h3 className="text-2xl font-bold text-white mt-2">{selectedRole.title}</h3>
                <p className="text-xs text-gray-400 mt-1">
                  Experience Requirement: {selectedRole.experienceRequirement || 'Varies by employer'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="font-bold text-white mb-1">Role Overview &amp; Market Growth</p>
                <p className="text-gray-300 leading-relaxed">{selectedRole.shortDescription}</p>
                <p className="text-gray-400 leading-relaxed mt-2">{selectedRole.whyEmerging || selectedRole.reason}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <p className="font-bold text-emerald-300 mb-1.5">Your Matching Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedRole.matchedSkills || []).map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{s}</span>
                    ))}
                    {(!selectedRole.matchedSkills || selectedRole.matchedSkills.length === 0) && (
                      <span className="text-gray-500">None detected yet</span>
                    )}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <p className="font-bold text-amber-300 mb-1.5">Skills to Bridge</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedRole.skillGap || []).map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">{s}</span>
                    ))}
                  </div>
                </div>
              </div>

              {selectedRole.hiringSectors?.length > 0 && (
                <div>
                  <p className="font-bold text-gray-300 mb-1.5">Industry Sectors Hiring</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRole.hiringSectors.map((sec, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-200">{sec}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="font-bold text-gray-300 mb-1">Salary Information</p>
                <p className="text-gray-400">{selectedRole.salaryInfo}</p>
              </div>

              {selectedRole.evidence && (
                <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-1">
                  <p className="font-bold text-primary-300">Trend Evidence &amp; Freshness</p>
                  <p className="text-gray-300">Source: {selectedRole.evidence.sourceName}</p>
                  <p className="text-gray-400">
                    Type: {selectedRole.evidence.evidenceType} • Published: {selectedRole.evidence.publicationDate} • Retrieved: {new Date(selectedRole.evidence.retrievalDate).toLocaleDateString()}
                  </p>
                  <a
                    href={selectedRole.evidence.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-blue-300 hover:text-blue-200 underline pt-1"
                  >
                    View Report Source ↗
                  </a>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleFindJobs(selectedRole.title)}
                className="btn-primary py-2 px-4 text-xs"
              >
                Find Live Jobs for {selectedRole.title} →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FutureJobsCard
