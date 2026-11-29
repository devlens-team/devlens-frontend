import { AlertIcon } from '@/components/icons'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Severity } from '@/types/api'

export default function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className="badge" data-severity={severity}>
      <AlertIcon />
      {SEVERITY_LABEL[severity]}
    </span>
  )
}
