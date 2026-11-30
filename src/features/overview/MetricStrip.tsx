import { formatSeconds } from '@/features/analyses/format'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import Hint from '@/features/shell/Hint'

/**
 * Temel olculer dogrudan zeminde durur, ince cizgilerle ayrilir. Bulgu sayisi ve derece dagilimi
 * yandaki gostergededir; burada tekrar edilmez.
 */
export default function MetricStrip({ overview }: { overview: Overview }) {
  const { totals, timing, details } = overview
  const reviewed = totals.pullRequests - totals.withoutResult
  const reruns = totals.runs - totals.pullRequests
  const rate = totals.runs ? Math.round((totals.completed / totals.runs) * 100) : 0

  return (
    <section className="figures" aria-label="Key figures">
      <div className="figure">
        <h2>
          Pull requests reviewed
          <Hint about="reviewed pull requests">
            Pull requests with at least one completed analysis run.
          </Hint>
        </h2>
        <p className="figure-value">{reviewed}</p>
        <p className="figure-note">
          {totals.withoutResult === 0
            ? 'All analysed pull requests'
            : `${totals.withoutResult} without a completed run`}
        </p>
      </div>

      <div className="figure">
        <h2>
          Analysis runs
          <Hint about="pull requests and runs">
            A pull request can be analysed more than once. Each analysis is a run.
          </Hint>
        </h2>
        <p className="figure-value">{totals.runs}</p>
        <p className="figure-note">{reruns === 0 ? 'No reruns' : plural(reruns, 'rerun')}</p>
      </div>

      <div className="figure">
        <h2>
          Completion rate
          <Hint about="completion rate">
            The share of runs that finished. It says nothing about whether the code is safe or a fix
            was validated.
          </Hint>
        </h2>
        <p className="figure-value">
          {rate}
          <small>%</small>
        </p>
        <p className="figure-note">
          {totals.completed} completed
          {totals.failed > 0 && <em>, {totals.failed} failed</em>}
        </p>
      </div>

      <div className="figure">
        <h2>
          Median duration
          <Hint about="duration">
            Half of the completed runs finished faster than this. Read from the newest completed
            runs.
          </Hint>
        </h2>
        <p className="figure-value">
          {timing ? (timing.median < 1 ? '<1' : Math.round(timing.median)) : '–'}
          {timing && <small>s</small>}
        </p>
        <p className="figure-note">
          {timing
            ? `${formatSeconds(timing.fastest)} to ${formatSeconds(timing.slowest)}`
            : details.pending
              ? 'Reading durations…'
              : 'No duration read'}
        </p>
      </div>
    </section>
  )
}
