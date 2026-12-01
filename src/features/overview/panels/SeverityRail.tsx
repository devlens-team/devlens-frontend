import { useState } from 'react'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import type { Changes } from '@/features/review-inspector/selection'
import type { Severity } from '@/types/api'

const RADIUS = 48
const LENGTH = 2 * Math.PI * RADIUS
/** Dilimler arasindaki bosluk, cevre birimiyle. */
const GAP = 3

/** Son sonuclardaki bulgularin derece dagilimi: halka ve secilebilir liste. */
export default function SeverityRail({
  overview,
  active,
  onInspect,
}: {
  overview: Overview
  /** Calisma alaninda su an suzulen derece. */
  active: Severity | null
  onInspect: (changes: Changes) => void
}) {
  const { totals, severity, findings, details } = overview
  const [hover, setHover] = useState<Severity | null>(null)
  const focus = hover ?? active
  const reviewed = totals.pullRequests - totals.withoutResult
  const present = SEVERITIES.filter((level) => severity[level] > 0)
  const sum = present.reduce((total, level) => total + severity[level], 0)
  const slices = present.map((level, index) => {
    const before = present.slice(0, index).reduce((total, item) => total + severity[item], 0)
    return {
      level,
      from: (before / sum) * LENGTH,
      size: (severity[level] / sum) * LENGTH - (present.length > 1 ? GAP : 0),
    }
  })
  const unread = totals.latestFindings - findings.length

  const inspect = (level: Severity) =>
    onInspect({ scope: 'latest', severity: level, category: null, finding: null, tab: null })

  return (
    <section className="card rail" aria-labelledby="rail-title">
      <header>
        <h2 id="rail-title">Severity distribution</h2>
        <p>Latest review of {plural(reviewed, 'pull request')}. Select a level to read it.</p>
      </header>

      <div className="rail-body">
        <div className="donut" data-focus={focus ?? undefined}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="donut-track" cx="60" cy="60" r={RADIUS} />
            {slices.map(({ level, from, size }) => (
              <circle
                key={level}
                cx="60"
                cy="60"
                r={RADIUS}
                data-severity={level}
                data-lit={focus === level || undefined}
                strokeDasharray={`${Math.max(1, size)} ${LENGTH}`}
                strokeDashoffset={-from}
                transform="rotate(-90 60 60)"
              />
            ))}
          </svg>
          <p>
            <strong>{focus ? severity[focus] : totals.latestFindings}</strong>
            <span>{focus ? SEVERITY_LABEL[focus].toLowerCase() : 'findings'}</span>
          </p>
        </div>

        <ul aria-label="Findings by severity">
          {SEVERITIES.map((level) => (
            <li key={level}>
              <button
                type="button"
                data-severity={level}
                disabled={severity[level] === 0}
                aria-pressed={active === level}
                onClick={() => inspect(level)}
                onPointerEnter={() => severity[level] > 0 && setHover(level)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(level)}
                onBlur={() => setHover(null)}
              >
                <i aria-hidden="true" />
                <span>{SEVERITY_LABEL[level]}</span>
                <b>{severity[level]}</b>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {unread > 0 && (
        <p className="card-note">
          {details.pending
            ? 'Reading severity…'
            : `Severity read for ${findings.length} of ${totals.latestFindings}.`}
        </p>
      )}
    </section>
  )
}
