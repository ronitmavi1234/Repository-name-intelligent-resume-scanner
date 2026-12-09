import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ResumeHeatmap from '../components/ResumeHeatmap'
import UploadBox from '../components/UploadBox'
import { fetchHeatmapApi, uploadResume } from '../services/api'

function HeatmapPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [rawData, setRawData] = useState(null)
  const [heatmap, setHeatmap] = useState(null)
  const [loading, setLoading] = useState(false)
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
      if (data.heatmap) {
        setHeatmap(data.heatmap)
      } else {
        loadHeatmap(data)
      }
    }
  }, [location.state])

  const loadHeatmap = async (data) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchHeatmapApi({
        resumeId: data?.resumeId,
        analysis: data?.analysis || data,
      })
      if (res?.success && res.heatmap) {
        setHeatmap(res.heatmap)
        const updated = { ...data, heatmap: res.heatmap }
        setRawData(updated)
        localStorage.setItem('resume_analysis_data', JSON.stringify(updated))
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load resume heatmap.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (file) => {
    setUploading(true)
    setError('')
    try {
      const data = await uploadResume(file)
      localStorage.setItem('resume_analysis_data', JSON.stringify(data))
      setRawData(data)
      setHeatmap(data.heatmap || null)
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
          <span className="text-gray-300">Resume Heatmap</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-semibold mb-3">
              AI Section-Wise Resume Intelligence
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-white">
              Interactive <span className="gradient-text">Resume Heatmap</span>
            </h1>
            <p className="text-gray-400 text-sm mt-1 max-w-2xl">
              Inspect quality scores across all 11 resume sections, pinpoint missing components, and review targeted AI rewrite recommendations.
            </p>
          </div>
          {rawData && (
            <button
              onClick={() => navigate('/roadmap', { state: { analysisData: rawData } })}
              className="btn-primary text-sm whitespace-nowrap"
            >
              Open Career Roadmap →
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
            {error}
          </div>
        )}

        {!rawData ? (
          <div className="glass rounded-2xl p-8 max-w-3xl mx-auto text-center space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Upload Your Resume to Generate Heatmap</h2>
              <p className="text-sm text-gray-400">
                Upload a PDF or DOCX resume once — your ATS score, Resume Heatmap, and Career Roadmap will all reuse the extracted content.
              </p>
            </div>
            <UploadBox onUploadComplete={handleUpload} />
            {uploading && <p className="text-sm text-primary-300">Analyzing resume and building heatmap...</p>}
          </div>
        ) : (
          <ResumeHeatmap
            heatmap={heatmap}
            loading={loading}
            onRefresh={() => loadHeatmap(rawData)}
            onOpenRoadmap={() => navigate('/roadmap', { state: { analysisData: rawData } })}
          />
        )}
      </div>
    </div>
  )
}

export default HeatmapPage
