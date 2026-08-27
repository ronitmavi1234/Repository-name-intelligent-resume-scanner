import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import UploadBox from '../components/UploadBox'
import Loader from '../components/Loader'
import { uploadResume } from '../services/api'

function Home({ onUploadComplete }) {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const handleUpload = async (file) => {
    setIsLoading(true)
    setUploadError('')

    try {
      const data = await uploadResume(file)
      if (onUploadComplete) {
        onUploadComplete(data)
      }
      navigate('/dashboard', { state: { analysisData: data } })
    } catch (error) {
      console.error('Upload failed:', error)
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Failed to analyze resume. Please try again.'
      setUploadError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const features = [
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
        </svg>
      ),
      title: 'Smart ATS Scoring',
      description:
        'Get an instant ATS compatibility score powered by AI. Understand exactly how your resume performs against applicant tracking systems.',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      ),
      title: 'Skill Gap Analysis',
      description:
        'Identify your key skills and discover which high-demand skills you should add to strengthen your profile and stand out.',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
        </svg>
      ),
      title: 'Job Matching',
      description:
        'Receive personalized job recommendations based on your skills and experience. Find roles that are the perfect fit for you.',
    },
  ]

  return (
    <>
      {isLoading && <Loader />}

      <div className="relative overflow-hidden">
        {/* Hero Section */}
        <section className="relative min-h-[80vh] flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 pt-12 pb-16">
          {/* Animated background blobs */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-72 h-72 sm:w-96 sm:h-96 bg-primary-500/15 rounded-full blur-3xl animate-float" />
            <div
              className="absolute top-1/3 right-1/4 w-64 h-64 sm:w-80 sm:h-80 bg-blue-500/10 rounded-full blur-3xl animate-float"
              style={{ animationDelay: '2s' }}
            />
            <div
              className="absolute bottom-1/4 left-1/3 w-56 h-56 sm:w-72 sm:h-72 bg-purple-500/10 rounded-full blur-3xl animate-float"
              style={{ animationDelay: '4s' }}
            />
          </div>

          {/* Grid pattern overlay */}
          <div
            className="absolute inset-0 opacity-[0.015] pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }}
          />

          {/* Hero content */}
          <div className="relative z-10 max-w-4xl mx-auto text-center mb-12 animate-fade-in-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-medium mb-8">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
              Powered by AI
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold mb-6 tracking-tight">
              <span className="text-white">AI-Powered</span>
              <br />
              <span className="gradient-text animate-shimmer bg-gradient-to-r from-primary-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
                Resume Analyzer
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed text-balance">
              Upload your resume and get instant AI-powered insights, ATS scoring, and personalized job recommendations
            </p>
          </div>

          {/* Upload Box */}
          <div className="relative z-10 w-full animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <UploadBox onUploadComplete={handleUpload} />
          </div>

          {/* Upload error */}
          {uploadError && (
            <div className="relative z-10 w-full max-w-2xl mx-auto mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 animate-fade-in-up">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                <div>
                  <p className="text-red-400 text-sm font-medium">Upload Failed</p>
                  <p className="text-red-400/70 text-sm mt-1">{uploadError}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Features Section */}
        <section className="relative px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-6xl mx-auto">
            {/* Section header */}
            <div className="text-center mb-12 animate-fade-in-up">
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                Everything you need to{' '}
                <span className="gradient-text">land your dream job</span>
              </h2>
              <p className="text-gray-400 max-w-xl mx-auto">
                Our AI analyzes your resume in seconds and provides actionable feedback to help you stand out.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger-children">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="glass rounded-2xl p-6 sm:p-8 group hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-500/5 transition-all duration-500 relative overflow-hidden"
                >
                  {/* Hover gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" />

                  <div className="relative">
                    {/* Icon */}
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-blue-500/20 flex items-center justify-center text-primary-400 mb-5 group-hover:scale-110 transition-transform duration-500">
                      {feature.icon}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-primary-100 transition-colors duration-300">
                      {feature.title}
                    </h3>

                    {/* Description */}
                    <p className="text-gray-400 text-sm leading-relaxed group-hover:text-gray-300 transition-colors duration-300">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

export default Home
