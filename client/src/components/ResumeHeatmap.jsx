import { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
} from 'recharts'

const COLOR_STYLES = {
  green: {
    cardBg: 'bg-emerald-500/10 hover:bg-emerald-500/15',
    border: 'border-emerald-500/30',
    activeRing: 'ring-2 ring-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    text: 'text-emerald-400',
    bar: 'bg-emerald-500',
    hex: '#22c55e',
    dot: 'bg-emerald-400',
  },
  yellow: {
    cardBg: 'bg-amber-400/10 hover:bg-amber-400/15',
    border: 'border-amber-400/30',
    activeRing: 'ring-2 ring-amber-300',
    badge: 'bg-amber-400/20 text-amber-300 border-amber-400/30',
    text: 'text-amber-300',
    bar: 'bg-amber-400',
    hex: '#facc15',
    dot: 'bg-amber-400',
  },
  orange: {
    cardBg: 'bg-orange-500/10 hover:bg-orange-500/15',
    border: 'border-orange-500/30',
    activeRing: 'ring-2 ring-orange-400',
    badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    text: 'text-orange-400',
    bar: 'bg-orange-500',
    hex: '#f97316',
    dot: 'bg-orange-400',
  },
  red: {
    cardBg: 'bg-red-500/10 hover:bg-red-500/15',
    border: 'border-red-500/30',
    activeRing: 'ring-2 ring-red-400',
    badge: 'bg-red-500/20 text-red-300 border-red-500/30',
    text: 'text-red-400',
    bar: 'bg-red-500',
    hex: '#ef4444',
    dot: 'bg-red-400',
  },
}

const CRITERIA_LABELS = [
  { key: 'contentRelevance', label: 'Content Relevance' },
  { key: 'keywordOptimization', label: 'Keyword Optimization' },
  { key: 'completeness', label: 'Completeness' },
  { key: 'clarity', label: 'Clarity' },
  { key: 'quantifiableAchievements', label: 'Quantifiable Achievements' },
  { key: 'industryRelevance', label: 'Industry Relevance' },
  { key: 'atsCompatibility', label: 'ATS Compatibility' },
]

