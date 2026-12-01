import { apiClient } from '@/lib/apiClient'
import type { Session } from '@/types/api'

/** Girisi baslatan adres; tarayici buraya yonlendirilir. */
export const LOGIN_URL = `${apiClient.defaults.baseURL}/auth/login/github`

export async function getSession(signal?: AbortSignal): Promise<Session> {
  const { data } = await apiClient.get<Session>('/auth/me', { signal })
  return data
}

export async function logout(): Promise<void> {
  // CSRF basligini axios, backend'in yazdigi cerezden kendisi ekler.
  await apiClient.post('/auth/logout')
}
