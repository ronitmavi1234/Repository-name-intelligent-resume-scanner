function SkillsCard({ skills, missingSkills }) {
  const skillsList = Array.isArray(skills) ? skills : []
  // Handle both formats: array of strings OR array of objects { name, youtubeUrl }
  const rawMissing = Array.isArray(missingSkills) ? missingSkills : []
  const missingList = rawMissing.map((item) => {
    if (typeof item === 'string') {
      return {
        name: item,
        youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item + ' tutorial for beginners 2024')}`,
      }
    }
    return item
  })

  return (
    <div className="glass rounded-2xl p-6 sm:p-8 animate-fade-in-up h-full">
      {/* Header */}
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
        <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
        Skills Analysis
      </h3>

      {/* Your Skills */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <h4 className="text-sm font-medium text-gray-300">Your Skills</h4>
          <span className="text-xs text-gray-500 ml-auto">{skillsList.length} found</span>
        </div>

        {skillsList.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {skillsList.map((skill, index) => (
              <span
                key={index}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/25 hover:scale-105 hover:border-emerald-400/40 transition-all duration-300 cursor-default"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm italic">No skills detected</p>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-white/5 my-5" />

      {/* Missing / Recommended Skills with YouTube Links */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <h4 className="text-sm font-medium text-gray-300">Recommended Skills to Add</h4>
          <span className="text-xs text-gray-500 ml-auto">{missingList.length} suggested</span>
        </div>

        {missingList.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-2">
              {missingList.map((skill, index) => (
                <a
                  key={index}
                  href={skill.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Learn ${skill.name} on YouTube`}
                  className="group/skill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/25 hover:bg-red-500/20 hover:text-red-300 hover:border-red-400/40 hover:scale-105 transition-all duration-300 cursor-pointer"
                >
                  {skill.name}
                  {/* YouTube play icon */}
                  <svg
                    className="w-3.5 h-3.5 text-red-500 opacity-60 group-hover/skill:opacity-100 transition-opacity duration-300"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              ))}
            </div>
            {/* Hint text */}
            <p className="text-gray-600 text-xs mt-3 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-red-500/50" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              Click any skill to find free learning courses on YouTube
            </p>
          </>
        ) : (
          <p className="text-gray-500 text-sm italic">
            Great! No critical skill gaps identified
          </p>
        )}
      </div>
    </div>
  )
}

export default SkillsCard
