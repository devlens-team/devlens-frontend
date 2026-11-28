import type { AnalysisStatus } from '@/types/api'

export default function StatusBadge({ status }: { status: AnalysisStatus }) {
  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      {status === 'COMPLETED' ? 'Completed' : 'Failed'}
    </span>
  )
}
