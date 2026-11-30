import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import Hint from '@/features/shell/Hint'
import { analysesHref, repoName } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

/** Once bu kadar kayit listelenir; kalani istenince acilir. */
const LATEST_FIRST = 4
const HISTORY_FIRST = 5

interface Props {
  overview: Overview
  repo: string | null
  selectedId: string | undefined
  onSelect: (id: string) => void
}

/** Inceleme secimi: her PR'in son sonucu ya da butun analizlerin gecmisi. */
export default function RunList({ overview, repo, selectedId, onSelect }: Props) {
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
  const first = mode === 'latest' ? LATEST_FIRST : HISTORY_FIRST
  const rows =
    mode === 'latest' ? latest : overview.runs.map((run) => ({ run, runs: 0, newerFailed: false }))
  const selectedAt = rows.findIndex((item) => item.run.id === selectedId)
  const shown = all ? rows : rows.slice(0, Math.max(first, selectedAt + 1))

  return (
    <div className="rw-list">
      <header className="rw-bar">
        <h3>
          Recent reviews
          <Hint about="review status">
            Latest shows the newest result of each pull request; History shows every run. Completed
            means the analysis finished, clean means it reported no findings. Neither proves the
            code is safe.
          </Hint>
        </h3>
        <div className="ds-seg" role="group" aria-label="Which reviews to list">
          <button
            type="button"
            aria-pressed={mode === 'latest'}
            onClick={() => {
              setChoice('latest')
              setAll(false)
            }}
          >
            Latest
          </button>
          <button
            type="button"
            aria-pressed={mode === 'history'}
            onClick={() => {
              setChoice('history')
              setAll(false)
            }}
          >
            History
          </button>
        </div>
      </header>

      <ul data-mode={mode}>
        {shown.map(({ run, runs, newerFailed }) => (
          <li key={run.id}>
            <button
              type="button"
              className="run-row"
              data-status={run.status}
              aria-current={run.id === selectedId || undefined}
              onClick={() => onSelect(run.id)}
            >
              <b>PR #{run.prNumber}</b>
              <Result run={run} />
              <span className="run-row-repo">
                <span>{repoName(run.repo)}</span>
                <code>{shortSha(run.headSha)}</code>
              </span>
              <span className="run-row-state">
                <RunState status={run.status} />
                <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
              </span>
              {mode === 'latest' && (
                <small>
                  {newerFailed ? (
                    <em>A newer run failed</em>
                  ) : runs > 1 ? (
                    `Newest result of ${runs} runs`
                  ) : (
                    'Only run'
                  )}
                </small>
              )}
            </button>
          </li>
        ))}
      </ul>

      <footer>
        {rows.length > shown.length && (
          <button type="button" className="runs-more" onClick={() => setAll(true)}>
            Show {plural(rows.length - shown.length, 'more', 'more')}
          </button>
        )}
        <Link className="ds-link" to={repo ? analysesHref(repo) : '/app/analyses'}>
          View all reviews
        </Link>
      </footer>
    </div>
  )
}

/** Analizin sonucu sozle: sonuc yok, temiz ya da bulgu sayisi. Durum alt satirda yazar. */
function Result({ run }: { run: AnalysisSummary }) {
  const state =
    run.status === 'FAILED' ? 'failed' : run.findingCount === 0 ? 'clean' : ('findings' as const)
  return (
    <span className="run-row-result" data-result={state}>
      {state === 'failed'
        ? 'No result'
        : state === 'clean'
          ? 'Clean'
          : plural(run.findingCount, 'finding')}
    </span>
  )
}
