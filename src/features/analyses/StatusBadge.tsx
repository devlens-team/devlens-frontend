import { CheckIcon, CrossIcon } from '@/components/icons'
import type { AnalysisStatus } from '@/types/api'

export default function StatusBadge({ status }: { status: AnalysisStatus }) {
  return (
    <span className="badge" data-status={status}>
      {status === 'COMPLETED' ? <CheckIcon /> : <CrossIcon />}
      {status === 'COMPLETED' ? 'Completed' : 'Failed'}
    </span>
  )
}
