import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Finding } from '@/types/api'

/** Bulgularin onem derecesine gore dagilimi. Renge ek olarak sayi ve ad yazilir. */
export default function SeveritySpectrum({ findings }: { findings: Finding[] }) {
  const counts = SEVERITIES.map((severity) => ({
    severity,
    count: findings.filter((finding) => finding.severity === severity).length,
  })).filter((entry) => entry.count > 0)

  return (
    <div className="spectrum">
      <div className="spectrum-bar" aria-hidden="true">
        {counts.map(({ severity, count }) => (
          <span key={severity} data-severity={severity} style={{ flexGrow: count }} />
        ))}
      </div>
      <ul className="spectrum-legend" aria-label="Findings by severity">
        {counts.map(({ severity, count }) => (
          <li key={severity} data-severity={severity}>
            <strong>{count}</strong> {SEVERITY_LABEL[severity].toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  )
}
