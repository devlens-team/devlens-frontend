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

/**
 * PASSED: duzeltilmis kodda testler gecti. FAILED: en az bir test basarisiz ya da toplanamadi.
 * NO_TESTS: calistirilacak test yok. ERROR: sandbox hazirlanamadi.
 */
export type ValidationStatus = 'RUNNING' | 'PASSED' | 'FAILED' | 'NO_TESTS' | 'ERROR'

/** Backend'in dogrulama kaydi (devlens-backend ValidationView). */
export interface Validation {
  id: string
  patchId: string
  findingId: string
  analysisId: string
  repo: string
  prNumber: number
  file: string
  findingTitle: string
  severity: Severity
  sourceSha: string
  status: ValidationStatus
  /** requirements.txt bulundu ve kuruldu. */
  depsInstalled: boolean
  testsPassed: number | null
  testsFailed: number | null
  afterExit: number | null
  afterLog: string | null
  /** Yeni test duzeltilmemis kodda basarisiz oldu; yeni test yoksa null. */
  testCatchesBug: boolean | null
  beforeExit: number | null
  beforeLog: string | null
  errorCode: string | null
  errorMessage: string | null
  durationMs: number | null
  createdAt: string
  finishedAt: string | null
}
