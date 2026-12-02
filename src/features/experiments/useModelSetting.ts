import { isAxiosError } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { getModelSetting, selectModel, type ModelSetting } from '@/api/settingsApi'

const REJECTED: Record<number, string> = {
  422: 'The AI service does not offer this model.',
  503: 'The AI service could not be reached, so the choice was not saved.',
}

/** Secili model ve secenekler; secim degisince backend'e yazar. */
export function useModelSetting() {
  const [setting, setSetting] = useState<ModelSetting | null>(null)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getModelSetting(controller.signal).then(
      (value) => setSetting(value),
      () => {
        if (!controller.signal.aborted) setProblem('The model setting could not be read.')
      },
    )
    return () => controller.abort()
  }, [])

  const choose = useCallback((model: string | null) => {
    setSaving(true)
    setProblem(null)
    selectModel(model)
      .then(setSetting, (error) => {
        const status = isAxiosError(error) ? error.response?.status : undefined
        setProblem((status && REJECTED[status]) || 'The choice could not be saved. Try again.')
      })
      .finally(() => setSaving(false))
  }, [])

  return { setting, saving, problem, choose }
}
