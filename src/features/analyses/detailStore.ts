/*
 * Analiz ayrintilarinin tek deposu. Biten bir analizin bulgulari degismez; bu yuzden:
 * - ayni ayrinti ikinci kez istenmez,
 * - yoldaki istek paylasilir; ekran degisince iptal edilip bastan baslatilmaz,
 * - ayni anda en fazla birkac istek gider, once istenen once gider.
 */

import { getAnalysis } from '@/api/analysisApi'
import type { AnalysisDetail } from '@/types/api'

const PARALLEL = 4

/**
 * GitHub yorumu analiz kaydedildikten sonra yazilir. Bu kadar yeni ve henuz yorum adresi olmayan
 * bir kayit, yenilemede tekrar okunur.
 */
const SETTLE_MS = 15 * 60 * 1000

const cache = new Map<string, AnalysisDetail>()
const inFlight = new Map<string, Promise<AnalysisDetail>>()
const waiting: (() => void)[] = []
let running = 0

function next() {
  while (running < PARALLEL && waiting.length > 0) waiting.shift()!()
}

export function cachedDetail(id: string): AnalysisDetail | undefined {
  return cache.get(id)
}

/** Basarisiz istek saklanmaz; sonraki cagri yeniden dener. */
export function loadDetail(id: string): Promise<AnalysisDetail> {
  const cached = cache.get(id)
  if (cached) return Promise.resolve(cached)
  const pending = inFlight.get(id)
  if (pending) return pending

  const request = new Promise<AnalysisDetail>((resolve, reject) => {
    waiting.push(() => {
      running += 1
      getAnalysis(id)
        .then((detail) => {
          cache.set(id, detail)
          resolve(detail)
        }, reject)
        .finally(() => {
          running -= 1
          inFlight.delete(id)
          next()
        })
    })
  })
  inFlight.set(id, request)
  next()
  return request
}

/** Yenilemede: sonradan degisebilecek kayitlar depodan cikarilir. */
export function forgetUnsettled(now = Date.now()) {
  for (const [id, detail] of cache) {
    const recent = now - Date.parse(detail.createdAt) < SETTLE_MS
    const awaitingComment = recent && detail.status === 'COMPLETED' && detail.reviewUrl === null
    if (detail.status === 'RUNNING' || awaitingComment) cache.delete(id)
  }
}
