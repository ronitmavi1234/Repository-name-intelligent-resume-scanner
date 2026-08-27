import { useState, useEffect } from 'react'

function ATSCard({ score }) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const numericScore = typeof score === 'number' ? score : parseInt(score) || 0
  const clampedScore = Math.min(100, Math.max(0, numericScore))

  useEffect(() => {
    let current = 0
    const increment = clampedScore / 60
    const timer = setInterval(() => {
      current += increment
      if (current >= clampedScore) {
        current = clampedScore
        clearInterval(timer)
      }
      setAnimatedScore(Math.round(current))
    }, 16)

    return () => clearInterval(timer)
  }, [clampedScore])

  const getScoreColor = (value) => {
    if (value < 40) return { stroke: '#ef4444', text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' }
    if (value < 70) return { stroke: '#f59e0b', text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' }
    return { stroke: '#22c55e', text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' }
  }

  const getScoreLabel = (value) => {
    if (value < 25) return 'Poor'
    if (value < 50) return 'Below Average'
    if (value < 70) return 'Average'
    if (value < 85) return 'Good'
    return 'Excellent'
  }

  const getScoreMessage = (value) => {
    if (value < 40) return 'Your resume needs significant improvements to pass ATS filters.'
    if (value < 70) return 'Your resume has potential but could be optimized for better ATS compatibility.'
    if (value < 85) return 'Your resume is well-optimized for most ATS systems.'
    return 'Outstanding! Your resume is highly optimized for ATS systems.'
  }

  const colors = getScoreColor(clampedScore)
  const circumference = 2 * Math.PI * 60
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference

  return (
    <div className="glass rounded-2xl p-6 sm:p-8 gradient-border animate-fade-in-up">
      <div className="flex flex-col items-center">
        {/* Header */}
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
          <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
          ATS Compatibility Score
        </h3>

        {/* Circular Progress */}
        <div className="relative mb-6">
          <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 128 128">
            {/* Background circle */}
            <circle
              cx="64"
              cy="64"
              r="60"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="8"
            />
            {/* Progress circle */}
            <circle
              cx="64"
              cy="64"
              r="60"
              fill="none"
              stroke={colors.stroke}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-100 ease-out"
              style={{
                filter: `drop-shadow(0 0 6px ${colors.stroke}40)`,
              }}
            />
          </svg>

          {/* Score display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-4xl font-bold ${colors.text} tabular-nums`}>
              {animatedScore}
            </span>
            <span className="text-gray-500 text-xs font-medium mt-1">out of 100</span>
          </div>
        </div>

        {/* Score label */}
        <div className={`px-4 py-1.5 rounded-full ${colors.bg} ${colors.border} border mb-3`}>
          <span className={`text-sm font-semibold ${colors.text}`}>
            {getScoreLabel(clampedScore)}
          </span>
        </div>

        {/* Score message */}
        <p className="text-gray-400 text-sm text-center max-w-xs leading-relaxed">
          {getScoreMessage(clampedScore)}
        </p>
      </div>
    </div>
  )
}

export default ATSCard
