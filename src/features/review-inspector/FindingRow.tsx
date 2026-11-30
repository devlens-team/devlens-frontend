import { Link } from 'react-router-dom'
import { SeverityMark } from '@/features/analyses/marks'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Finding } from '@/types/api'

interface Props {
  finding: Finding
  current?: boolean
  /** Birden cok PR'in bulgulari listelenirken hangi PR oldugu yazilir. */
  prNumber?: number
  /** Verilirse satir bir baglantidir; verilmezse secim dugmesi. */
  to?: string
  onSelect?: () => void
}

/** Bulgu listelerinin ortak satiri: derece, kategori ve konum. */
export default function FindingRow({ finding, current = false, prNumber, to, onSelect }: Props) {
  const name = finding.file.slice(finding.file.lastIndexOf('/') + 1)
  const content = (
    <>
      <span className="finding-row-rank">
        <SeverityMark severity={finding.severity} />
        {SEVERITY_LABEL[finding.severity]}
      </span>
      {prNumber !== undefined && <em>PR #{prNumber}</em>}
      <span className="finding-row-title">{categoryName(finding.category)}</span>
      <code>
        {name}:{finding.lineStart}
      </code>
    </>
  )
  const shared = {
    className: 'finding-row',
    'data-severity': finding.severity,
    // Modelin basligi uzerine gelince; ayrintida okunur.
    title: finding.title,
  }

  if (to) {
    return (
      <Link {...shared} to={to}>
        {content}
      </Link>
    )
  }
  return (
    <button {...shared} type="button" aria-current={current || undefined} onClick={onSelect}>
      {content}
    </button>
  )
}
