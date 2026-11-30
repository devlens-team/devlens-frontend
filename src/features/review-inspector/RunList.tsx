import { useState, type ReactNode } from 'react'
import { formatDate, shortSha } from '@/features/analyses/format'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import { repoName } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

/** Gecmis gorunumunde once bu kadar analiz listelenir. */
const FIRST = 8

interface Props {
  overview: Overview
  selectedId: string | undefined
  onSelect: (id: string) => void
}

/** Inceleme secimi: her PR'in son sonucu ya da butun analizlerin gecmisi. */
export default function RunList({ overview, selectedId, onSelect }: Props) {
  const latest = overview.pullRequests.map((item) => ({
    run: item.latestCompleted ?? item.latest,
    runs: item.runs.length,
    newerFailed: item.newerRunFailed,
  }))
  const [choice, setChoice] = useState<'latest' | 'history' | null>(null)
  const [all, setAll] = useState(false)
  // Secili analiz son sonuclar arasinda degilse gecmis gosterilir.
  const outside = selectedId !== undefined && !latest.some((item) => item.run.id === selectedId)
  const mode = choice ?? (outside ? 'history' : 'latest')
  const selectedAt = overview.runs.findIndex((run) => run.id === selectedId)
  const history = all ? overview.runs : overview.runs.slice(0, Math.max(FIRST, selectedAt + 1))

  return (
    <div className="runs">
      <div className="inspector-switch" role="group" aria-label="Which reviews to list">
        <button type="button" aria-pressed={mode === 'latest'} onClick={() => setChoice('latest')}>
          Latest
        </button>
        <button
          type="button"
          aria-pressed={mode === 'history'}
          onClick={() => setChoice('history')}
        >
          History
        </button>
      </div>
      <p className="runs-hint">
        {mode === 'latest'
          ? 'Newest result of each pull request'
          : `${plural(overview.runs.length, 'analysis run')}, newest first`}
      </p>

      <ul>
        {mode === 'latest'
          ? latest.map(({ run, runs, newerFailed }) => (
              <li key={run.id}>
                <Row run={run} selected={run.id === selectedId} onSelect={onSelect}>
                  {plural(runs, 'run')}
                  {newerFailed && <em>, a newer run failed</em>}
                </Row>
              </li>
            ))
          : history.map((run) => (
              <li key={run.id}>
                <Row run={run} selected={run.id === selectedId} onSelect={onSelect} />
              </li>
            ))}
      </ul>
      {mode === 'history' && overview.runs.length > history.length && (
        <button type="button" className="runs-more" onClick={() => setAll(true)}>
          Show all {overview.runs.length} runs
        </button>
      )}
    </div>
  )
}

function Row({
  run,
  selected,
  onSelect,
  children,
}: {
  run: AnalysisSummary
  selected: boolean
  onSelect: (id: string) => void
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      className="run-row"
      data-status={run.status}
      aria-current={selected || undefined}
      onClick={() => onSelect(run.id)}
    >
      <b>#{run.prNumber}</b>
      <span className="run-row-repo">{repoName(run.repo)}</span>
      <span className="run-row-result">
        {run.status === 'FAILED'
          ? 'Failed'
          : run.findingCount === 0
            ? 'Clean'
            : plural(run.findingCount, 'finding')}
      </span>
      <code>{shortSha(run.headSha)}</code>
      <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
      {children && <small>{children}</small>}
    </button>
  )
}
