import { useNavigate } from 'react-router-dom'

function JobCard({ job }) {
  const navigate = useNavigate()
  const { title, company, salary, location, url, applyLinks, description } = job || {}

  const handleOptimizeClick = () => {
    navigate('/optimize', {
      state: {
        targetJob: {
          title,
          company,
          location,
          description: description || `Position: ${title}\nCompany: ${company || ''}\nLocation: ${location || ''}`
        }
      }
    })
  }

  const formatSalary = (sal) => {
    if (!sal) return null
    if (typeof sal === 'string') return sal
    if (typeof sal === 'number') {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(sal)
    }
    return sal
  }

  // Platform icon components
  const PlatformIcon = ({ icon }) => {
    if (icon === 'linkedin') {
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      )
    }
    if (icon === 'indeed') {
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.566 21.552v-8.088c0-.263.01-.536.042-.798.094-.828.48-1.497 1.202-1.878.378-.2.787-.294 1.214-.294.798 0 1.37.378 1.714.935.2.326.294.693.294 1.08v9.043h3.27v-9.454c0-.756-.116-1.476-.41-2.148-.577-1.318-1.623-2.053-3.018-2.274-.462-.074-.93-.063-1.392.02-.977.178-1.75.72-2.38 1.465-.042.052-.084.094-.147.168V8.45H8.685v13.102h2.88zM6.85 4.893c0 1.06-.862 1.922-1.923 1.922S3.005 5.953 3.005 4.893s.862-1.923 1.922-1.923 1.923.862 1.923 1.923z" />
        </svg>
      )
    }
    if (icon === 'google') {
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
      )
    }
    // Default external link icon
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
      </svg>
    )
  }

  // Platform-specific button colors
  const platformColors = {
    linkedin: 'from-[#0077B5]/80 to-[#0077B5]/60 hover:from-[#0077B5] hover:to-[#005885] hover:shadow-[#0077B5]/20',
    indeed: 'from-[#2164f3]/80 to-[#003A9B]/60 hover:from-[#2164f3] hover:to-[#003A9B] hover:shadow-[#2164f3]/20',
    google: 'from-[#4285F4]/80 to-[#34A853]/60 hover:from-[#4285F4] hover:to-[#34A853] hover:shadow-[#4285F4]/20',
  }

  return (
    <div className="glass rounded-2xl p-6 group hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-500/10 transition-all duration-500 relative overflow-hidden flex flex-col justify-between">
      {/* Animated border on hover */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
        <div className="absolute inset-0 rounded-2xl border border-primary-500/30" />
      </div>

      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" />

      <div className="relative">
        {/* Job Title */}
        <h4 className="text-lg font-semibold gradient-text mb-2 line-clamp-2 group-hover:from-primary-300 group-hover:to-blue-300">
          {title || 'Untitled Position'}
        </h4>

        {/* Company */}
        {company && (
          <div className="flex items-center gap-2 text-gray-300 mb-3">
            <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
            </svg>
            <span className="text-sm truncate">{company}</span>
          </div>
        )}

        {/* Location */}
        {location && (
          <div className="flex items-center gap-2 text-gray-400 mb-3">
            <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 0115 0z" />
            </svg>
            <span className="text-sm truncate">{location}</span>
          </div>
        )}

        {/* Salary */}
        {salary && (
          <div className="flex items-center gap-2 text-emerald-400 mb-4">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium">{formatSalary(salary)}</span>
          </div>
        )}
      </div>

      {/* Actions Section: Optimize Resume + Apply Links */}
      <div className="relative mt-4 pt-4 border-t border-white/5 space-y-2">
        <button
          onClick={handleOptimizeClick}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-primary-300 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/30 hover:border-primary-500/50 transition-all duration-300"
        >
          <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.24a6 6 0 00-2.12 4.13m0 0H2.25m4.13 0a6 6 0 004.13-2.12" />
          </svg>
          Optimize Resume for this Job
        </button>

        {/* Apply Links — Multiple Platforms */}
        {applyLinks && applyLinks.length > 0 ? (
          <div className="flex flex-col gap-2 pt-1">
            {applyLinks.map((link, index) => (
              <a
                key={index}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 w-full justify-center px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r ${platformColors[link.icon] || 'from-primary-500/80 to-blue-600/80 hover:from-primary-500 hover:to-blue-600 hover:shadow-primary-500/20'} transition-all duration-300 hover:shadow-lg group/btn`}
              >
                <PlatformIcon icon={link.icon} />
                {link.platform}
                <svg className="w-3.5 h-3.5 ml-auto transition-transform duration-300 group-hover/btn:translate-x-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
            ))}
          </div>
        ) : url ? (
          /* Fallback: single Apply Now button */
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 w-full justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-primary-500/80 to-blue-600/80 hover:from-primary-500 hover:to-blue-600 transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/20 group/btn"
          >
            Apply Now
            <svg className="w-4 h-4 transition-transform duration-300 group-hover/btn:translate-x-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
          </a>
        ) : null}
      </div>
    </div>
  )
}

export default JobCard
