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
    response = await api.post('/optimize-resume', payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  } else {
    response = await api.post('/optimize-resume', payload)
  }
  return response.data
}

export default api

