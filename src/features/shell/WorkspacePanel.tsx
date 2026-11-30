import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { CrossIcon, ExternalIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState, RunTrace } from '@/features/analyses/marks'
import { plural } from '@/features/overview/model'
import { API_TEXT, isActive, NAV } from '@/features/shell/navigation'
import { analysesHref, groupByRepo, repoName, type ApiState } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

interface Props {
  runs: AnalysisSummary[]
  pathname: string
  api: { state: ApiState; checkedAt: Date | null }
  onClose: () => void
}

/** Yandan acilan panel: depo kisayollari, son analizler, API durumu; dar ekranda gezinme. */
export default function WorkspacePanel({ runs, pathname, api, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const repos = groupByRepo(runs)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="panel-dialog"
      aria-labelledby="panel-title"
      onClose={onClose}
      onClick={(event) => {
        // Perdeye ya da bir baglantiya tiklamak paneli kapatir.
        const target = event.target as HTMLElement
        if (target === event.currentTarget || target.closest('a')) onClose()
      }}
    >
      <div className="panel-sheet">
        <header>
          <h2 id="panel-title">Workspace</h2>
          <button type="button" className="bar-button" aria-label="Close" onClick={onClose}>
            <CrossIcon />
          </button>
        </header>

        <nav className="panel-nav" aria-label="Screens">
          <ul>
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} aria-current={isActive(item, pathname) ? 'page' : undefined}>
                  {item.label}
                  {item.planned && <small>Planned</small>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="panel-repos">
          <h3 id="panel-repos">Repositories</h3>
          {repos.length === 0 && <p>No repository has been reviewed yet.</p>}
          <ul className="panel-repos">
            {repos.map((item) => (
              <li key={item.repo}>
                <Link to={analysesHref(item.repo)}>
                  <b>{repoName(item.repo)}</b>
                  <span>{plural(item.reviews, 'run')}</span>
                  <RunTrace
                    runs={runs.filter((run) => run.repo === item.repo).toReversed()}
                    limit={10}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {runs.length > 0 && (
          <section aria-labelledby="panel-recent">
            <h3 id="panel-recent">Recent runs</h3>
            <ul className="panel-recent">
              {runs.slice(0, 5).map((run) => (
                <li key={run.id}>
                  <Link to={`/app/analyses/${run.id}`}>
                    <b>
                      #{run.prNumber} <code>{shortSha(run.headSha)}</code>
                    </b>
                    <RunState status={run.status} />
                    <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer>
          <p className="api-state" data-state={api.state}>
            {API_TEXT[api.state]}
            {api.checkedAt && (
              <small>
                checked{' '}
                {api.checkedAt.toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </small>
            )}
          </p>
          <Link to="/">
            <ExternalIcon />
            Back to website
          </Link>
        </footer>
      </div>
    </dialog>
  )
}
