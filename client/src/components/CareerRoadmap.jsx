import { useState, useEffect } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts'
import {
  generateRoadmapApi,
  fetchRoadmapByIdApi,
  fetchRoadmapByResumeIdApi,
  updateRoadmapProgressApi,
} from '../services/api'

const ROLE_PRESETS = [
  'Data Scientist',
  'AI Engineer',
  'Full Stack Developer',
  'Software Engineer',
  'Frontend Developer',
  'Backend Engineer',
  'DevOps Engineer',
]

const EXPERIENCE_LEVELS = ['Fresher', 'Beginner', 'Intermediate', 'Experienced']
const DURATIONS = ['1 month', '3 months', '6 months', '12 months']

const IMPORTANCE_BADGE = {
  Critical: 'bg-red-500/20 text-red-300 border-red-500/30',
  High: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  Medium: 'bg-amber-400/20 text-amber-300 border-amber-400/30',
}

function CareerRoadmap({ analysisData }) {
  const resumeId = analysisData?.resumeId || null
  const analysis = analysisData?.analysis || analysisData || {}
  const heatmap = analysisData?.heatmap || null

  const [targetRole, setTargetRole] = useState(
    analysis?.recommendedRoles?.[0] || 'Full Stack Developer'
  )
  const [experienceLevel, setExperienceLevel] = useState('Beginner')
  const [duration, setDuration] = useState('3 months')
  const [industry, setIndustry] = useState('')

  const [roadmap, setRoadmap] = useState(null)
  const [loading, setLoading] = useState(false)
  const [savingTaskId, setSavingTaskId] = useState(null)
  const [error, setError] = useState('')
  const [expandedPhases, setExpandedPhases] = useState({ 1: true, 2: true })
  const [activeSkillTab, setActiveSkillTab] = useState('all')

  // Restore persisted roadmap on mount / refresh
  useEffect(() => {
    let cancelled = false

    async function restoreSavedRoadmap() {
      const savedRoadmapId = localStorage.getItem('active_roadmap_id')
      if (resumeId) {
        try {
          const res = await fetchRoadmapByResumeIdApi(resumeId)
          if (!cancelled && res?.roadmap) {
            setRoadmap(res.roadmap)
            setTargetRole(res.roadmap.targetRole || targetRole)
            setExperienceLevel(res.roadmap.experienceLevel || 'Beginner')
            setDuration(res.roadmap.duration || '3 months')
            setIndustry(res.roadmap.industry || '')
            localStorage.setItem('active_roadmap_id', res.roadmap.roadmapId)
            localStorage.setItem('active_roadmap_cache', JSON.stringify(res.roadmap))
            return
          }
        } catch {
          // Fall through to savedRoadmapId
        }
      }

      if (savedRoadmapId) {
        try {
          const res = await fetchRoadmapByIdApi(savedRoadmapId)
          if (!cancelled && res?.roadmap) {
            setRoadmap(res.roadmap)
            setTargetRole(res.roadmap.targetRole || targetRole)
            setExperienceLevel(res.roadmap.experienceLevel || 'Beginner')
            setDuration(res.roadmap.duration || '3 months')
            setIndustry(res.roadmap.industry || '')
            localStorage.setItem('active_roadmap_cache', JSON.stringify(res.roadmap))
            return
          }
        } catch {
          // Fallback to localStorage cache if server was unreachable
        }
      }

      const cached = localStorage.getItem('active_roadmap_cache')
      if (cached && !cancelled) {
        try {
          const parsed = JSON.parse(cached)
          if (!resumeId || !parsed.resumeId || parsed.resumeId === resumeId) {
            setRoadmap(parsed)
          }
        } catch {
          // ignore corrupted cache
        }
      }
    }

    restoreSavedRoadmap()
    return () => {
      cancelled = true
    }
  }, [resumeId])

  const handleGenerate = async (e) => {
    e?.preventDefault()
    if (!targetRole.trim()) {
      setError('Please enter a Target Job Role.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await generateRoadmapApi({
        resumeId,
        analysis,
        heatmap,
        targetRole: targetRole.trim(),
        experienceLevel,
        duration,
        industry: industry.trim(),
      })

      if (response?.success && response.roadmap) {
        setRoadmap(response.roadmap)
        setExpandedPhases({ 1: true, 2: true, 3: false, 4: true, 5: false })
        localStorage.setItem('active_roadmap_id', response.roadmap.roadmapId)
        localStorage.setItem('active_roadmap_cache', JSON.stringify(response.roadmap))
      } else {
        throw new Error(response?.error || 'Failed to generate roadmap.')
      }
    } catch (err) {
      console.error('Roadmap generation error:', err)
      setError(err.response?.data?.error || err.message || 'Could not generate career roadmap.')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleTask = async (taskId, currentCompleted) => {
    if (!roadmap?.roadmapId) return
    const nextCompleted = !currentCompleted
    setSavingTaskId(taskId)

    // Optimistic update
    const updatedPhases = roadmap.phases.map((phase) => ({
      ...phase,
      tasks: (phase.tasks || []).map((t) =>
        t.id === taskId ? { ...t, completed: nextCompleted } : t
      ),
    }))

    const computeLocalProgress = (phases) => {
      let totalTasks = 0
      let completedTasks = 0
      const phaseProgress = phases.map((p) => {
        const total = p.tasks?.length || 0
        const completed = (p.tasks || []).filter((t) => t.completed).length
        totalTasks += total
        completedTasks += completed
        return {
          phaseId: p.id,
          phaseNumber: p.phaseNumber,
          title: p.title,
          totalTasks: total,
          completedTasks: completed,
          percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
        }
      })
      return {
        totalTasks,
        completedTasks,
        completionPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        phaseProgress,
      }
    }

    const optimisticRoadmap = {
      ...roadmap,
      phases: updatedPhases,
      progress: computeLocalProgress(updatedPhases),
    }
    setRoadmap(optimisticRoadmap)
    localStorage.setItem('active_roadmap_cache', JSON.stringify(optimisticRoadmap))

    try {
      const res = await updateRoadmapProgressApi(roadmap.roadmapId, {
        taskId,
        completed: nextCompleted,
      })
      if (res?.success && res.roadmap) {
        setRoadmap(res.roadmap)
        localStorage.setItem('active_roadmap_cache', JSON.stringify(res.roadmap))
      }
    } catch (err) {
      console.error('Failed to persist roadmap progress:', err)
      setError('Could not sync task progress to server. Please check connection.')
    } finally {
      setSavingTaskId(null)
    }
  }

  const togglePhase = (phaseNum) => {
    setExpandedPhases((prev) => ({ ...prev, [phaseNum]: !prev[phaseNum] }))
  }

  const expandAllPhases = (open) => {
    const next = {}
    ;(roadmap?.phases || []).forEach((p) => {
      next[p.phaseNumber] = open
    })
    setExpandedPhases(next)
  }

  const extractedSkills = analysis?.skills || heatmap?.extractedProfile?.skills || []
  const extractedEducation = analysis?.education || heatmap?.extractedProfile?.education || []

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Configuration & Extracted Profile Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Extracted Candidate Context */}
        <div className="lg:col-span-5 glass rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold mb-3">
              ✓ Auto-Extracted Resume Profile
            </span>
            <h3 className="text-lg font-bold text-white mb-1">
              {analysis?.name || 'Candidate Profile'}
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              Skills, education, and experience are automatically reused from your uploaded resume.
            </p>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Detected Skills ({extractedSkills.length})
                </p>
                {extractedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {extractedSkills.map((sk, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-200 text-xs"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic">No technical skills extracted yet.</p>
                )}
              </div>

              {extractedEducation.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                    Education
                  </p>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {extractedEducation.slice(0, 2).join(' • ')}
                  </p>
                </div>
              )}

              {analysis?.experience && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    Experience Signal
                  </p>
                  <p className="text-xs text-gray-300 leading-relaxed">{analysis.experience}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 text-xs text-gray-500">
            Roadmap adapts dynamically to your existing skill profile without re-parsing your file.
          </div>
        </div>

        {/* Right: Target Career Goal Form */}
        <form onSubmit={handleGenerate} className="lg:col-span-7 glass rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-white mb-1">Configure Your Career Roadmap</h3>
            <p className="text-xs text-gray-400">
              Choose your target role, experience level, and learning timeline to generate a personalized 5-phase plan.
            </p>
          </div>

          {/* Target Job Role */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Target Job Role *
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Data Scientist, AI Engineer, Full Stack Developer"
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm outline-none focus:border-primary-500/60"
            />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {ROLE_PRESETS.map((role) => (
                <button
                  type="button"
                  key={role}
                  onClick={() => setTargetRole(role)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    targetRole.toLowerCase() === role.toLowerCase()
                      ? 'bg-primary-500/30 text-primary-200 border border-primary-500/50'
                      : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Experience Level */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-surface-200 border border-white/10 text-white text-sm outline-none focus:border-primary-500/60"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl} className="bg-surface-200 text-white">
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            {/* Learning Duration */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Learning Duration
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-surface-200 border border-white/10 text-white text-sm outline-none focus:border-primary-500/60"
              >
                {DURATIONS.map((dur) => (
                  <option key={dur} value={dur} className="bg-surface-200 text-white">
                    {dur}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Industry */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Industry (Optional)
              </label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., FinTech, SaaS"
                className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm outline-none focus:border-primary-500/60"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-50"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating Personalized Roadmap...
              </>
            ) : (
              <>Generate AI Career Roadmap</>
            )}
          </button>
        </form>
      </div>

      {/* Generated Roadmap Output */}
      {roadmap && (
        <div className="space-y-8 animate-fade-in-up">
          {/* Roadmap Header + Overall Progress Tracker */}
          <div className="glass rounded-2xl p-6 sm:p-8 gradient-border">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-500/20 border border-primary-500/30 text-primary-200 text-xs font-semibold">
                    {roadmap.experienceLevel}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-200 text-xs font-semibold">
                    {roadmap.duration} Plan
                  </span>
                  {roadmap.industry && (
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-200 text-xs font-semibold">
                      {roadmap.industry}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">
                  Roadmap to <span className="gradient-text">{roadmap.targetRole}</span>
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Track your milestones below — progress saves automatically across page refreshes.
                </p>
              </div>

              {/* Overall Progress Box */}
              <div className="w-full lg:w-80 p-4 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                    Overall Progress
                  </span>
                  <span className="text-lg font-extrabold text-emerald-400 tabular-nums">
                    {roadmap.progress?.completionPercentage ?? 0}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-black/40 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-primary-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${roadmap.progress?.completionPercentage ?? 0}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400">
                  {roadmap.progress?.completedTasks ?? 0} of {roadmap.progress?.totalTasks ?? 0} tasks completed
                </p>
              </div>
            </div>

            {/* Phase-wise progress strip */}
            {roadmap.progress?.phaseProgress && (
              <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-5 gap-3">
                {roadmap.progress.phaseProgress.map((pp) => (
                  <div key={pp.phaseId} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-gray-300">Phase {pp.phaseNumber}</span>
                      <span className="text-primary-300 font-bold tabular-nums">{pp.percentage}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden mb-1">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all duration-500"
                        style={{ width: `${pp.percentage}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-gray-500 truncate">{pp.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Skill Gap Analysis */}
          <div className="glass rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-white">AI Skill Gap Analysis</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Comparison between your resume skills and {roadmap.targetRole} requirements
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All Categories' },
                  { id: 'existing', label: `Existing (${roadmap.skillGap?.existingSkills?.length || 0})` },
                  { id: 'missing', label: `Missing (${roadmap.skillGap?.missingSkills?.length || 0})` },
                  { id: 'improve', label: `Improve (${roadmap.skillGap?.skillsToImprove?.length || 0})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveSkillTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeSkillTab === tab.id
                        ? 'bg-primary-500 text-white'
                        : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* A. Existing Skills */}
              {(activeSkillTab === 'all' || activeSkillTab === 'existing') && (
                <div className={`p-5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 ${activeSkillTab !== 'all' ? 'lg:col-span-3' : ''}`}>
                  <h4 className="text-sm font-bold text-emerald-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    A. Existing Skills ({roadmap.skillGap?.existingSkills?.length || 0})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {(roadmap.skillGap?.existingSkills || []).map((sk, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs"
                        title={sk.evidence}
                      >
                        <span className="font-semibold">✓ {sk.name}</span>
                      </div>
                    ))}
                    {(!roadmap.skillGap?.existingSkills || roadmap.skillGap.existingSkills.length === 0) && (
                      <p className="text-xs text-gray-500">No direct role skills detected yet — Phase 1 will build these from scratch.</p>
                    )}
                  </div>
                </div>
              )}

              {/* B. Missing Skills */}
              {(activeSkillTab === 'all' || activeSkillTab === 'missing') && (
                <div className={`p-5 rounded-xl bg-red-500/5 border border-red-500/20 ${activeSkillTab !== 'all' ? 'lg:col-span-3' : ''}`}>
                  <h4 className="text-sm font-bold text-red-400 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-400" />
                    B. Missing Skills ({roadmap.skillGap?.missingSkills?.length || 0})
                  </h4>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {(roadmap.skillGap?.missingSkills || []).map((ms, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{ms.name}</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${IMPORTANCE_BADGE[ms.importance] || IMPORTANCE_BADGE.High}`}>
                            {ms.importance}
                          </span>
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed">{ms.whyItMatters}</p>
                        <div className="flex flex-wrap gap-3 text-[11px] text-gray-400 pt-1">
                          <span>⏱ {ms.estimatedLearningTime}</span>
                          {ms.prerequisites?.length > 0 && (
                            <span>Prereqs: {ms.prerequisites.join(', ')}</span>
                          )}
                        </div>
                      </div>
                    ))}
                    {(!roadmap.skillGap?.missingSkills || roadmap.skillGap.missingSkills.length === 0) && (
                      <p className="text-xs text-emerald-300">Great coverage! Focus on deepening existing skills and portfolio projects.</p>
                    )}
                  </div>
                </div>
              )}

              {/* C. Skills to Improve */}
              {(activeSkillTab === 'all' || activeSkillTab === 'improve') && (
                <div className={`p-5 rounded-xl bg-amber-500/5 border border-amber-500/20 ${activeSkillTab !== 'all' ? 'lg:col-span-3' : ''}`}>
                  <h4 className="text-sm font-bold text-amber-300 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    C. Skills to Improve ({roadmap.skillGap?.skillsToImprove?.length || 0})
                  </h4>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {(roadmap.skillGap?.skillsToImprove || []).map((si, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1">
                        <p className="text-sm font-bold text-white">{si.name}</p>
                        <p className="text-[11px] text-amber-200/90">Target: {si.targetDepth}</p>
                        <p className="text-xs text-gray-300 leading-relaxed">{si.recommendation}</p>
                      </div>
                    ))}
                    {(!roadmap.skillGap?.skillsToImprove || roadmap.skillGap.skillsToImprove.length === 0) && (
                      <p className="text-xs text-gray-500">Skills to strengthen will populate once core skills are detected.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interactive 5-Phase Timeline */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-white">Interactive Learning Roadmap Timeline</h3>
                <p className="text-xs text-gray-400">Expand any phase to explore topics, assignments, resources, and check off completed tasks</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => expandAllPhases(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300"
                >
                  Expand All
                </button>
                <button
                  onClick={() => expandAllPhases(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300"
                >
                  Collapse All
                </button>
              </div>
            </div>

            <div className="relative space-y-5">
              {(roadmap.phases || []).map((phase) => {
                const isExpanded = Boolean(expandedPhases[phase.phaseNumber])
                const phaseProg = roadmap.progress?.phaseProgress?.find(
                  (p) => p.phaseNumber === phase.phaseNumber
                ) || { percentage: 0, completedTasks: 0, totalTasks: phase.tasks?.length || 0 }

                return (
                  <div key={phase.id} className="glass rounded-2xl overflow-hidden border border-white/10">
                    {/* Phase Header */}
                    <button
                      type="button"
                      onClick={() => togglePhase(phase.phaseNumber)}
                      className="w-full p-5 sm:p-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/30 to-blue-500/30 border border-primary-500/40 flex items-center justify-center text-white font-bold flex-shrink-0">
                          {phase.phaseNumber}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-lg font-bold text-white">
                              Phase {phase.phaseNumber}: {phase.title}
                            </h4>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/25 font-medium">
                              {phase.estimatedDuration}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{phase.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center">
                        <div className="w-32">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-400">
                              {phaseProg.completedTasks}/{phaseProg.totalTasks}
                            </span>
                            <span className="text-emerald-400 font-bold">{phaseProg.percentage}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                              style={{ width: `${phaseProg.percentage}%` }}
                            />
                          </div>
                        </div>
                        <svg
                          className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </div>
                    </button>

                    {/* Expandable Phase Details */}
                    {isExpanded && (
                      <div className="px-5 pb-6 sm:px-6 pt-2 border-t border-white/10 space-y-6">
                        {/* Required Skills */}
                        {phase.requiredSkills?.length > 0 && (
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                              Required Skills Focus
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {phase.requiredSkills.map((sk, i) => (
                                <span
                                  key={i}
                                  className="px-2.5 py-1 rounded-md bg-primary-500/15 border border-primary-500/25 text-primary-200 text-xs font-medium"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Topics & Assignments */}
                          <div className="space-y-4">
                            <div>
                              <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                Topics to Cover
                              </h5>
                              <ul className="space-y-1.5">
                                {(phase.topics || []).map((topic, i) => (
                                  <li key={i} className="text-xs text-gray-200 flex items-start gap-2">
                                    <span className="text-primary-400 font-bold">•</span>
                                    <span>{topic}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div>
                              <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                Practical Assignments
                              </h5>
                              <ul className="space-y-1.5">
                                {(phase.practicalAssignments || []).map((assign, i) => (
                                  <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                                    <span className="text-blue-400 font-bold">▸</span>
                                    <span>{assign}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div>
                              <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                                Expected Outcomes
                              </h5>
                              <ul className="space-y-1.5">
                                {(phase.expectedOutcomes || []).map((out, i) => (
                                  <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                                    <span className="text-emerald-400 font-bold">✓</span>
                                    <span>{out}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* Interactive Checklist + Resources */}
                          <div className="space-y-4">
                            <div>
                              <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                Task Progress Checklist
                              </h5>
                              <div className="space-y-2">
                                {(phase.tasks || []).map((task) => (
                                  <label
                                    key={task.id}
                                    className={`flex items-start gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                                      task.completed
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-gray-300'
                                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] text-gray-200'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={Boolean(task.completed)}
                                      disabled={savingTaskId === task.id}
                                      onChange={() => handleToggleTask(task.id, task.completed)}
                                      className="mt-0.5 h-4 w-4 rounded border-white/30 bg-surface-300 text-primary-500 focus:ring-primary-500"
                                    />
                                    <span className={`text-xs leading-relaxed ${task.completed ? 'line-through text-gray-400' : ''}`}>
                                      {task.title}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            </div>

                            {/* Verified Official Documentation & Learning Resources */}
                            {phase.resources?.length > 0 && (
                              <div>
                                <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                  Recommended Documentation &amp; Resources
                                </h5>
                                <div className="space-y-2">
                                  {phase.resources.map((res, idx) => (
                                    <a
                                      key={idx}
                                      href={res.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 transition-all group"
                                    >
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-blue-300 group-hover:text-blue-200 truncate">
                                          {res.title}
                                        </p>
                                        <p className="text-[11px] text-gray-500">
                                          {res.provider} • {res.type}
                                        </p>
                                      </div>
                                      <span className="text-xs text-gray-400 group-hover:text-white flex-shrink-0">↗</span>
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Project Suggestions (especially Phase 4 tiered projects) */}
                        {phase.projectSuggestions?.length > 0 && (
                          <div className="pt-2">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-primary-300 mb-3">
                              Portfolio Project Blueprints
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {phase.projectSuggestions.map((proj, idx) => (
                                <div key={idx} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
                                  <div>
                                    <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full mb-2 ${
                                      proj.level === 'Beginner'
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : proj.level === 'Intermediate'
                                        ? 'bg-blue-500/20 text-blue-300'
                                        : 'bg-purple-500/20 text-purple-300'
                                    }`}>
                                      {proj.level} Project
                                    </span>
                                    <h6 className="text-sm font-bold text-white mb-1">{proj.title}</h6>
                                    <p className="text-xs text-gray-400 leading-relaxed mb-3">{proj.description}</p>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {(proj.techStack || []).map((t, ti) => (
                                      <span key={ti} className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-gray-300">
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Phase Progress Visualization Chart */}
          {roadmap.progress?.phaseProgress && (
            <div className="glass rounded-2xl p-6">
              <h3 className="text-base font-bold text-white mb-1">Phase Completion Overview</h3>
              <p className="text-xs text-gray-400 mb-4">Visual breakdown of your learning milestone progress</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roadmap.progress.phaseProgress}>
                    <XAxis dataKey="title" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151228',
                        border: '1px solid rgba(255,255,255,0.15)',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="percentage" name="Completion %" radius={[6, 6, 0, 0]}>
                      {roadmap.progress.phaseProgress.map((entry) => (
                        <Cell
                          key={entry.phaseId}
                          fill={entry.percentage >= 80 ? '#22c55e' : entry.percentage >= 40 ? '#8b5cf6' : '#3b82f6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CareerRoadmap
