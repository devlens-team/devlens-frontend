import axios, { isCancel } from 'axios'

/** Oturum gerektiren bir istek reddedildiginde pencerede yayinlanir. */
export const UNAUTHORIZED_EVENT = 'devlens:unauthorized'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    // Ekran degisince iptal edilen istek hata degildir; konsola yazilmaz.
    if (import.meta.env.DEV && !isCancel(error)) {
      console.error('[api]', error?.response?.status, error?.message)
    }
    return Promise.reject(error)
  },
)
