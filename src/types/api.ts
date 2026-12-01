export interface PingResponse {
  service: string
  status: 'UP' | 'DOWN'
  timestamp: string
}

export type AnalysisStatus = 'RUNNING' | 'COMPLETED' | 'FAILED'

export type Severity = 'low' | 'medium' | 'high' | 'critical'

/** GET /analyses */
export interface AnalysisSummary {
  id: string
  repo: string
  prNumber: number
  headSha: string
  status: AnalysisStatus
  findingCount: number
  createdAt: string
}

export interface Finding {
  id: string
  file: string
  lineStart: number
  lineEnd: number
  category: string
  severity: Severity
  title: string
  explanation: string
  evidence: string
  confidence: number
}

export interface SkippedFile {
  path: string
  reason: string
}

/** GET /analyses/{id}. model ve kullanim alanlari yalnizca COMPLETED, hata alanlari FAILED iken dolu. */
export interface AnalysisDetail {
  id: string
  repo: string
  prNumber: number
  headSha: string
  status: AnalysisStatus
  provider: string
  promptVersion: string
  model: string | null
  inputTokens: number | null
  outputTokens: number | null
  latencyMs: number | null
  errorCode: string | null
  errorMessage: string | null
  createdAt: string
  /** PR'a yazilan incelemenin adresi; yorum yazilmadiysa null. */
  reviewUrl: string | null
  findings: Finding[]
  skippedFiles: SkippedFile[]
}

/** Backend'in GlobalExceptionHandler'i ProblemDetail (RFC 9457) dondurur. */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: Record<string, string>
}
