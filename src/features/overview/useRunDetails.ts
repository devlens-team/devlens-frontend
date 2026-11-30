import { useEffect, useState } from 'react'
import { cachedDetail, loadDetail } from '@/features/analyses/detailStore'

/** Reviews tablosu onem derecesi ve sure icin en fazla bu kadar ayrinti ister. */
export const DETAIL_LIMIT = 24

/**
 * Verilen analizlerin ayrintilari. Istekler depoda paylasilir; her yanit geldikce ekran guncellenir.
 * Basarisiz olanlar attempt artinca yeniden denenir.
 */
export function useRunDetails(ids: string[], attempt: number) {
  const key = ids.join(',')
  const [, setArrived] = useState(0)
  const [failures, setFailures] = useState<{ attempt: number; ids: string[] }>({
    attempt,
    ids: [],
  })

  useEffect(() => {
    let current = true
    for (const id of key.split(',')) {
      if (!id || cachedDetail(id)) continue
      loadDetail(id).then(
        () => current && setArrived((count) => count + 1),
        () =>
          current &&
          setFailures((previous) => {
            const kept = previous.attempt === attempt ? previous.ids : []
            return { attempt, ids: kept.includes(id) ? kept : [...kept, id] }
          }),
      )
    }
    return () => {
      current = false
    }
  }, [key, attempt])

  const failed = failures.attempt === attempt ? failures.ids : []
  return {
    get: cachedDetail,
    failed: (id: string) => failed.includes(id),
    pending: ids.some((id) => !cachedDetail(id) && !failed.includes(id)),
  }
}
