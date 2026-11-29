import { formatLines } from '@/features/analyses/format'
import SeverityBadge from '@/features/analyses/SeverityBadge'
import type { Finding } from '@/types/api'

/** Bulgu metinleri LLM'den gelir: yalnizca duz metin olarak basilir, HTML olarak yorumlanmaz. */
export default function FindingCard({ finding }: { finding: Finding }) {
  return (
    <article className="finding" data-severity={finding.severity}>
      <div className="finding-tags">
        <SeverityBadge severity={finding.severity} />
        <span>{finding.category.replaceAll('_', ' ')}</span>
        <span>{Math.round(finding.confidence * 100)}% confidence</span>
      </div>
      <h3>{finding.title}</h3>
      <p className="finding-location">
        <code>{finding.file}</code>, {formatLines(finding.lineStart, finding.lineEnd)}
      </p>
      <p className="finding-explanation">{finding.explanation}</p>
      {/* Yatay kaydirilan kod klavye ile de kaydirilabilsin. */}
      <pre tabIndex={0} role="group" aria-label="Code evidence">
        <code>{finding.evidence}</code>
      </pre>
    </article>
  )
}
