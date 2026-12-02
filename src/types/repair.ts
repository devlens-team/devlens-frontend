/*
 * Backend'in duzeltme kaydi (devlens-backend PatchView). Duzenlemeler AI sozlesmesindeki
 * search/replace bloklaridir; backend her birinin dosyada tam bir kez eslestigini denetler.
 */

import type { Severity } from '@/types/api'

export interface PatchEdit {
  path: string
  /** Dosyada tam bir kez eslesen eski blok. */
  search: string
  replace: string
}

export interface PatchNewFile {
  path: string
  content: string
}

/** RUNNING: uretiliyor. NO_PATCH: model guvenli bir duzeltme onermedi ya da oneri koda uymadi. */
export type PatchStatus = 'RUNNING' | 'READY' | 'NO_PATCH' | 'FAILED'

export interface Patch {
  id: string
  findingId: string
  analysisId: string
  repo: string
  prNumber: number
  file: string
  findingTitle: string
  severity: Severity
  /** Duzeltmenin uretildigi commit. */
  sourceSha: string
  status: PatchStatus
  /** Ayni PR'in daha yeni bir commit'i analiz edildi; duzeltme eski koda ait. */
  stale: boolean
  reason: string | null
  explanation: string | null
  edits: PatchEdit[]
  newFiles: PatchNewFile[]
  model: string | null
  latencyMs: number | null
  errorCode: string | null
  errorMessage: string | null
  createdAt: string
  /** Onaylayip PR'a oneri olarak yazan kullanici; giris kapaliysa "local". */
  approvedBy: string | null
  approvedAt: string | null
  /** Onayla PR'a yazilan GitHub incelemesi. */
  reviewUrl: string | null
}
