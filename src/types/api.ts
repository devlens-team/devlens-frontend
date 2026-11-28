export interface PingResponse {
  service: string
  status: 'UP' | 'DOWN'
  timestamp: string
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
