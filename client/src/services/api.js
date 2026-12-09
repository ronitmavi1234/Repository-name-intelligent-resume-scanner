import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 60000,
})

export const uploadResume = async (file) => {
  const formData = new FormData()
  formData.append('resume', file)

  const response = await api.post('/upload-resume', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })

  return response.data
}

export const fetchJobs = async (skills) => {
  const skillsParam = Array.isArray(skills) ? skills.join(',') : skills
  const response = await api.get('/jobs', {
    params: { skills: skillsParam },
  })

  return response.data
}

export const fetchRankings = async () => {
  const response = await api.get('/rankings')
  return response.data
}

export const optimizeResumeApi = async (payload) => {
  let response
  if (payload instanceof FormData) {
    response = await api.post('/resume/optimize-for-job', payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  } else {
    response = await api.post('/resume/optimize-for-job', payload)
  }
  return response.data
}

// Heatmap APIs
export const fetchHeatmapApi = async (payload) => {
  const response = await api.post('/heatmap', payload)
  return response.data
}

export const fetchHeatmapByResumeIdApi = async (resumeId) => {
  const response = await api.get(`/heatmap/${encodeURIComponent(resumeId)}`)
  return response.data
}

// Career Roadmap APIs
export const generateRoadmapApi = async (payload) => {
  const response = await api.post('/roadmap/generate', payload)
  return response.data
}

export const fetchRoadmapByIdApi = async (roadmapId) => {
  const response = await api.get(`/roadmap/${encodeURIComponent(roadmapId)}`)
  return response.data
}

export const fetchRoadmapByResumeIdApi = async (resumeId) => {
  const response = await api.get(`/roadmap/by-resume/${encodeURIComponent(resumeId)}`)
  return response.data
}

export const updateRoadmapProgressApi = async (roadmapId, payload) => {
  const response = await api.patch(`/roadmap/${encodeURIComponent(roadmapId)}/progress`, payload)
  return response.data
}

// Module 1: Intelligent Skills & YouTube Learning APIs
export const recommendSkillsApi = async (payload) => {
  const response = await api.post('/skills/recommend', payload)
  return response.data
}

export const fetchYoutubeTutorialsApi = async (skill, level = 'beginner') => {
  const response = await api.get('/skills/youtube', {
    params: { skill, level },
  })
  return response.data
}

export const fetchSkillLearningProgressApi = async (resumeId = 'default') => {
  const response = await api.get('/skills/learning-progress', {
    params: { resumeId },
  })
  return response.data
}

export const updateSkillLearningProgressApi = async (payload) => {
  const response = await api.post('/skills/learning-progress', payload)
  return response.data
}

// Module 2: Dynamic Emerging Roles APIs
export const fetchEmergingRolesApi = async (params = {}) => {
  const response = await api.get('/career/emerging-roles', { params })
  return response.data
}

export const analyzeEmergingRolesApi = async (payload) => {
  const response = await api.post('/career/role-analysis', payload)
  return response.data
}

// Module 3 & 7: Live Job Portal, Matching, Saved Jobs & Application Tracker APIs
export const searchJobsPortalApi = async (params = {}) => {
  const response = await api.get('/jobs/search', { params })
  return response.data
}

export const fetchRecommendedJobsApi = async (params = {}) => {
  const response = await api.get('/jobs/recommended', { params })
  return response.data
}

export const fetchJobDetailApi = async (jobId) => {
  const response = await api.get(`/jobs/${encodeURIComponent(jobId)}`)
  return response.data
}

export const matchJobsApi = async (payload) => {
  const response = await api.post('/jobs/match', payload)
  return response.data
}

export const fetchSavedJobsApi = async (resumeId = null) => {
  const response = await api.get('/jobs/saved', {
    params: resumeId ? { resumeId } : {},
  })
  return response.data
}

export const saveJobApi = async (job, resumeId = null) => {
  const response = await api.post('/jobs/saved', { job, resumeId })
  return response.data
}

export const removeSavedJobApi = async (jobId, resumeId = null) => {
  const response = await api.delete(`/jobs/saved/${encodeURIComponent(jobId)}`, {
    params: resumeId ? { resumeId } : {},
  })
  return response.data
}

export const fetchApplicationsApi = async (resumeId = null) => {
  const response = await api.get('/applications', {
    params: resumeId ? { resumeId } : {},
  })
  return response.data
}

export const upsertApplicationApi = async (payload) => {
  const response = await api.post('/applications', payload)
  return response.data
}

export const updateApplicationApi = async (id, payload) => {
  const response = await api.patch(`/applications/${encodeURIComponent(id)}`, payload)
  return response.data
}

export const deleteApplicationApi = async (id, resumeId = null) => {
  const response = await api.delete(`/applications/${encodeURIComponent(id)}`, {
    params: resumeId ? { resumeId } : {},
  })
  return response.data
}

export const fetchProviderStatusApi = async () => {
  const response = await api.get('/system/providers')
  return response.data
}

export default api
