import { useState, useEffect } from 'react'
import {
  fetchApplicationsApi,
  upsertApplicationApi,
  updateApplicationApi,
  deleteApplicationApi,
  fetchSavedJobsApi,
  removeSavedJobApi,
} from '../services/api'

const APPLICATION_STATUSES = [
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
]

const STATUS_BADGE = {
  Saved: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  Applied: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  Assessment: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  Interview: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  Offer: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  Rejected: 'bg-red-500/20 text-red-300 border-red-500/30',
}

function ApplicationTracker({ resumeId = null, onOptimizeJob }) {
  const [applications, setApplications] = useState([])
  const [savedJobs, setSavedJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [newRole, setNewRole] = useState('')
  const [newCompany, setNewCompany] = useState('')
  const [newStatus, setNewStatus] = useState('Applied')
  const [newNotes, setNewNotes] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  useEffect(() => {
    loadData()
  }, [resumeId])

  const loadData = async () => {
    setLoading(true)
    try {
      const [appRes, savedRes] = await Promise.all([
        fetchApplicationsApi(resumeId),
        fetchSavedJobsApi(resumeId),
      ])
      if (appRes?.success) setApplications(appRes.applications || [])
      if (savedRes?.success) setSavedJobs(savedRes.savedJobs || [])
    } catch (err) {
      console.error('Failed to load tracker data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAddApplication = async (e) => {
    e.preventDefault()
    if (!newRole.trim() || !newCompany.trim()) return
    try {
      const res = await upsertApplicationApi({
        resumeId,
        role: newRole.trim(),
        company: newCompany.trim(),
        status: newStatus,
        notes: newNotes.trim(),
      })
      if (res?.success) {
        setApplications(res.applications || [])
        setNewRole('')
        setNewCompany('')
        setNewNotes('')
      }
    } catch (err) {
      console.error('Failed to add application:', err)
    }
  }

  const handleStatusChange = async (id, status) => {
    try {
      const res = await updateApplicationApi(id, { resumeId, status })
      if (res?.success) setApplications(res.applications || [])
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  const handleNotesBlur = async (id, notes) => {
    try {
      const res = await updateApplicationApi(id, { resumeId, notes })
      if (res?.success) setApplications(res.applications || [])
    } catch (err) {
      console.error('Failed to save notes:', err)
    }
  }

  const handleDeleteApp = async (id) => {
    try {
      const res = await deleteApplicationApi(id, resumeId)
      if (res?.success) setApplications(res.applications || [])
    } catch (err) {
      console.error('Failed to delete application:', err)
    }
  }

  const handleMoveSavedToTracker = async (job) => {
    try {
      const res = await upsertApplicationApi({
        resumeId,
        jobId: job.id,
        role: job.title,
        company: job.company,
        location: job.location,
        salary: job.salary,
        source: job.source,
        applyUrl: job.applyUrl,
        status: 'Applied',
      })
      if (res?.success) setApplications(res.applications || [])
    } catch (err) {
      console.error('Failed to track saved job:', err)
    }
  }

  const handleUnsaveJob = async (jobId) => {
    try {
      const res = await removeSavedJobApi(jobId, resumeId)
      if (res?.success) setSavedJobs(res.savedJobs || [])
    } catch (err) {
      console.error('Failed to unsave job:', err)
    }
  }

  const filteredApps = statusFilter === 'All'
    ? applications
    : applications.filter((a) => a.status === statusFilter)

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Saved Jobs Section */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-white">Saved Jobs ({savedJobs.length})</h3>
            <p className="text-xs text-gray-400">Bookmark live listings to optimize your resume or apply later</p>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-gray-400">Loading saved jobs...</p>
        ) : savedJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedJobs.map((job) => (
              <div key={job.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-primary-500/20 text-primary-300">
                      {job.source || 'Job'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUnsaveJob(job.id)}
                      className="text-xs text-gray-500 hover:text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                  <h4 className="text-sm font-bold text-white line-clamp-1">{job.title}</h4>
                  <p className="text-xs text-gray-300">{job.company}</p>
                  <p className="text-xs text-gray-400">{job.location}</p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  {job.applyUrl && (
                    <a
                      href={job.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-primary-500/20 hover:bg-primary-500/30 text-primary-200 text-xs font-semibold"
                    >
                      Apply ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleMoveSavedToTracker(job)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold"
                  >
                    + Track Applied
                  </button>
                  {onOptimizeJob && (
                    <button
                      type="button"
                      onClick={() => onOptimizeJob(job)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 text-xs font-medium"
                    >
                      Optimize
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">No saved jobs yet. Click &ldquo;Save Job&rdquo; on any job listing to bookmark it.</p>
        )}
      </div>

      {/* Application Tracker Section */}
      <div className="glass rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">Application Tracker ({applications.length})</h3>
            <p className="text-xs text-gray-400">
              Manage every application across Saved, Applied, Assessment, Interview, Offer, and Rejected
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...APPLICATION_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === st
                    ? 'bg-primary-500 text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Manual Add Form */}
        <form onSubmit={handleAddApplication} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/10">
          <input
            type="text"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="Role (e.g., AI Engineer)"
            className="sm:col-span-3 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white outline-none focus:border-primary-500/50"
          />
          <input
            type="text"
            value={newCompany}
            onChange={(e) => setNewCompany(e.target.value)}
            placeholder="Company"
            className="sm:col-span-3 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white outline-none focus:border-primary-500/50"
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-surface-200 border border-white/10 text-xs text-white outline-none"
          >
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st} className="bg-surface-200 text-white">
                {st}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Notes (referral, round date...)"
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white outline-none focus:border-primary-500/50"
          />
          <button type="submit" className="sm:col-span-2 btn-primary py-2 px-3 text-xs font-semibold">
            + Add Entry
          </button>
        </form>

        {/* Tracked Applications List */}
        {filteredApps.length > 0 ? (
          <div className="space-y-3">
            {filteredApps.map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-white">{app.role}</h4>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${STATUS_BADGE[app.status] || STATUS_BADGE.Saved}`}>
                      {app.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-300">
                    {app.company} {app.location ? `• ${app.location}` : ''} • Date: {app.applicationDate || 'Today'}
                  </p>
                  <input
                    type="text"
                    defaultValue={app.notes || ''}
                    onBlur={(e) => handleNotesBlur(app.id, e.target.value)}
                    placeholder="Add application notes (saved on blur)..."
                    className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/10 text-xs text-gray-300 outline-none focus:border-primary-500/40"
                  />
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-surface-200 border border-white/10 text-xs text-white outline-none"
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-surface-200 text-white">
                        {st}
                      </option>
                    ))}
                  </select>
                  {app.applyUrl && (
                    <a
                      href={app.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-blue-300"
                    >
                      Link ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteApp(app.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs text-red-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            No applications tracked yet. Add one above or click &ldquo;Save Job&rdquo; / &ldquo;Apply Now&rdquo; on any job card.
          </p>
        )}
      </div>
    </div>
  )
}

export default ApplicationTracker
