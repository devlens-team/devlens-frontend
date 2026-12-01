import { useState } from 'react'
import { Link } from 'react-router-dom'
import { shortSha } from '@/features/analyses/format'
import { statusText } from '@/features/analyses/status'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import { analysesHref, repoName } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

/** Once bu kadar PR listelenir; kalani istenince acilir. */
const FIRST = 4

interface Props {
  overview: Overview
  repo: string | null
  selectedId: string | undefined
  onSelect: (id: string) => void
}

/** Son incelemeler: her PR'in son sonucu. Gecmisten secilen analiz ayrica gosterilir. */
export default function RunList({ overview, repo, selectedId, onSelect }: Props) {
  const [all, setAll] = useState(false)
  const latest = overview.pullRequests.map((item) => ({
    run: item.latestCompleted ?? item.latest,
    newerFailed: item.newerRunFailed,
    newerRunning: item.latestCompleted !== null && item.latest.status === 'RUNNING',
    earlier: false,
  }))
  const shown = all ? latest : latest.slice(0, FIRST)
  const selected = overview.runs.find((run) => run.id === selectedId)
  // Grafikten ya da baglantidan secilen eski analiz listede yoksa en uste eklenir.
  const rows =
    selected && !shown.some((item) => item.run.id === selected.id)
      ? [{ run: selected, newerFailed: false, newerRunning: false, earlier: true }, ...shown]
      : shown

  return (
    <div className="card rw-list">
      <h3>Recent reviews</h3>
      <ul>
        {rows.map(({ run, newerFailed, newerRunning, earlier }) => (
          <li key={run.id}>
            <button
              type="button"
              className="run-row"
              aria-current={run.id === selectedId || undefined}
              onClick={() => onSelect(run.id)}
            >
              <b>PR #{run.prNumber}</b>
              <Result run={run} />
              <span>
                {repoName(run.repo)} · {statusText(run.status)}
              </span>
              {run.prTitle && <span className="run-row-title">{run.prTitle}</span>}
              {earlier && <small>Earlier run {shortSha(run.headSha)}</small>}
              {newerFailed && <small data-tone="warning">A newer run failed</small>}
              {newerRunning && <small>A newer run is in progress</small>}
            </button>
          </li>
        ))}
      </ul>
      <footer>
        {latest.length > shown.length && (
          <button type="button" className="runs-more" onClick={() => setAll(true)}>
            Show {plural(latest.length - shown.length, 'more', 'more')}
          </button>
        )}
        <Link className="ds-link" to={repo ? analysesHref(repo) : '/app/analyses'}>
          View all reviews
        </Link>
      </footer>
    </div>
  )
}

/** Analizin sonucu sozle: bekleniyor, sonuc yok, temiz ya da bulgu sayisi. */
function Result({ run }: { run: AnalysisSummary }) {
  const state =
    run.status === 'RUNNING'
      ? 'running'
      : run.status === 'FAILED'
        ? 'failed'
        : run.findingCount === 0
          ? 'clean'
          : ('findings' as const)
  return (
    <span className="run-row-result" data-result={state}>
      {state === 'running'
        ? 'In progress'
        : state === 'failed'
          ? 'No result'
          : state === 'clean'
            ? 'Clean'
            : plural(run.findingCount, 'finding')}
    </span>
  )
}
