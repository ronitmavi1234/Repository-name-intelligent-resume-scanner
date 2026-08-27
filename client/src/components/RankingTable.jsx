function RankingTable({ candidates = [] }) {
  if (candidates.length === 0) {
    return (
      <div className="glass rounded-2xl p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/5 flex items-center justify-center">
          <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">No Candidates Yet</h3>
        <p className="text-gray-400 text-sm max-w-md mx-auto">
          Upload and analyze resumes to see candidates ranked by their ATS scores. Each analysis adds the candidate to the leaderboard.
        </p>
      </div>
    )
  }

  const getRankBadge = (rank) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-400'
    if (score >= 60) return 'text-amber-400'
    return 'text-red-400'
  }

  const getScoreBg = (score) => {
    if (score >= 80) return 'bg-emerald-500/10 border-emerald-500/30'
    if (score >= 60) return 'bg-amber-500/10 border-amber-500/30'
    return 'bg-red-500/10 border-red-500/30'
  }

  const formatDate = (dateStr) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="glass rounded-2xl overflow-hidden">
      {/* Table Header */}
      <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-white/5 border-b border-white/10 text-xs font-medium text-gray-400 uppercase tracking-wider">
        <div className="col-span-1">Rank</div>
        <div className="col-span-3">Candidate</div>
        <div className="col-span-2">ATS Score</div>
        <div className="col-span-2">Category</div>
        <div className="col-span-2 hidden sm:block">Skills</div>
        <div className="col-span-2 hidden md:block">Analyzed</div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-white/5">
        {candidates.map((candidate) => (
          <div
            key={candidate.id}
            className={`grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-white/5 transition-all duration-300 ${
              candidate.rank <= 3 ? 'bg-gradient-to-r from-primary-500/5 to-transparent' : ''
            }`}
          >
            {/* Rank */}
            <div className="col-span-1">
              <span className={`text-lg ${candidate.rank <= 3 ? '' : 'text-gray-500 text-sm'}`}>
                {getRankBadge(candidate.rank)}
              </span>
            </div>

            {/* Name */}
            <div className="col-span-3">
              <p className="text-white font-medium truncate">{candidate.name}</p>
            </div>

            {/* ATS Score */}
            <div className="col-span-2">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-sm font-bold ${getScoreBg(candidate.atsScore)} ${getScoreColor(candidate.atsScore)}`}>
                {candidate.atsScore}/100
              </span>
            </div>

            {/* Category */}
            <div className="col-span-2">
              <span className="inline-flex items-center gap-1 text-sm text-gray-300">
                <span>{candidate.categoryIcon}</span>
                <span className="truncate">{candidate.category}</span>
              </span>
            </div>

            {/* Skills Count */}
            <div className="col-span-2 hidden sm:block">
              <span className="text-sm text-gray-400">{candidate.skillCount} skills</span>
            </div>

            {/* Date */}
            <div className="col-span-2 hidden md:block">
              <span className="text-xs text-gray-500">{formatDate(candidate.analyzedAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RankingTable
