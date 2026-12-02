import { isAxiosError } from 'axios'
import { apiClient } from '@/lib/apiClient'
import type { Validation } from '@/types/repair'

const patchPath = (patchId: string) => `/patches/${encodeURIComponent(patchId)}`

/** Duzeltmenin en yeni dogrulamasi; hic calistirilmadiysa null. */
export async function getLatestValidation(
  patchId: string,
  signal?: AbortSignal,
): Promise<Validation | null> {
  try {
    const { data } = await apiClient.get<Validation>(`${patchPath(patchId)}/validation`, { signal })
    return data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

/** Testleri baslatir; kayit RUNNING doner, sonuc getLatestValidation ile izlenir. */
export async function startValidation(patchId: string): Promise<Validation> {
  const { data } = await apiClient.post<Validation>(`${patchPath(patchId)}/validate`)
  return data
}

/** Son 50 dogrulama, en yeni once. */
export async function listValidations(signal?: AbortSignal): Promise<Validation[]> {
  const { data } = await apiClient.get<Validation[]>('/validations', { signal })
  return data
}