function ResumeHeatmap({ heatmap, loading = false, onRefresh, onOpenRoadmap }) {
  const [selectedId, setSelectedId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [filterMode, setFilterMode] = useState('all')
  const [copiedId, setCopiedId] = useState(null)

  const sections = useMemo(() => heatmap?.sections || [], [heatmap])

  const filteredSections = useMemo(() => {
    if (filterMode === 'excellent') return sections.filter((s) => s.score >= 80)
    if (filterMode === 'good') return sections.filter((s) => s.score >= 60 && s.score < 80)
    if (filterMode === 'needs_attention') return sections.filter((s) => s.score < 60)
    if (filterMode === 'missing') return sections.filter((s) => s.isMissing)
    return sections
  }, [sections, filterMode])

  const selectedSection = useMemo(() => {
    if (!sections.length) return null
    if (selectedId) {
      return sections.find((s) => s.id === selectedId) || sections[0]
    }
    // Default to weakest section so user immediately sees highest-leverage feedback
    return [...sections].sort((a, b) => a.score - b.score)[0]
  }, [sections, selectedId])

  const radarData = useMemo(
    () =>
      sections.map((s) => ({
        section: s.name
          .replace('Personal Information', 'Personal')
          .replace('Professional Summary', 'Summary')
          .replace('Technical Skills', 'Tech Skills')
          .replace('Work Experience', 'Experience')
          .replace('Extracurricular Activities', 'Extracurricular'),
        fullName: s.name,
        score: s.score,
      })),
    [sections]
  )

  const handleCopyRewrite = (text, id) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  if (loading) {
    return (
      <div className="glass rounded-2xl p-10 text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-primary-500/20 flex items-center justify-center">
          <svg className="w-6 h-6 text-primary-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        </div>
        <p className="text-white font-semibold">Generating Section-Wise Resume Heatmap...</p>
        <p className="text-gray-400 text-sm mt-1">Evaluating all 11 resume sections across 7 ATS & quality dimensions.</p>
      </div>
    )
  }

  if (!heatmap || sections.length === 0) {
    return (
      <div className="glass rounded-2xl p-8 text-center">
        <p className="text-gray-400 text-sm">Heatmap analysis is not available yet. Upload or refresh your resume analysis.</p>
        {onRefresh && (
          <button onClick={onRefresh} className="btn-primary mt-4 text-sm">
            Generate Resume Heatmap
          </button>
        )}
      </div>
    )
  }

  const overallColor = COLOR_STYLES[heatmap.overallStatus?.color || 'yellow'] || COLOR_STYLES.yellow
  const selectedStyle = selectedSection ? (COLOR_STYLES[selectedSection.color] || COLOR_STYLES.yellow) : COLOR_STYLES.yellow

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Overview Row: Overall Score + Strongest / Weakest / Missing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Overall Resume Quality Card */}
        <div className="lg:col-span-4 glass rounded-2xl p-6 gradient-border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary-300 bg-primary-500/10 border border-primary-500/20 px-2.5 py-1 rounded-full">
                Resume Heatmap Score
              </span>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${overallColor.badge}`}>
                {heatmap.overallStatus?.statusLabel || 'Evaluated'}
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className={`text-5xl font-extrabold tabular-nums ${overallColor.text}`}>
                {heatmap.overallScore}
              </span>
              <span className="text-gray-400 text-lg font-medium">/ 100</span>
            </div>

            <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden mb-4">
              <div
                className={`h-full ${overallColor.bar} rounded-full transition-all duration-700`}
                style={{ width: `${heatmap.overallScore}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-white/10">
              <div className="p-2 rounded-xl bg-white/[0.03]">
                <p className="text-lg font-bold text-white">{heatmap.sectionCount}</p>
                <p className="text-[11px] text-gray-400">Sections</p>
              </div>
              <div className="p-2 rounded-xl bg-emerald-500/10">
                <p className="text-lg font-bold text-emerald-400">{heatmap.presentCount}</p>
                <p className="text-[11px] text-gray-400">Detected</p>
              </div>
              <div className="p-2 rounded-xl bg-red-500/10">
                <p className="text-lg font-bold text-red-400">{heatmap.missingCount}</p>
                <p className="text-[11px] text-gray-400">Missing</p>
              </div>
            </div>
          </div>

          {onOpenRoadmap && (
            <button
              onClick={onOpenRoadmap}
              className="mt-5 w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-primary-500/20 to-blue-500/20 hover:from-primary-500/30 hover:to-blue-500/30 border border-primary-500/30 text-primary-200 transition-all flex items-center justify-center gap-2"
            >
              Build Personalized Career Roadmap →
            </button>
          )}
        </div>

        {/* Strongest & Weakest + Missing Highlights */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strongest Sections */}
          <div className="glass rounded-2xl p-6">
            <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              Strongest Sections
            </h3>
            <div className="space-y-3">
              {(heatmap.strongestSections || []).map((item) => {
                const st = COLOR_STYLES[item.color] || COLOR_STYLES.green
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className="w-full text-left p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                      <p className="text-xs text-gray-400">{item.statusLabel}</p>
                    </div>
                    <span className={`text-sm font-bold px-2.5 py-1 rounded-lg border ${st.badge}`}>
                      {item.score}/100
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Weakest & Missing Sections */}
          <div className="glass rounded-2xl p-6">
            <h3 className="text-sm font-bold text-red-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              Weakest &amp; Priority Sections
            </h3>
            <div className="space-y-3">
              {(heatmap.weakestSections || []).map((item) => {
                const st = COLOR_STYLES[item.color] || COLOR_STYLES.red
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className="w-full text-left p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                        {item.isMissing && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">
                            Missing
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">{item.statusLabel}</p>
                    </div>
                    <span className={`text-sm font-bold px-2.5 py-1 rounded-lg border ${st.badge}`}>
                      {item.score}/100
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Missing Sections Alert Banner */}
      {heatmap.missingSections && heatmap.missingSections.length > 0 && (
        <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/25">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <h4 className="text-sm font-bold text-red-300 flex items-center gap-2">
              <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              Missing Resume Sections Detected ({heatmap.missingSections.length})
            </h4>
            <span className="text-xs text-red-300/80">Click any badge to view recommended template &amp; fixes</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {heatmap.missingSections.map((ms) => (
              <button
                key={ms.id}
                onClick={() => setSelectedId(ms.id)}
                className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-200 text-xs font-medium transition-all"
              >
                + {ms.name} ({ms.score}/100)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Color Legend + Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass rounded-2xl p-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="text-gray-400 font-semibold uppercase tracking-wider">Heatmap Scale:</span>
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="w-3 h-3 rounded-sm bg-emerald-500" /> 80–100 Excellent
          </span>
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="w-3 h-3 rounded-sm bg-amber-400" /> 60–79 Good
          </span>
          <span className="flex items-center gap-1.5 text-orange-300">
            <span className="w-3 h-3 rounded-sm bg-orange-500" /> 40–59 Weak
          </span>
          <span className="flex items-center gap-1.5 text-red-300">
            <span className="w-3 h-3 rounded-sm bg-red-500" /> 0–39 Poor / Missing
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `All (${sections.length})` },
            { id: 'excellent', label: 'Excellent' },
            { id: 'good', label: 'Good' },
            { id: 'needs_attention', label: 'Weak / Poor' },
            { id: 'missing', label: `Missing (${heatmap.missingCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterMode === tab.id
                  ? 'bg-primary-500 text-white shadow'
                  : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Interactive Heatmap Grid + Detailed Section Analysis Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Heatmap Grid */}
        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredSections.map((section) => {
            const st = COLOR_STYLES[section.color] || COLOR_STYLES.yellow
            const isSelected = selectedSection?.id === section.id
            const isHovered = hoveredId === section.id

            return (
              <div
                key={section.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedId(section.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelectedId(section.id)
                  }
                }}
                onMouseEnter={() => setHoveredId(section.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`relative rounded-2xl p-5 border transition-all duration-200 cursor-pointer ${st.cardBg} ${st.border} ${
                  isSelected ? `${st.activeRing} scale-[1.01]` : ''
                }`}
              >
                {/* Hover floating score badge */}
                {isHovered && (
                  <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-surface-300 border border-white/20 text-xs font-bold text-white shadow-lg z-10">
                    Score: {section.score}/100
                  </div>
                )}

                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                      {section.name}
                    </h4>
                    <span className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${st.badge}`}>
                      {section.statusLabel}
                    </span>
                  </div>
                  <div className={`text-2xl font-extrabold tabular-nums ${st.text}`}>
                    {section.score}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full bg-black/30 rounded-full overflow-hidden mb-3">
                  <div
                    className={`h-full ${st.bar} rounded-full transition-all duration-500`}
                    style={{ width: `${section.score}%` }}
                  />
                </div>

                <p className="text-xs text-gray-300 leading-relaxed line-clamp-2">
                  {section.shortExplanation}
                </p>

                <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400">
                  <span>{section.isMissing ? 'Missing section' : 'Detected in resume'}</span>
                  <span className="text-primary-300 font-medium">
                    {isSelected ? 'Viewing details' : 'Click for details →'}
                  </span>
                </div>
              </div>
            )
          })}

          {filteredSections.length === 0 && (
            <div className="sm:col-span-2 glass rounded-2xl p-8 text-center text-sm text-gray-400">
              No sections match the selected filter.
            </div>
          )}
        </div>

        {/* Right: Detailed Section Analysis Panel */}
        {selectedSection && (
          <div className="xl:col-span-5 glass-strong rounded-2xl p-6 sticky top-20 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border mb-2 ${selectedStyle.badge}`}>
                  {selectedSection.statusLabel}
                </span>
                <h3 className="text-xl font-bold text-white">{selectedSection.name}</h3>
                <p className="text-xs text-gray-400 mt-1">{selectedSection.shortExplanation}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={`text-3xl font-extrabold tabular-nums ${selectedStyle.text}`}>
                  {selectedSection.score}
                </span>
                <p className="text-[11px] text-gray-500">/ 100</p>
              </div>
            </div>

            {/* 7-Criteria Evaluation Breakdown */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                Evaluation Criteria Breakdown
              </h4>
              <div className="space-y-2">
                {CRITERIA_LABELS.map((c) => {
                  const val = selectedSection.criteriaScores?.[c.key] ?? 0
                  return (
                    <div key={c.key}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-300">{c.label}</span>
                        <span className="text-gray-300 font-semibold tabular-nums">{val}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary-500 to-blue-500 rounded-full"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Extracted Content Snippet */}
            {selectedSection.extractedSnippet && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                  Detected Resume Excerpt
                </h4>
                <div className="p-3 rounded-xl bg-black/30 border border-white/10 text-xs text-gray-300 whitespace-pre-line max-h-28 overflow-y-auto">
                  {selectedSection.extractedSnippet}
                </div>
              </div>
            )}

            {/* What is Good */}
            {selectedSection.whatsGood?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  What Is Good
                </h4>
                <ul className="space-y-1.5">
                  {selectedSection.whatsGood.map((pt, i) => (
                    <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* What is Missing */}
            {selectedSection.whatsMissing?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-red-400 mb-2">
                  What Is Missing
                </h4>
                <ul className="space-y-1.5">
                  {selectedSection.whatsMissing.map((pt, i) => (
                    <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                      <span className="text-red-400 font-bold">✗</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* What Should Be Improved & Specific Recommendations */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                Improvements &amp; Recommendations
              </h4>
              <ul className="space-y-1.5">
                {[...(selectedSection.whatToImprove || []), ...(selectedSection.recommendations || [])].map((pt, i) => (
                  <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                    <span className="text-amber-400 font-bold">→</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Suggested Rewritten Content */}
            {selectedSection.rewrittenContent && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary-300">
                    Suggested Rewritten Content
                  </h4>
                  <button
                    onClick={() => handleCopyRewrite(selectedSection.rewrittenContent, selectedSection.id)}
                    className="text-xs text-primary-300 hover:text-white bg-primary-500/15 hover:bg-primary-500/30 px-2.5 py-1 rounded-lg border border-primary-500/25 transition-all"
                  >
                    {copiedId === selectedSection.id ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <div className="p-3.5 rounded-xl bg-primary-500/10 border border-primary-500/25 text-xs text-gray-200 whitespace-pre-line leading-relaxed">
                  {selectedSection.rewrittenContent}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Charts Row: Radar Chart + Section Score Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart */}
        <div className="glass rounded-2xl p-6">
          <h3 className="text-base font-bold text-white mb-1">Section Performance Radar</h3>
          <p className="text-xs text-gray-400 mb-4">Compare balance across all 11 resume dimensions</p>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="rgba(255,255,255,0.12)" />
                <PolarAngleAxis dataKey="section" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar
                  name="Section Score"
                  dataKey="score"
                  stroke="#8b5cf6"
                  fill="#8b5cf6"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151228',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="glass rounded-2xl p-6">
          <h3 className="text-base font-bold text-white mb-1">Section Score Comparison</h3>
          <p className="text-xs text-gray-400 mb-4">Color-coded scores across every resume section</p>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sections} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={135}
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151228',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                  {sections.map((entry) => {
                    const hex = COLOR_STYLES[entry.color]?.hex || '#facc15'
                    return <Cell key={entry.id} fill={hex} />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResumeHeatmap
