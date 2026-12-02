import { apiClient } from '@/lib/apiClient'

export interface InstalledRepository {
  fullName: string
  isPrivate: boolean
  htmlUrl: string | null
}

export interface Installations {
  /** false: backend GitHub App yerine token ile calisiyor; kurulum adresi yok. */
  appConfigured: boolean
  installUrl: string | null
  repositories: InstalledRepository[]
  /** Dolu ise GitHub'a ulasilamadi; liste bos gelir. */
  error: string | null
}

/** Backend'in kullandigi GitHub App'in kurulum adresi ve App'e izin verilmis repolar. */
export async function listInstallations(signal?: AbortSignal): Promise<Installations> {
  const { data } = await apiClient.get<Installations>('/github/installations', { signal })
  return data
}
