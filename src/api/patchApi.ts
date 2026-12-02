import { isAxiosError } from 'axios'
import { apiClient } from '@/lib/apiClient'
import type { Patch } from '@/types/repair'

const findingPath = (findingId: string) => `/findings/${encodeURIComponent(findingId)}/patch`

/** Bulgunun en yeni duzeltmesi; hic istenmediyse null. */
export async function getLatestPatch(
  findingId: string,
  signal?: AbortSignal,
): Promise<Patch | null> {
  try {
    const { data } = await apiClient.get<Patch>(findingPath(findingId), { signal })
    return data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

/** Uretimi baslatir; kayit RUNNING doner, sonuc getLatestPatch ile izlenir. */
export async function generatePatch(findingId: string): Promise<Patch> {
  const { data } = await apiClient.post<Patch>(findingPath(findingId))
  return data
}

/** Son 50 duzeltme, en yeni once. */
export async function listPatches(signal?: AbortSignal): Promise<Patch[]> {
  const { data } = await apiClient.get<Patch[]>('/patches', { signal })
  return data
}

/** Insan onayi: duzeltmeyi PR'a GitHub onerisi olarak yazar. */
export async function approvePatch(patchId: string): Promise<Patch> {
  const { data } = await apiClient.post<Patch>(`/patches/${encodeURIComponent(patchId)}/approve`)
  return data
}
