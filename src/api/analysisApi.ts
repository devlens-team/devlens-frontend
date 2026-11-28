import { apiClient } from '@/lib/apiClient'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

export async function listAnalyses(signal?: AbortSignal): Promise<AnalysisSummary[]> {
  const { data } = await apiClient.get<AnalysisSummary[]>('/analyses', { signal })
  return data
}

export async function getAnalysis(id: string, signal?: AbortSignal): Promise<AnalysisDetail> {
  const { data } = await apiClient.get<AnalysisDetail>(`/analyses/${encodeURIComponent(id)}`, {
    signal,
  })
  return data
}
