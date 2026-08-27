import { useNavigate } from 'react-router-dom'

function OptimizeCard({ analysisData }) {
  const navigate = useNavigate()

  const handleOptimizeClick = () => {
    navigate('/optimize', { state: { analysisData } })
  }

  return (
    <div className="glass rounded-2xl p-6 sm:p-8 relative overflow-hidden group hover:border-primary-500/30 transition-all duration-500">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary-500/10 via-purple-500/5 to-transparent rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-700" />

      <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500/20 to-purple-500/20 border border-primary-500/30 flex items-center justify-center flex-shrink-0 text-primary-400 shadow-lg shadow-primary-500/10">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 18H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 12h11.25" />
            </svg>
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-semibold mb-2">
              ✨ New Feature
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight mb-1">
              Job-Specific Optimization
            </h3>
            <p className="text-gray-400 text-sm max-w-xl leading-relaxed">
              Target a specific position by comparing your resume against any job description. Get tailored match scores, missing skill gaps, and custom section rewrites.
            </p>
          </div>
        </div>

        <button
          onClick={handleOptimizeClick}
          className="btn-primary flex items-center gap-2 whitespace-nowrap self-stretch sm:self-center justify-center shadow-lg shadow-primary-500/20"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.24a6 6 0 00-2.12 4.13m0 0H2.25m4.13 0a6 6 0 004.13-2.12" />
          </svg>
          Optimize Resume
        </button>
      </div>
    </div>
  )
}

export default OptimizeCard
