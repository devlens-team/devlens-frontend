import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { runLabel } from '@/features/analyses/metrics'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import { repoName } from '@/features/workspace/workspace'

/** Grafikte en yeni bu kadar analiz cizilir. */
const BARS = 24

type Measure = 'findings' | 'duration'

/** Analizler zaman sirasinda: yukseklik bulgu sayisi ya da sure. Bir sutun inceleyicide acilir. */
export default function ActivityPanel({
  overview,
  selectedId,
  onSelect,
}: {
  overview: Overview
  selectedId: string | undefined
  onSelect: (id: string) => void
}) {
  const [measure, setMeasure] = useState<Measure>('findings')
  const [hover, setHover] = useState<string | null>(null)
  const runs = overview.runs.slice(0, BARS).toReversed()
  const counted = new Set(overview.latestRuns.map((run) => run.id))
  const secondsOf = (id: string) => {
    const latency = overview.details.get(id)?.latencyMs
    return latency === null || latency === undefined ? null : latency / 1000
  }
  const value = (id: string, findings: number) =>
    measure === 'findings' ? findings : secondsOf(id)
  const most = Math.max(1, ...runs.map((run) => value(run.id, run.findingCount) ?? 0))
  const shown =
    runs.find((run) => run.id === hover) ??
    runs.find((run) => run.id === selectedId) ??
    runs[runs.length - 1]
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  return (
    <section className="more-activity" aria-labelledby="more-activity">
      <header>
        <h3 id="more-activity">Review activity</h3>
        <div className="ds-seg" role="group" aria-label="Bar height shows">
          {(['findings', 'duration'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={measure === option}
              onClick={() => setMeasure(option)}
            >
              {option === 'findings' ? 'Findings' : 'Duration'}
            </button>
          ))}
        </div>
        <Link className="ds-link" to="/app/analyses?view=runs">
          All runs
        </Link>
      </header>

      {shown && (
        <p className="activity-readout">
          <b>
            {repoName(shown.repo)} #{shown.prNumber}
          </b>
          <code>{shortSha(shown.headSha)}</code>
          <span data-status={shown.status}>
            {shown.status === 'FAILED' ? 'Failed' : plural(shown.findingCount, 'finding')}
          </span>
          {secondsOf(shown.id) !== null && <span>{formatSeconds(secondsOf(shown.id)!)}</span>}
          <time dateTime={shown.createdAt}>{formatDate(shown.createdAt)}</time>
        </p>
      )}

      <ol
        className="activity-bars"
        data-dense={runs.length > 12 || undefined}
        onPointerLeave={() => setHover(null)}
      >
        {runs.map((run, index) => {
          const amount = value(run.id, run.findingCount)
          const failed = run.status === 'FAILED'
          // Sure yalnizca ayrintisi okunan analizlerde bilinir.
          const unread = measure === 'duration' && !failed && amount === null
          const newDay = index === 0 || day(runs[index - 1].createdAt) !== day(run.createdAt)
          return (
            <li key={run.id}>
              <button
                type="button"
                aria-current={run.id === selectedId || undefined}
                aria-label={`Inspect ${runLabel(run)}, pull request ${run.prNumber}`}
                data-status={run.status}
                data-counted={counted.has(run.id) || undefined}
                data-unread={unread || undefined}
                onPointerEnter={() => setHover(run.id)}
                onFocus={() => setHover(run.id)}
                onBlur={() => setHover(null)}
                onClick={() => onSelect(run.id)}
              >
                <span
                  style={
                    failed || unread
                      ? undefined
                      : { height: `${Math.max(6, ((amount ?? 0) / most) * 100)}%` }
                  }
                />
              </button>
              <small>#{run.prNumber}</small>
              <em>{newDay ? day(run.createdAt) : ''}</em>
            </li>
          )
        })}
      </ol>

      <ul className="activity-key">
        <li data-key="counted">Latest result of a pull request</li>
        <li data-key="completed">Earlier completed run</li>
        <li data-key="failed">Failed</li>
        {measure === 'duration' && <li data-key="unread">Duration not read</li>}
      </ul>
    </section>
  )
}
