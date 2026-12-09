import { useState, useEffect } from 'react'
import {
  recommendSkillsApi,
  fetchYoutubeTutorialsApi,
  fetchSkillLearningProgressApi,
  updateSkillLearningProgressApi,
} from '../services/api'

const CATEGORY_CONFIG = [
  { key: 'essentialSkills', label: 'Essential Skills', badge: 'bg-red-500/15 text-red-300 border-red-500/30', dot: 'bg-red-400' },
  { key: 'highDemandSkills', label: 'High-Demand Skills', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400' },
  { key: 'emergingSkills', label: 'Emerging Skills', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30', dot: 'bg-purple-400' },
  { key: 'optionalSkills', label: 'Optional Skills', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30', dot: 'bg-cyan-400' },
]

const LEARNING_STATUSES = ['Not Started', 'In Progress', 'Completed']

const TARGET_ROLE_OPTIONS = [
  'AI Engineer',
  'Data Scientist',
  'Full Stack Developer',
  'Software Engineer',
  'Frontend Developer',
  'Backend Engineer',
  'DevOps Engineer',
  'Cybersecurity Engineer',
]

function SkillsCard({
  skills,
  missingSkills,
  resumeId = null,
  analysis = null,
  initialRecommendations = null,
}) {
  const skillsList = Array.isArray(skills) ? skills : []
  const [skillIntel, setSkillIntel] = useState(initialRecommendations)
  const [targetRole, setTargetRole] = useState(
    initialRecommendations?.targetRole || analysis?.recommendedRoles?.[0] || 'Software Engineer'
  )
  const [loadingRecs, setLoadingRecs] = useState(false)
  const [showAudit, setShowAudit] = useState(false)

  // Modal state for clicked skill + YouTube learning
  const [selectedSkill, setSelectedSkill] = useState(null)
  const [ytLevel, setYtLevel] = useState('beginner')
  const [ytResult, setYtResult] = useState(null)
  const [loadingYt, setLoadingYt] = useState(false)

  // Persistent Skill Learning Tracker
  const [tracker, setTracker] = useState({ items: [], summary: { total: 0, completed: 0, inProgress: 0, notStarted: 0, completionPercentage: 0 } })
  const [showCompletedOnly, setShowCompletedOnly] = useState(false)

  const trackerKey = resumeId || 'default'

  useEffect(() => {
    if (initialRecommendations) {
      setSkillIntel(initialRecommendations)
      if (initialRecommendations.targetRole) {
        setTargetRole(initialRecommendations.targetRole)
      }
    } else if (skillsList.length > 0 || resumeId) {
      refreshRecommendations(targetRole)
    }
  }, [resumeId])

  useEffect(() => {
    loadTracker()
  }, [trackerKey])

  const loadTracker = async () => {
    try {
      const res = await fetchSkillLearningProgressApi(trackerKey)
      if (res?.success && res.tracker) {
        setTracker(res.tracker)
      }
    } catch {
      // non-fatal
    }
  }

  const refreshRecommendations = async (roleToUse) => {
    setLoadingRecs(true)
    try {
      const res = await recommendSkillsApi({
        resumeId,
        analysis: analysis || { skills: skillsList },
        targetRole: roleToUse,
      })
      if (res?.success) {
        setSkillIntel(res)
      }
    } catch (err) {
      console.error('Failed to personalize skills:', err)
    } finally {
      setLoadingRecs(false)
    }
  }

  const handleRoleChange = (newRole) => {
    setTargetRole(newRole)
    refreshRecommendations(newRole)
  }

  const openSkillModal = async (skillObj) => {
    setSelectedSkill(skillObj)
    setYtLevel('beginner')
    await loadYoutubeTutorials(skillObj.name, 'beginner')
  }

  const loadYoutubeTutorials = async (skillName, level) => {
    setLoadingYt(true)
    try {
      const res = await fetchYoutubeTutorialsApi(skillName, level)
      setYtResult(res)
    } catch {
      setYtResult({
        configured: false,
        videos: [],
        fallbackSearchUrls: {
          beginner: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skillName} tutorial for beginners`)}`,
          intermediate: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skillName} intermediate project`)}`,
          advanced: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skillName} advanced tutorial`)}`,
        },
      })
    } finally {
      setLoadingYt(false)
    }
  }

  const handleTrackerAction = async ({ action = 'upsert', skillName, status = 'Not Started', category = '', estimatedDuration = '' }) => {
    try {
      const res = await updateSkillLearningProgressApi({
        resumeId: trackerKey,
        action,
        skillName,
        status,
        category,
        targetRole,
        estimatedDuration,
      })
      if (res?.success && res.tracker) {
        setTracker(res.tracker)
      }
    } catch (err) {
      console.error('Failed to update skill tracker:', err)
    }
  }

  const getTrackedItem = (skillName) =>
    (tracker.items || []).find((i) => i.skillName.toLowerCase() === String(skillName).toLowerCase())

  // Fallback chips if backend intelligence hasn't loaded yet
  const fallbackMissing = (Array.isArray(missingSkills) ? missingSkills : []).map((item) => {
    const name = typeof item === 'string' ? item : item.name
    return {
      name,
      category: 'Essential Skills',
      priority: 'High',
      relevanceScore: 78,
      reason: 'Recommended from initial ATS scan',
      whatItIs: `${name} is a key technical skill for your profile.`,
      whyRelevantToCandidate: `Adding ${name} strengthens your resume coverage.`,
      whyCompaniesRequireIt: `Frequently requested across engineering teams.`,
      estimatedLearningDuration: '1–2 weeks',
      prerequisites: ['Core programming fundamentals'],
      practicalProjectIdeas: [`Build a practical project applying ${name}.`],
      recommendedResources: [],
      youtubeSearchUrl: (typeof item === 'object' && item.youtubeUrl) || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} tutorial`)}`,
    }
  })

  const categories = skillIntel?.categories || {
    essentialSkills: fallbackMissing,
    highDemandSkills: [],
    emergingSkills: [],
    optionalSkills: [],
  }

  const audit = skillIntel?.resumeSkillAudit || null
  const trackedVisible = showCompletedOnly
    ? (tracker.items || []).filter((i) => i.status === 'Completed')
    : tracker.items || []

  return (
    <div className="glass rounded-2xl p-6 sm:p-8 animate-fade-in-up h-full flex flex-col justify-between">
      <div>
        {/* Header + Target Role Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
            Intelligent Skills Analysis
          </h3>

          <div className="flex items-center gap-2">
            <select
              value={targetRole}
              onChange={(e) => handleRoleChange(e.target.value)}
              aria-label="Target job role for skill recommendations"
              className="px-3 py-1.5 rounded-lg bg-surface-200 border border-white/10 text-xs text-gray-200 outline-none focus:border-primary-500/50"
            >
              {TARGET_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r} className="bg-surface-200 text-white">
                  Target: {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Your Skills + Evidence Audit Toggle */}
        <div className="mb-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400" />
              <h4 className="text-sm font-medium text-gray-300">Your Extracted Skills</h4>
              <span className="text-xs text-gray-500">({skillsList.length} found)</span>
            </div>
            {audit && (
              <button
                onClick={() => setShowAudit((v) => !v)}
                className="text-xs text-cyan-300 hover:text-cyan-200 font-medium"
              >
                {showAudit ? 'Hide Evidence Audit' : 'View Evidence Audit →'}
              </button>
            )}
          </div>

          {!showAudit ? (
            skillsList.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {skillsList.map((skill, index) => (
                  <span
                    key={index}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/25"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm italic">No skills detected</p>
            )
          ) : (
            <div className="space-y-3 p-3.5 rounded-xl bg-black/25 border border-white/10 text-xs">
              <div>
                <p className="font-semibold text-emerald-400 mb-1.5">
                  Strongly Demonstrated in Projects / Work ({audit.stronglyDemonstrated?.length || 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(audit.stronglyDemonstrated || []).map((s, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                      ✓ {s.name}
                    </span>
                  ))}
                  {(!audit.stronglyDemonstrated || audit.stronglyDemonstrated.length === 0) && (
                    <span className="text-gray-500">None clearly verified in work/project bullets yet.</span>
                  )}
                </div>
              </div>

              <div>
                <p className="font-semibold text-amber-300 mb-1.5">
                  Mentioned Only — Needs Project Evidence ({audit.mentionedNotDemonstrated?.length || 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(audit.mentionedNotDemonstrated || []).map((s, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                      ! {s.name}
                    </span>
                  ))}
                  {(!audit.mentionedNotDemonstrated || audit.mentionedNotDemonstrated.length === 0) && (
                    <span className="text-gray-500">All listed skills have supporting project/work context.</span>
                  )}
                </div>
              </div>

              {audit.outdatedOrLessRelevant?.length > 0 && (
                <div>
                  <p className="font-semibold text-gray-400 mb-1.5">
                    Outdated or Lower Relevance for {targetRole}
                  </p>
                  <div className="space-y-1">
                    {audit.outdatedOrLessRelevant.map((s, i) => (
                      <p key={i} className="text-gray-400">
                        • <span className="text-gray-200 font-medium">{s.name}:</span> {s.reason}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="h-px bg-white/10 my-5" />

        {/* 4 Personalized Recommendation Categories */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">
              Recommended Skills to Add ({targetRole})
            </h4>
            {loadingRecs && <span className="text-xs text-primary-300">Updating...</span>}
          </div>

          {CATEGORY_CONFIG.map((cat) => {
            const list = categories[cat.key] || []
            if (list.length === 0) return null

            return (
              <div key={cat.key} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${cat.dot}`} />
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
                    {cat.label}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {list.map((sk) => {
                    const tracked = getTrackedItem(sk.name)
                    return (
                      <div
                        key={sk.name}
                        className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-primary-500/35 transition-all flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openSkillModal(sk)}
                            className="text-left group flex-1 min-w-0"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-semibold text-white group-hover:text-primary-300 transition-colors">
                                {sk.name}
                              </span>
                              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${cat.badge}`}>
                                {sk.priority}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400 mt-1 line-clamp-2">{sk.reason}</p>
                          </button>

                          <span className="text-[11px] font-bold text-primary-300 bg-primary-500/15 px-2 py-0.5 rounded-md flex-shrink-0">
                            {sk.relevanceScore}%
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5">
                          <button
                            type="button"
                            onClick={() => openSkillModal(sk)}
                            className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 font-medium"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                            </svg>
                            Tutorials &amp; Details
                          </button>

                          {tracked ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                              {tracked.status}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleTrackerAction({
                                  skillName: sk.name,
                                  status: 'Not Started',
                                  category: sk.category,
                                  estimatedDuration: sk.estimatedLearningDuration,
                                })
                              }
                              className="text-[11px] text-primary-300 hover:text-white font-medium"
                            >
                              + Track Skill
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Persistent Skill Learning Tracker */}
      <div className="mt-6 pt-5 border-t border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h4 className="text-sm font-semibold text-white">Skill Learning Tracker</h4>
            <p className="text-[11px] text-gray-400">
              {tracker.summary.completed}/{tracker.summary.total} completed ({tracker.summary.completionPercentage}%)
            </p>
          </div>
          {tracker.items?.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCompletedOnly((v) => !v)}
              className="text-xs px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-white"
            >
              {showCompletedOnly ? 'Show All' : `Completed (${tracker.summary.completed})`}
            </button>
          )}
        </div>

        {trackedVisible.length > 0 ? (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {trackedVisible.map((item) => (
              <div
                key={item.skillName}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{item.skillName}</p>
                  <p className="text-[10px] text-gray-500">{item.category}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      handleTrackerAction({
                        skillName: item.skillName,
                        status: e.target.value,
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-surface-200 border border-white/10 text-[11px] text-gray-200 outline-none"
                  >
                    {LEARNING_STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-surface-200 text-white">
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      handleTrackerAction({
                        action: 'remove',
                        skillName: item.skillName,
                      })
                    }
                    className="text-xs text-gray-500 hover:text-red-400 px-1"
                    title="Remove from learning list"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            Click &ldquo;+ Track Skill&rdquo; on any recommended skill to track your progress here.
          </p>
        )}
      </div>

      {/* Skill Detail & YouTube Learning Popup Modal */}
      {selectedSkill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-strong rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 border border-white/15 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary-500/20 text-primary-300 border border-primary-500/30 font-semibold">
                    {selectedSkill.category}
                  </span>
                  <span className="text-xs text-emerald-300 font-semibold">
                    {selectedSkill.relevanceScore}% Relevance
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-white">{selectedSkill.name}</h3>
                <p className="text-xs text-gray-400 mt-1">
                  Estimated Learning Time: {selectedSkill.estimatedLearningDuration}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="font-bold text-primary-300 uppercase tracking-wider mb-1">What It Is</p>
                <p className="text-gray-300 leading-relaxed">{selectedSkill.whatItIs}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="font-bold text-emerald-300 uppercase tracking-wider mb-1">Why Relevant to You</p>
                <p className="text-gray-300 leading-relaxed">{selectedSkill.whyRelevantToCandidate}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="font-bold text-amber-300 uppercase tracking-wider mb-1">Why Companies Require It</p>
                <p className="text-gray-300 leading-relaxed">{selectedSkill.whyCompaniesRequireIt}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="font-bold text-cyan-300 uppercase tracking-wider mb-1">Prerequisites</p>
                <p className="text-gray-300">{(selectedSkill.prerequisites || []).join(', ') || 'None'}</p>
              </div>
            </div>

            {/* Practical Project Ideas */}
            {selectedSkill.practicalProjectIdeas?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                  Practical Project Ideas
                </h4>
                <ul className="space-y-1.5">
                  {selectedSkill.practicalProjectIdeas.map((p, i) => (
                    <li key={i} className="text-xs text-gray-200 flex items-start gap-2">
                      <span className="text-primary-400 font-bold">▸</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Official Docs & Resources */}
            {selectedSkill.recommendedResources?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                  Recommended Resources
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedSkill.recommendedResources.map((r, i) => (
                    <a
                      key={i}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-xs font-medium"
                    >
                      {r.title} ↗
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* YouTube Learning Integration */}
            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                  YouTube Free Tutorials
                </h4>
                <div className="flex gap-1.5">
                  {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setYtLevel(lvl)
                        loadYoutubeTutorials(selectedSkill.name, lvl)
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                        ytLevel === lvl
                          ? 'bg-red-500 text-white'
                          : 'bg-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {loadingYt ? (
                <p className="text-xs text-gray-400">Searching YouTube tutorials...</p>
              ) : ytResult?.videos?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ytResult.videos.map((v) => (
                    <a
                      key={v.videoId}
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex gap-3 p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 transition-all"
                    >
                      {v.thumbnail && (
                        <img src={v.thumbnail} alt={v.title} className="w-24 h-14 object-cover rounded-lg flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white line-clamp-2">{v.title}</p>
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                          {v.channelName} • {v.duration}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {ytResult?.notice && (
                    <p className="text-[11px] text-amber-300/90">{ytResult.notice}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={ytResult?.fallbackSearchUrls?.[ytLevel] || selectedSkill.youtubeSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-200 text-xs font-semibold"
                    >
                      Search {ytLevel} {selectedSkill.name} tutorials on YouTube ↗
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer: Track Skill */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                {LEARNING_STATUSES.map((st) => {
                  const active = getTrackedItem(selectedSkill.name)?.status === st
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        handleTrackerAction({
                          skillName: selectedSkill.name,
                          status: st,
                          category: selectedSkill.category,
                          estimatedDuration: selectedSkill.estimatedLearningDuration,
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      {st}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="btn-primary py-2 px-4 text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SkillsCard
