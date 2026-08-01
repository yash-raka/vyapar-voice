import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://ai-powered-voice-billing-system.onrender.com/api',
  headers: { 'Content-Type': 'application/json' },
})

// Auto-attach JWT token from localStorage
client.interceptors.request.use(config => {
  const token = localStorage.getItem('vb_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401/403 globally — redirect to login
client.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      localStorage.removeItem('vb_token')
      localStorage.removeItem('vb_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default client
