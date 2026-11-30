import { Link } from 'react-router-dom'
import { ChevronIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { analysesHref, repoName } from '@/features/workspace/workspace'
import { plural, type PullRequestRuns } from './model'

const GROUPS = 3
const RUNS = 3

/** Son analizler, ait olduklari PR altinda; ayni PR'in tekrarlari ayri satirlardir. */
export default function ReviewActivity({
  pullRequests,
  multipleRepos,
}: {
  pullRequests: PullRequestRuns[]
  multipleRepos: boolean
}) {
  return (
    <section className="surface activity" aria-labelledby="activity-title">
      <header className="surface-head">
        <h2 id="activity-title">Review activity</h2>
        <Link to="/app/analyses">
          All runs
          <ChevronIcon />
        </Link>
      </header>
      <table>
        <thead>
          <tr>
            <th scope="col">Commit</th>
            <th scope="col">Run</th>
            <th scope="col" className="activity-count">
              Findings
            </th>
            <th scope="col">Reviewed</th>
          </tr>
        </thead>
        {pullRequests.slice(0, GROUPS).map((item) => {
          const newest = item.runs.toReversed()
          return (
            <tbody key={item.key}>
              <tr className="activity-group">
                <th scope="rowgroup" colSpan={4}>
                  <b>
                    {multipleRepos ? `${repoName(item.repo)} ` : 'Pull request '}#{item.prNumber}
                  </b>
                  <span>{plural(item.runs.length, 'run')}</span>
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
                  <tr key={run.id} className="activity-run">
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
                      <span className="run-state" data-status={run.status}>
                        {run.status === 'COMPLETED' ? 'Completed' : 'Failed'}
                      </span>
                    </td>
                    <td className="activity-count">
                      {run.status === 'FAILED' ? (
                        <span className="activity-none">
                          –<span className="visually-hidden">no result</span>
                        </span>
                      ) : run.findingCount === 0 ? (
                        <span className="activity-clean">Clean</span>
                      ) : (
                        run.findingCount
                      )}
                    </td>
                    <td className="activity-time">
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
