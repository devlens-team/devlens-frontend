import { apiClient } from '@/lib/apiClient'
import type { PingResponse } from '@/types/api'

export async function ping(): Promise<PingResponse> {
  const { data } = await apiClient.get<PingResponse>('/ping')
  return data
}
