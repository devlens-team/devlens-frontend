import { SeverityMark } from '@/features/analyses/marks'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Finding } from '@/types/api'

interface Props {
  finding: Finding
  current: boolean
  /** Birden cok PR'in bulgulari listelenirken hangi PR oldugu yazilir. */
  prNumber?: number
  onSelect: () => void
}

/** Bulgu listelerinin ortak satiri: derece, kategori ve konum. */
export default function FindingRow({ finding, current, prNumber, onSelect }: Props) {
  const name = finding.file.slice(finding.file.lastIndexOf('/') + 1)

  return (
    <button
      type="button"
      className="finding-row"
      data-severity={finding.severity}
      aria-current={current || undefined}
      // Modelin basligi uzerine gelince; secilince ayrintida okunur.
      title={finding.title}
      onClick={onSelect}
    >
      <span className="finding-row-rank">
        <SeverityMark severity={finding.severity} />
        {SEVERITY_LABEL[finding.severity]}
      </span>
      {prNumber !== undefined && <em>PR #{prNumber}</em>}
      <span className="finding-row-title">{categoryName(finding.category)}</span>
      <code>
        {name}:{finding.lineStart}
      </code>
    </button>
  )
}
