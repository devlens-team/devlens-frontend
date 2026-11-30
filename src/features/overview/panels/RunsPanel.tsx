import { Link } from 'react-router-dom'
import { describeFailure } from '@/features/analyses/failure'
import { shortSha } from '@/features/analyses/format'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'

/** Analiz sayisi, tamamlanma orani ve son basarisizligin nedeni. */
export default function RunsPanel({
  overview,
  onSelect,
}: {
  overview: Overview
  onSelect: (id: string) => void
}) {
  const { totals, lastFailed, details } = overview
  const failure = lastFailed ? details.get(lastFailed.id) : undefined

  return (
    <section className="tile tile-runs" aria-labelledby="tile-runs">
      <h2 id="tile-runs">Analysis runs</h2>
      <p className="figure">
        {totals.runs}
        <span>on {plural(totals.pullRequests, 'pull request')}</span>
      </p>

      <div className="split-meter" aria-hidden="true">
        {totals.completed > 0 && <i style={{ flexGrow: totals.completed }} />}
        {totals.failed > 0 && <i data-failed style={{ flexGrow: totals.failed }} />}
      </div>
      <dl>
        <div>
          <dt>Completed</dt>
          <dd>{totals.completed}</dd>
        </div>
        <div data-failed>
          <dt>Failed</dt>
          <dd>{totals.failed}</dd>
        </div>
      </dl>

      {lastFailed ? (
        <div className="tile-failure">
          <p>
            <b>
              Last failure, #{lastFailed.prNumber} <code>{shortSha(lastFailed.headSha)}</code>
            </b>
            {failure ? describeFailure(failure.errorCode) : 'Reading the reason…'}
          </p>
          <button type="button" onClick={() => onSelect(lastFailed.id)}>
            Inspect
          </button>
        </div>
      ) : (
        <p className="tile-note">No run in this list failed.</p>
      )}

      {totals.newerFailed > 0 && (
        <Link className="tile-warning" to="/app/analyses?filter=failed">
          {plural(totals.newerFailed, 'pull request has', 'pull requests have')} a newer run that
          failed
        </Link>
      )}
    </section>
  )
}
