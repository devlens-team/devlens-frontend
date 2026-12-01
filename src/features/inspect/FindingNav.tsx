import { useEffect, useRef } from 'react'
import { categoryName, countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import FindingRow from '@/features/review-inspector/FindingRow'
import type { InspectorParams } from '@/features/review-inspector/selection'
import type { Finding } from '@/types/api'

/** Suzgecler yalnizca bu sayidan fazla bulgu varsa ya da biri secili ise gorunur. */
const FILTER_FROM = 6

interface Props {
  /** Butun bulgular, en ciddiden en hafife. */
  findings: Finding[]
  /** Suzgecten gecenler. */
  shown: Finding[]
  selectedId: string | undefined
  params: InspectorParams
}

/** Bulgular arasinda gezinme. Aciklamalar burada tekrar edilmez. */
export default function FindingNav({ findings, shown, selectedId, params }: Props) {
  const counts = countBySeverity(findings)
  const categories = [...new Set(findings.map((finding) => finding.category))].toSorted()
  const filters =
    findings.length >= FILTER_FROM || params.severity !== null || params.category !== null
  const list = useRef<HTMLUListElement>(null)

  // Klavyeyle gezilirken secili satir gorunur kalir.
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  return (
    <nav className="card detail-list" aria-label="Findings">
      <h2>
        Findings (
        {shown.length === findings.length
          ? findings.length
          : `${shown.length} of ${findings.length}`}
        )
      </h2>

      {filters && (
        <div className="detail-filters">
          <select
            aria-label="Filter by severity"
            value={params.severity ?? ''}
            onChange={(event) => params.update({ severity: event.target.value, finding: null })}
          >
            <option value="">All severities</option>
            {SEVERITIES.filter((level) => counts[level] > 0).map((level) => (
              <option key={level} value={level}>
                {SEVERITY_LABEL[level]} ({counts[level]})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by category"
            value={params.category ?? ''}
            onChange={(event) => params.update({ category: event.target.value, finding: null })}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {categoryName(category)}
              </option>
            ))}
          </select>
        </div>
      )}

      <ul ref={list}>
        {shown.map((finding) => (
          <li key={finding.id}>
            <FindingRow
              finding={finding}
              current={finding.id === selectedId}
              onSelect={() => params.update({ finding: finding.id })}
            />
          </li>
        ))}
      </ul>

      {shown.length > 1 && (
        <p className="detail-keys">
          Keys: <kbd className="kbd">J</kbd> next, <kbd className="kbd">K</kbd> previous
        </p>
      )}
    </nav>
  )
}
