import { apiClient } from '@/lib/apiClient'

/** Analiz ve duzeltmede kullanilan model. selected null ise AI servisinin varsayilani kullanilir. */
export interface ModelSetting {
  selected: string | null
  defaultModel: string | null
  options: string[]
  /** Sahte modda secim etkisizdir. */
  fake: boolean
  updatedBy: string | null
  updatedAt: string | null
  /** Doluysa AI servisine ulasilamadi; options bos gelir. */
  error: string | null
}

export async function getModelSetting(signal?: AbortSignal): Promise<ModelSetting> {
  const { data } = await apiClient.get<ModelSetting>('/settings/model', { signal })
  return data
}

/** null: varsayilana don. */
export async function selectModel(model: string | null): Promise<ModelSetting> {
  const { data } = await apiClient.put<ModelSetting>('/settings/model', { model })
  return data
}
