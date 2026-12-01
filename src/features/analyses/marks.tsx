/* Butun ekranlarin ortak veri isaretleri: durum, onem derecesi ve analiz izi. */

import { Link } from 'react-router-dom'
import { countBySeverity, runLabel } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { statusText } from '@/features/analyses/status'
import type { AnalysisStatus, AnalysisSummary, Finding, Severity } from '@/types/api'

export function RunState({ status }: { status: AnalysisStatus }) {
  return (
    <span className="run-state" data-status={status}>
      {statusText(status)}
    </span>
  )
}

/** Dolu cubuk sayisi dereceyi soyler; yaninda her zaman adi yazilir. */
export function SeverityMark({ severity }: { severity: Severity }) {
  return (
    <span className="severity-bars" data-severity={severity} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

/** Onem derecesi dagilimi: orantili cizgi ve altinda adli sayilar. */
export function SeveritySplit({ findings }: { findings: Finding[] }) {
  return <SeverityCountSplit counts={countBySeverity(findings)} />
}

/** SeveritySplit'in hazir sayilarla calisan hali. */
export function SeverityCountSplit({ counts }: { counts: Record<Severity, number> }) {
  const present = SEVERITIES.filter((severity) => counts[severity] > 0)
  if (present.length === 0) return null

  return (
    <div className="split">
      <span className="split-bar" aria-hidden="true">
        {present.map((severity) => (
          <i key={severity} data-severity={severity} style={{ flexGrow: counts[severity] }} />
        ))}
      </span>
      <ul aria-label="Findings by severity">
        {present.map((severity) => (
          <li key={severity} data-severity={severity}>
            <SeverityMark severity={severity} />
            <b>{counts[severity]}</b> {SEVERITY_LABEL[severity].toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  )
}

interface TraceProps {
  /** Eskiden yeniye. */
  runs: AnalysisSummary[]
  currentId?: string
  /** Filtreyle eslesmeyenler soluk cizilir. */
  matches?: (run: AnalysisSummary) => boolean
  /** true: her dugum analizin ayrintisina baglanir. */
  linked?: boolean
  limit?: number
}

/** Bir PR'in analizleri, Review Streams'teki akisin kucuk hali. */
export function RunTrace({ runs, currentId, matches, linked = false, limit = 12 }: TraceProps) {
  const shown = runs.slice(-limit)
  const hidden = runs.length - shown.length

  return (
    <span className="trace">
      {hidden > 0 && <span className="trace-more">+{hidden}</span>}
      <span className="trace-line">
        {shown.map((run) => {
          const props = {
            className: 'trace-node',
            'data-status': run.status,
            'data-clean': (run.status === 'COMPLETED' && run.findingCount === 0) || undefined,
            'data-current': run.id === currentId || undefined,
            'data-dim': (matches && !matches(run)) || undefined,
            title: runLabel(run),
          }
          return linked ? (
            <Link
              key={run.id}
              {...props}
              to={`/app/analyses/${run.id}`}
              aria-label={runLabel(run)}
              aria-current={run.id === currentId ? 'page' : undefined}
            />
          ) : (
            <span key={run.id} {...props} aria-hidden="true" />
          )
        })}
      </span>
    </span>
  )
}
