import { useEffect, useState } from 'react'
import { getAnalysis } from '@/api/analysisApi'
import type { AnalysisDetail } from '@/types/api'

/** Tamamlanmis bir analizin bulgulari degismez; ayni ayrinti ikinci kez istenmez. */
const cache = new Map<string, AnalysisDetail>()

/** Ana sayfanin en fazla bu kadar ayrinti istegi yapmasina izin verilir. */
export const DETAIL_LIMIT = 6

export function useRunDetails(ids: string[], attempt: number) {
  const key = ids.join(',')
  const [result, setResult] = useState<{ key: string; attempt: number; failed: string[] }>()

  useEffect(() => {
    const controller = new AbortController()
    const failed: string[] = []
    const missing = key.split(',').filter((id) => id && !cache.has(id))
    Promise.all(
      missing.map((id) =>
        getAnalysis(id, controller.signal).then(
          (detail) => {
            cache.set(id, detail)
          },
          () => {
            failed.push(id)
          },
        ),
      ),
    ).then(() => {
      if (!controller.signal.aborted) setResult({ key, attempt, failed })
    })
    return () => controller.abort()
  }, [key, attempt])

  const failed = result && result.key === key && result.attempt === attempt ? result.failed : []
  return {
    get: (id: string) => cache.get(id),
    failed: (id: string) => failed.includes(id),
    pending: ids.some((id) => !cache.has(id) && !failed.includes(id)),
  }
}
