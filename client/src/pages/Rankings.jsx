import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import RankingTable from '../components/RankingTable'
import { fetchRankings } from '../services/api'

function Rankings() {
  const [rankings, setRankings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadRankings()
  }, [])

  const loadRankings = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchRankings()
      setRankings(data)
    } catch (err) {
      console.error('Failed to fetch rankings:', err)
      setError('Failed to load rankings. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Hero Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
          <div className="absolute top-0 right-1/4 w-80 h-80 bg-primary-500/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 animate-fade-in">
            <Link to="/" className="hover:text-gray-300 transition-colors">Home</Link>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <span className="text-gray-400">Rankings</span>
          </div>

          <div className="animate-fade-in-up">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              Candidate <span className="gradient-text">Leaderboard</span>
            </h1>
            <p className="text-gray-400 max-w-2xl text-sm sm:text-base">
              All analyzed resumes ranked by ATS compatibility score. Upload more resumes to grow the leaderboard.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Stats Cards */}
        {rankings?.stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-white">{rankings.stats.totalCandidates}</p>
              <p className="text-xs text-gray-400 mt-1">Total Candidates</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-emerald-400">{rankings.stats.highestScore}</p>
              <p className="text-xs text-gray-400 mt-1">Highest Score</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-amber-400">{rankings.stats.averageScore}</p>
              <p className="text-xs text-gray-400 mt-1">Average Score</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-sm font-bold text-primary-400 truncate">{rankings.stats.topCategory}</p>
              <p className="text-xs text-gray-400 mt-1">Top Category</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <svg className="w-10 h-10 animate-spin text-primary-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-gray-400 text-sm">Loading rankings...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="glass rounded-2xl p-8 text-center animate-fade-in-up">
            <p className="text-red-400 mb-4">{error}</p>
            <button onClick={loadRankings} className="btn-primary text-sm">Retry</button>
          </div>
        )}

        {/* Rankings Table */}
        {!loading && !error && (
          <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <RankingTable candidates={rankings?.candidates || []} />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-4 mt-10 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <Link to="/" className="btn-primary inline-flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            Analyze Another Resume
          </Link>
          {!loading && (
            <button
              onClick={loadRankings}
              className="px-4 py-3 rounded-xl text-sm font-medium text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all duration-300 inline-flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182M21.014 4.356v4.992" />
              </svg>
              Refresh
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default Rankings
