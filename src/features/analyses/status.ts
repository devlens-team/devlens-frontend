import type { AnalysisStatus } from '@/types/api'

const STATUS_TEXT: Record<AnalysisStatus, string> = {
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
}

export function statusText(status: AnalysisStatus): string {
  return STATUS_TEXT[status]
}
