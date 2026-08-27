import { useState, useEffect } from 'react'

function ClassificationCard({ classification }) {
  const [animatedConfidence, setAnimatedConfidence] = useState(0)

  const confidence = classification?.confidence || 0
  const primaryCategory = classification?.primaryCategory || 'Unknown'
  const icon = classification?.icon || '❓'
  const allCategories = classification?.allCategories || []

  // Animate the confidence bar on mount
  useEffect(() => {
    let start = 0
    const target = confidence
    const duration = 1000
    const increment = target / (duration / 16)

    const timer = setInterval(() => {
      start += increment
      if (start >= target) {
        setAnimatedConfidence(target)
        clearInterval(timer)
      } else {
        setAnimatedConfidence(Math.round(start))
      }
    }, 16)

    return () => clearInterval(timer)
  }, [confidence])

  // Color mapping for domains
  const domainColors = {
    'Software Engineering': { bg: 'from-blue-500/20 to-cyan-500/20', bar: 'from-blue-500 to-cyan-400', text: 'text-blue-400' },
    'Web Development': { bg: 'from-purple-500/20 to-pink-500/20', bar: 'from-purple-500 to-pink-400', text: 'text-purple-400' },
    'Data Science & ML': { bg: 'from-emerald-500/20 to-teal-500/20', bar: 'from-emerald-500 to-teal-400', text: 'text-emerald-400' },
    'DevOps & Cloud': { bg: 'from-orange-500/20 to-amber-500/20', bar: 'from-orange-500 to-amber-400', text: 'text-orange-400' },
    'Cybersecurity': { bg: 'from-red-500/20 to-rose-500/20', bar: 'from-red-500 to-rose-400', text: 'text-red-400' },
    'Product Management': { bg: 'from-indigo-500/20 to-violet-500/20', bar: 'from-indigo-500 to-violet-400', text: 'text-indigo-400' },
    'Marketing & Growth': { bg: 'from-pink-500/20 to-fuchsia-500/20', bar: 'from-pink-500 to-fuchsia-400', text: 'text-pink-400' },
    'Design & UX': { bg: 'from-amber-500/20 to-yellow-500/20', bar: 'from-amber-500 to-yellow-400', text: 'text-amber-400' },
  }

  const colors = domainColors[primaryCategory] || { bg: 'from-gray-500/20 to-slate-500/20', bar: 'from-gray-500 to-slate-400', text: 'text-gray-400' }

  return (
    <div className="glass rounded-2xl p-6 sm:p-8 relative overflow-hidden">
      {/* Background gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${colors.bg} opacity-30 pointer-events-none rounded-2xl`} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/20 to-blue-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-white">Resume Classification</h3>
        </div>

        {/* Primary Category */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">{icon}</div>
          <h4 className={`text-2xl font-bold ${colors.text} mb-1`}>{primaryCategory}</h4>
          <p className="text-gray-400 text-sm">Primary career domain detected</p>
        </div>

        {/* Confidence Bar */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">Confidence</span>
            <span className={`text-sm font-bold ${colors.text}`}>{animatedConfidence}%</span>
          </div>
          <div className="h-3 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${colors.bar} transition-all duration-1000 ease-out`}
              style={{ width: `${animatedConfidence}%` }}
            />
          </div>
        </div>

        {/* Secondary Categories */}
        {allCategories.length > 1 && (
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Other Detected Domains</p>
            <div className="flex flex-wrap gap-2">
              {allCategories.slice(1, 5).map((cat, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-300 hover:bg-white/10 hover:scale-105 transition-all duration-300 cursor-default"
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  <span className="text-gray-500">({cat.percentage}%)</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ClassificationCard
