import { apiClient } from '@/lib/apiClient'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

export async function listAnalyses(signal?: AbortSignal): Promise<AnalysisSummary[]> {
  const { data } = await apiClient.get<AnalysisSummary[]>('/analyses', { signal })
  return data
}

/** PR'in guncel commit'ini yeniden analiz ettirir; baslayan analizin kimligi doner. */
export async function rerunAnalysis(id: string): Promise<string> {
  const { data } = await apiClient.post<{ id: string }>(`/analyses/${encodeURIComponent(id)}/rerun`)
  return data.id
}

export async function getAnalysis(id: string, signal?: AbortSignal): Promise<AnalysisDetail> {
  const { data } = await apiClient.get<AnalysisDetail>(`/analyses/${encodeURIComponent(id)}`, {
    signal,
  })
  return data
}
