import { Link } from 'react-router-dom'
import { ChevronIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { analysesHref, repoName } from '@/features/workspace/workspace'
import { plural, type PullRequestRuns } from './model'

const GROUPS = 3
const RUNS = 3

interface Props {
  pullRequests: PullRequestRuns[]
  multipleRepos: boolean
  activeId: string | null
  onActive: (id: string | null) => void
}

/*
 * Son analizler, ait olduklari PR altinda. Soldaki dikey hat ustteki akisin devamidir; satir ile
 * ustteki dugum karsilikli vurgulanir.
 */
export default function ReviewActivity({ pullRequests, multipleRepos, activeId, onActive }: Props) {
  return (
    <section className="deck activity" aria-labelledby="activity-title">
      <header className="deck-head">
        <h2 id="activity-title">Review activity</h2>
        <Link to="/app/analyses">
          All runs
          <ChevronIcon />
        </Link>
      </header>
      <table>
        <thead className="visually-hidden">
          <tr>
            <th scope="col">Commit</th>
            <th scope="col">Run</th>
            <th scope="col">Findings</th>
            <th scope="col">Reviewed</th>
          </tr>
        </thead>
        {pullRequests.slice(0, GROUPS).map((item) => {
          const newest = item.runs.toReversed()
          return (
            <tbody key={item.key}>
              <tr className="ledger-group">
                <th scope="rowgroup" colSpan={4}>
                  <b>#{item.prNumber}</b>
                  <span>
                    {multipleRepos ? repoName(item.repo) : 'Pull request'},{' '}
                    {plural(item.runs.length, 'run')}
                  </span>
                  {item.runs.length > RUNS && (
                    <Link
                      to={`${analysesHref(item.repo)}&q=${encodeURIComponent(`#${item.prNumber}`)}`}
                    >
                      {item.runs.length - RUNS} earlier
                    </Link>
                  )}
                </th>
              </tr>
              {newest.slice(0, RUNS).map((run, index) => {
                // Ayni commit daha once de analiz edildiyse bu bir tekrardir.
                const rerun = newest.slice(index + 1).some((older) => older.headSha === run.headSha)
                return (
                  <tr
                    key={run.id}
                    className="ledger-run"
                    data-status={run.status}
                    data-clean={(run.status === 'COMPLETED' && run.findingCount === 0) || undefined}
                    data-counted={item.latestCompleted?.id === run.id || undefined}
                    data-active={activeId === run.id || undefined}
                    onPointerEnter={() => onActive(run.id)}
                    onPointerLeave={() => onActive(null)}
                    onFocus={() => onActive(run.id)}
                    onBlur={() => onActive(null)}
                  >
                    <td>
                      <Link to={`/app/analyses/${run.id}`}>
                        <code>{shortSha(run.headSha)}</code>
                        <span className="visually-hidden">
                          , open this run of pull request {item.prNumber}
                        </span>
                      </Link>
                      {rerun && <small>rerun</small>}
                    </td>
                    <td>
                      <RunState status={run.status} />
                    </td>
                    <td className="ledger-count">
                      {run.status === 'FAILED' ? (
                        <span className="ledger-none">
                          –<span className="visually-hidden">no result</span>
                        </span>
                      ) : run.findingCount === 0 ? (
                        <span className="ledger-clean">Clean</span>
                      ) : (
                        <>
                          <b>{run.findingCount}</b>
                          <span> {run.findingCount === 1 ? 'finding' : 'findings'}</span>
                        </>
                      )}
                    </td>
                    <td className="ledger-time">
                      <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          )
        })}
      </table>
    </section>
  )
}
