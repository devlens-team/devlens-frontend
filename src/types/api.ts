export interface PingResponse {
  service: string
  status: 'UP' | 'DOWN'
  timestamp: string
}

export type AnalysisStatus = 'RUNNING' | 'COMPLETED' | 'FAILED'

export type Severity = 'low' | 'medium' | 'high' | 'critical'

/** GET /auth/me. enabled false ise giris gerekmez. */
export interface Session {
  enabled: boolean
  authenticated: boolean
  login: string | null
  avatarUrl: string | null
}

/** GET /analyses */
export interface AnalysisSummary {
  id: string
  repo: string
  prNumber: number
  headSha: string
  status: AnalysisStatus
  findingCount: number
  createdAt: string
  /** PR bilgisi GitHub'dan alinamayan ve eski kayitlarda null. */
  prTitle: string | null
  prAuthor: string | null
  headBranch: string | null
  severityCounts: Record<Severity, number>
  categoryCounts: Record<string, number>
  model: string | null
  latencyMs: number | null
  errorCode: string | null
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
  prTitle: string | null
  prAuthor: string | null
  headBranch: string | null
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
