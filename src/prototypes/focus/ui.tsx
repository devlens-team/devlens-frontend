/* Prototipin kucuk ortak parcalari: ikonlar, derece ve durum isaretleri. */

import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import type { AnalysisSummary, Severity } from '@/types/api'
import { runResult } from './data'

const PATHS = {
  file: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5ZM14 3v5h5',
  copy: 'M9 9h11v11H9zM15 5V4H4v11h1',
  check: 'm5 13 4 4L19 7',
  external: 'M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM20 20l-3.5-3.5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chevron: 'm6 9 6 6 6-6',
  repo: 'M6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM6 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM18 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM6 7v10M18 9a6 6 0 0 1-6 6H8',
}

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      className="glyph"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

export function SeverityName({ severity }: { severity: Severity }) {
  return (
    <span className="sev" data-severity={severity}>
      {SEVERITY_LABEL[severity]}
    </span>
  )
}

/** Bulgu basina bir isikli parca; derece sayilari altinda adiyla yazilir. */
export function Spectrum({ counts }: { counts: Record<Severity, number> }) {
  const present = SEVERITIES.filter((level) => counts[level] > 0)
  const total = present.reduce((sum, level) => sum + counts[level], 0)
  if (total === 0) return null
  return (
    <div className="spectrum">
      <span aria-hidden="true">
        {present.flatMap((level) =>
          total <= 24
            ? Array.from({ length: counts[level] }, (_, index) => (
                <i key={`${level}-${index}`} data-severity={level} />
              ))
            : [<i key={level} data-severity={level} style={{ flexGrow: counts[level] }} />],
        )}
      </span>
      <ul aria-label="Findings by severity">
        {SEVERITIES.map((level) => (
          <li key={level} data-severity={level} data-zero={counts[level] === 0 || undefined}>
            <b>{counts[level]}</b> {SEVERITY_LABEL[level].toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Bir PR'in analizleri, eskiden yeniye: her isaret bir analiz. */
export function History({
  runs,
  currentId,
}: {
  /** Eskiden yeniye. */
  runs: AnalysisSummary[]
  currentId?: string
}) {
  return (
    <span className="history">
      {runs.slice(-10).map((run) => (
        <a
          key={run.id}
          href={`#/review/${run.id}`}
          data-state={run.status === 'FAILED' ? 'failed' : run.findingCount ? 'findings' : 'clean'}
          aria-current={run.id === currentId ? 'page' : undefined}
          aria-label={`Run ${run.headSha.slice(0, 7)}: ${runResult(run)}`}
          title={`${run.headSha.slice(0, 7)}: ${runResult(run)}`}
        />
      ))}
    </span>
  )
}
