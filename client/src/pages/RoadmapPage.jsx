import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CareerRoadmap from '../components/CareerRoadmap'
import UploadBox from '../components/UploadBox'
import { uploadResume } from '../services/api'

function RoadmapPage() {
  const location = useLocation()
  const [rawData, setRawData] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let data = location.state?.analysisData
    if (!data) {
      const stored = localStorage.getItem('resume_analysis_data')
      if (stored) {
        try {
          data = JSON.parse(stored)
        } catch {
          data = null
        }
      }
    }
    if (data) {
      setRawData(data)
    }
  }, [location.state])

  const handleUpload = async (file) => {
    setUploading(true)
    setError('')
    try {
      const data = await uploadResume(file)
      localStorage.setItem('resume_analysis_data', JSON.stringify(data))
      setRawData(data)
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link to="/" className="hover:text-gray-300 transition-colors">Home</Link>
          <span>/</span>
          <Link to="/dashboard" className="hover:text-gray-300 transition-colors">Dashboard</Link>
          <span>/</span>
          <span className="text-gray-300">Career Roadmap</span>
        </div>

        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-semibold mb-3">
            Personalized AI Career Planning
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">
            AI-Powered <span className="gradient-text">Career Roadmap Generator</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1 max-w-2xl">
            Identify exact skill gaps against your target job role and follow a structured 5-phase learning timeline with persistent progress tracking.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
            {error}
          </div>
        )}

        {!rawData && (
          <div className="glass rounded-2xl p-6 mb-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-bold text-white">Optional: Upload Your Resume First for Personalized Skill Extraction</h2>
                <p className="text-xs text-gray-400">
                  Uploading a PDF or DOCX resume lets the roadmap automatically extract your existing skills, education, and experience. You can also generate a roadmap directly below.
                </p>
              </div>
            </div>
            <UploadBox onUploadComplete={handleUpload} />
            {uploading && <p className="text-center text-sm text-primary-300 mt-3">Analyzing resume...</p>}
          </div>
        )}

        <CareerRoadmap analysisData={rawData} />
      </div>
    </div>
  )
}

export default RoadmapPage
