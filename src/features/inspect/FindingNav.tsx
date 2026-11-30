import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react'
import { formatLines } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Finding, Severity } from '@/types/api'

interface Props {
  /** Butun bulgular, en ciddiden en hafife. */
  findings: Finding[]
  /** Secili derece filtresinden gecenler. */
  shown: Finding[]
  filter: Severity | null
  selectedId: string
  onFilter: (severity: Severity | null) => void
  onSelect: (id: string) => void
}

/** Bulgular arasinda gezinme. Aciklamalar burada tekrar edilmez. */
export default function FindingNav({
  findings,
  shown,
  filter,
  selectedId,
  onFilter,
  onSelect,
}: Props) {
  const counts = countBySeverity(findings)
  const list = useRef<HTMLUListElement>(null)
  const [glide, setGlide] = useState({ top: 0, height: 0 })

  // Secim yuzeyi ogeler arasinda kayar.
  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const place = () => {
      const current = element.querySelector<HTMLElement>('[aria-current]')
      if (current) setGlide({ top: current.offsetTop, height: current.offsetHeight })
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(element)
    current()?.scrollIntoView({ block: 'nearest' })
    function current() {
      return element!.querySelector<HTMLElement>('[aria-current]')
    }
    return () => observer.disconnect()
  }, [selectedId, filter])

  return (
    <nav className="finding-nav deck" aria-label="Findings">
      <header>
        <h2>Findings</h2>
        <b>{findings.length}</b>
      </header>

      <div className="finding-filter" role="group" aria-label="Filter by severity">
        <button type="button" aria-pressed={filter === null} onClick={() => onFilter(null)}>
          All
        </button>
        {SEVERITIES.filter((severity) => counts[severity] > 0).map((severity) => (
          <button
            key={severity}
            type="button"
            data-severity={severity}
            aria-pressed={filter === severity}
            onClick={() => onFilter(filter === severity ? null : severity)}
          >
            <SeverityMark severity={severity} />
            {counts[severity]}
            <span className="visually-hidden"> {SEVERITY_LABEL[severity]}</span>
          </button>
        ))}
      </div>

      <ul ref={list}>
        <li
          className="finding-glide"
          aria-hidden="true"
          style={
            {
              translate: `0 ${glide.top}px`,
              height: glide.height,
              '--severity': `var(--${shown.find((f) => f.id === selectedId)?.severity ?? 'low'})`,
            } as CSSProperties
          }
        />
        {shown.map((finding) => (
          <li key={finding.id}>
            <button
              type="button"
              data-severity={finding.severity}
              aria-current={finding.id === selectedId || undefined}
              onClick={() => onSelect(finding.id)}
            >
              <span className="finding-rank">
                <SeverityMark severity={finding.severity} />
                <b>{SEVERITY_LABEL[finding.severity]}</b>
                <span>{finding.category.replaceAll('_', ' ')}</span>
              </span>
              <span className="finding-title">{finding.title}</span>
              <code>
                {finding.file}, {formatLines(finding.lineStart, finding.lineEnd)}
              </code>
            </button>
          </li>
        ))}
      </ul>

      <p className="finding-keys">
        <kbd className="kbd">J</kbd> next <kbd className="kbd">K</kbd> previous
      </p>
    </nav>
  )
}
