import { useState } from 'react'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { runLabel } from '@/features/analyses/metrics'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import { repoName } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

/** Grafikte en yeni bu kadar analiz cizilir. */
const BARS = 24

type Measure = 'findings' | 'duration'

/** Eksen tavani ve araliklari: en fazla uc aralik, yuvarlak adimlar. */
function scaleOf(most: number) {
  const step = [1, 2, 5, 10, 20, 30, 60, 100, 200, 300, 600].find((size) => most / size <= 3)
  const size = step ?? Math.ceil(most / 3)
  const top = Math.max(1, Math.ceil(most / size)) * size
  return { top, lines: Array.from({ length: top / size + 1 }, (_, index) => index * size) }
}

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
  const amountOf = (run: AnalysisSummary) =>
    run.status !== 'COMPLETED'
      ? null
      : measure === 'findings'
        ? run.findingCount
        : secondsOf(run.id)
  const { top, lines } = scaleOf(Math.max(1, ...runs.map((run) => amountOf(run) ?? 0)))
  const median = measure === 'duration' ? (overview.timing?.median ?? null) : null
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  /** Sutunda ne var: tamamlanan, temiz, suren, basarisiz ya da suresi okunmamis. */
  const markOf = (run: AnalysisSummary) =>
    run.status === 'RUNNING'
      ? 'running'
      : run.status === 'FAILED'
        ? 'failed'
        : measure === 'duration'
          ? secondsOf(run.id) === null
            ? 'unread'
            : 'value'
          : run.findingCount === 0
            ? 'clean'
            : 'value'
  const present = new Set(runs.map(markOf))
  const dense = runs.length > 12

  // Gun adi gunun ilk sutununa yazilir; sik grafikte birbirine cok yakin olanlar atlanir.
  const days = new Map<number, string>()
  let last = -Infinity
  runs.forEach((run, index) => {
    const name = day(run.createdAt)
    if (index > 0 && day(runs[index - 1].createdAt) === name) return
    if (dense && index - last < 3) return
    days.set(index, name)
    last = index
  })

  return (
    <section className="card activity" aria-labelledby="activity-title">
      <header>
        <div>
          <h2 id="activity-title">Review activity</h2>
          <p>
            {measure === 'findings' ? 'Findings' : 'Seconds'} in each analysis run, oldest first.
            Select a bar to read it.
          </p>
        </div>
        <select
          className="activity-select"
          aria-label="Bar height shows"
          value={measure}
          onChange={(event) => setMeasure(event.target.value as Measure)}
        >
          <option value="findings">Findings</option>
          <option value="duration">Duration</option>
        </select>
      </header>

      <div className="plot" data-dense={dense || undefined}>
        <div className="plot-grid" aria-hidden="true">
          {lines.map((line) => (
            <span key={line} style={{ bottom: `${(line / top) * 100}%` }}>
              <small>
                {line}
                {measure === 'duration' && line === top ? ' s' : ''}
              </small>
            </span>
          ))}
          {median !== null && (
            <span className="plot-median" style={{ bottom: `${(median / top) * 100}%` }} />
          )}
        </div>

        <ol onPointerLeave={() => setHover(null)}>
          {runs.map((run, index) => {
            const amount = amountOf(run)
            const mark = markOf(run)
            const seconds = secondsOf(run.id)
            const height = mark === 'value' ? `${((amount ?? 0) / top) * 100}%` : undefined
            return (
              <li key={run.id} data-side={index >= runs.length / 2 ? 'left' : undefined}>
                <button
                  type="button"
                  aria-current={run.id === selectedId || undefined}
                  aria-label={`Inspect ${runLabel(run)}, pull request ${run.prNumber}`}
                  data-mark={mark}
                  data-counted={counted.has(run.id) || undefined}
                  onPointerEnter={() => setHover(run.id)}
                  onFocus={() => setHover(run.id)}
                  onBlur={() => setHover(null)}
                  onClick={() => onSelect(run.id)}
                >
                  <span style={{ height }} />
                </button>
                <small>#{run.prNumber}</small>
                <em>{days.get(index)}</em>

                {hover === run.id && (
                  <div className="plot-tip" aria-hidden="true">
                    <p>
                      <b>
                        {repoName(run.repo)} #{run.prNumber}
                      </b>
                      <code>{shortSha(run.headSha)}</code>
                    </p>
                    <strong>
                      {run.status === 'RUNNING'
                        ? 'Running'
                        : run.status === 'FAILED'
                          ? 'Failed'
                          : run.findingCount === 0
                            ? 'Clean'
                            : plural(run.findingCount, 'finding')}
                      {seconds !== null && <span>{formatSeconds(seconds)}</span>}
                    </strong>
                    <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>
      <ul className="activity-key">
        <li data-key="counted">Latest result</li>
        <li data-key="earlier">Earlier run</li>
        {present.has('clean') && <li data-key="clean">Clean</li>}
        {present.has('running') && <li data-key="running">Running</li>}
        {present.has('failed') && <li data-key="failed">Failed</li>}
        {present.has('unread') && <li data-key="unread">Not read</li>}
        {median !== null && <li data-key="median">Median</li>}
      </ul>
    </section>
  )
}
