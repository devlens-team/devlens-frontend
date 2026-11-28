import axios from 'axios'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
})

// Ileride JWT eklendiginde token burada header'a eklenebilir.
apiClient.interceptors.request.use((config) => config)

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (import.meta.env.DEV) {
      console.error('[api]', error?.response?.status, error?.message)
    }
    return Promise.reject(error)
  },
)
