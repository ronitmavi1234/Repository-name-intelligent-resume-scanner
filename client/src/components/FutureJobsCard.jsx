function FutureJobsCard({ futureJobs = [] }) {
  if (futureJobs.length === 0) return null

  const trendColors = {
    'Explosive': { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', icon: '🔥' },
    'Very High': { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30', icon: '📈' },
    'High': { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', icon: '↗️' },
  }

  return (
    <div className="animate-fade-in-up">
      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
          <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.841m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
          </svg>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white">Future & Emerging Roles</h2>
      </div>

      {/* Future Jobs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
        {futureJobs.map((job, index) => {
          const trend = trendColors[job.growthTrend] || trendColors['High']
          return (
            <div
              key={index}
              className="glass rounded-2xl p-5 group hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-500/5 transition-all duration-500 relative overflow-hidden"
            >
              {/* Hover gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" />

              <div className="relative">
                {/* Trend Badge */}
                <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${trend.bg} ${trend.text} ${trend.border} border text-xs font-medium mb-3`}>
                  <span>{trend.icon}</span>
                  <span>{job.growthTrend}</span>
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-white mb-2 group-hover:text-cyan-100 transition-colors duration-300">
                  {job.title}
                </h3>

                {/* Reason */}
                <p className="text-gray-400 text-sm leading-relaxed mb-3">
                  {job.reason}
                </p>

                {/* Timeframe */}
                {job.timeframe && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Estimated: {job.timeframe}</span>
                  </div>
                )}

                {/* Skills to Learn */}
                {job.skillGap && job.skillGap.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1.5">Skills to learn:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {job.skillGap.map((skill, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs hover:bg-cyan-500/20 transition-colors duration-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default FutureJobsCard
