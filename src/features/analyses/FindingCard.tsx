import { formatLines } from '@/features/analyses/format'
import type { Finding } from '@/types/api'

/** Bulgu metinleri LLM'den gelir: yalnizca duz metin olarak basilir, HTML olarak yorumlanmaz. */
export default function FindingCard({ finding }: { finding: Finding }) {
  return (
    <article className="finding">
      <div className="finding-tags">
        <span className={`badge badge-${finding.severity}`}>{finding.severity}</span>
        <span className="muted">{finding.category.replaceAll('_', ' ')}</span>
        <span className="muted">confidence {Math.round(finding.confidence * 100)}%</span>
      </div>
      <h3>{finding.title}</h3>
      <p className="location">
        <code>{finding.file}</code> · {formatLines(finding.lineStart, finding.lineEnd)}
      </p>
      <p className="explanation">{finding.explanation}</p>
      <pre>
        <code>{finding.evidence}</code>
      </pre>
    </article>
  )
}
