function SuggestionsCard({ suggestions, recommendedRoles, resumeSummary }) {
  const suggestionsList = Array.isArray(suggestions) ? suggestions : []
  const rolesList = Array.isArray(recommendedRoles) ? recommendedRoles : []

  return (
    <div className="glass rounded-2xl p-6 sm:p-8 animate-fade-in-up h-full">
      {/* Header */}
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
        </svg>
        Insights & Suggestions
      </h3>

      {/* Resume Summary */}
      {resumeSummary && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
            </svg>
            Resume Summary
          </h4>
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <p className="text-gray-400 text-sm italic leading-relaxed">
              &ldquo;{resumeSummary}&rdquo;
            </p>
          </div>
        </div>
      )}

      {/* Divider */}
      {resumeSummary && <div className="h-px bg-white/5 my-5" />}

      {/* Improvement Suggestions */}
      {suggestionsList.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
            Improvement Suggestions
          </h4>
          <div className="space-y-3">
            {suggestionsList.map((suggestion, index) => (
              <div
                key={index}
                className="flex gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-transparent hover:border-white/5 transition-all duration-300 group"
              >
                <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-primary-500/15 text-primary-400 flex items-center justify-center text-xs font-bold mt-0.5">
                  {index + 1}
                </span>
                <p className="text-gray-300 text-sm leading-relaxed group-hover:text-gray-200 transition-colors">
                  {suggestion}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Divider */}
      {suggestionsList.length > 0 && rolesList.length > 0 && (
        <div className="h-px bg-white/5 my-5" />
      )}

      {/* Recommended Roles */}
      {rolesList.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
            <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
            </svg>
            Recommended Roles
          </h4>
          <div className="flex flex-wrap gap-2">
            {rolesList.map((role, index) => (
              <span
                key={index}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-gradient-to-r from-primary-500/20 to-blue-500/20 text-blue-300 border border-blue-500/25 hover:border-blue-400/40 hover:scale-105 transition-all duration-300 cursor-default"
              >
                {role}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {suggestionsList.length === 0 && rolesList.length === 0 && !resumeSummary && (
        <p className="text-gray-500 text-sm italic text-center py-4">
          No insights available at this time.
        </p>
      )}
    </div>
  )
}

export default SuggestionsCard
