import art from '@/assets/metric.webp'
import { formatSeconds } from '@/features/analyses/format'
import { runLabel } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import type { Changes } from '@/features/review-inspector/selection'
import Hint from '@/features/shell/Hint'

/** Bir derece icin en fazla bu kadar ayri parca cizilir; sayi her zaman yazilir. */
const PIECES = 12
/** PR izinde en yeni bu kadar analiz, tamamlanma cizgisinde en fazla bu kadar parca. */
const TRACE = 7
const SEGMENTS = 30

interface Props {
  overview: Overview
  onInspect: (changes: Changes) => void
  onSelect: (id: string) => void
}

/** Temel olculer tek yuzeyde: bulgular, analizler, tamamlanma orani ve sure. */
export default function MetricStrip({ overview, onInspect, onSelect }: Props) {
  const { totals, severity, findings, details, pullRequests, runs, timing } = overview
  const reviewed = totals.pullRequests - totals.withoutResult
  const present = SEVERITIES.filter((level) => severity[level] > 0)
  const absent = SEVERITIES.filter((level) => severity[level] === 0)
  const rate = totals.runs ? Math.round((totals.completed / totals.runs) * 100) : 0
  const durations = runs
    .flatMap((run) => {
      const latency = run.status === 'COMPLETED' ? details.get(run.id)?.latencyMs : null
      return latency === null || latency === undefined ? [] : [{ run, seconds: latency / 1000 }]
    })
    .slice(0, 12)
  const span = timing ? timing.slowest - timing.fastest : 0
  const place = (seconds: number) =>
    timing && span > 0 ? ((seconds - timing.fastest) / span) * 100 : 50

  return (
    <section className="metrics ds-panel" aria-label="Key figures">
      <div className="metric metric-findings">
        <img src={art} alt="" />
        <h2>
          Findings in latest completed reviews
          <Hint about="latest findings">
            Counts the findings of the newest completed run of each pull request. It is not a live
            security status.
          </Hint>
        </h2>
        <p className="metric-value">
          {totals.latestFindings}
          <span>across {plural(reviewed, 'pull request')}</span>
        </p>

        {present.length > 0 ? (
          <div className="severity-track" role="group" aria-label="Inspect findings by severity">
            {present.map((level) => (
              <button
                key={level}
                type="button"
                data-severity={level}
                style={{ flexGrow: severity[level] }}
                onClick={() =>
                  onInspect({
                    scope: 'latest',
                    severity: level,
                    category: null,
                    finding: null,
                    tab: null,
                  })
                }
              >
                <i aria-hidden="true">
                  {Array.from({ length: Math.min(severity[level], PIECES) }, (_, index) => (
                    <b key={index} />
                  ))}
                </i>
                <span>
                  {severity[level]} {SEVERITY_LABEL[level]}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="metric-empty">
            {details.pending ? 'Reading severity…' : 'No findings in the latest completed runs.'}
          </p>
        )}

        <p className="metric-foot">
          {findings.length < totals.latestFindings && !details.pending
            ? `Severity read for ${findings.length} of ${totals.latestFindings}. `
            : present.length > 0 && absent.length > 0
              ? `No ${absent.map((level) => level).join(' or ')} findings. `
              : ''}
          {totals.allFindings} in all completed runs, reruns included.
        </p>
      </div>

      <div className="metric">
        <h2>
          Analysis runs
          <Hint about="pull requests and runs">
            A pull request can be analysed more than once. Each analysis is a run.
          </Hint>
        </h2>
        <p className="metric-value">{totals.runs}</p>
        <p className="metric-note">on {plural(totals.pullRequests, 'pull request')}</p>
        {/* Her PR'in analiz izi: eskiden yeniye, her dugum bir analiz. */}
        <ul className="pr-traces">
          {pullRequests.slice(0, 2).map((item) => (
            <li key={item.key}>
              <span>#{item.prNumber}</span>
              {item.runs.slice(-TRACE).map((run) => (
                <button
                  key={run.id}
                  type="button"
                  data-status={run.status}
                  title={runLabel(run)}
                  aria-label={`Inspect ${runLabel(run)}, pull request ${run.prNumber}`}
                  onClick={() => onSelect(run.id)}
                />
              ))}
            </li>
          ))}
          {pullRequests.length > 2 && (
            <li className="pr-traces-more">+{pullRequests.length - 2} more pull requests</li>
          )}
        </ul>
      </div>

      <div className="metric">
        <h2>
          Completion rate
          <Hint about="completion rate">
            The share of runs that finished. It says nothing about whether the code is safe or a fix
            was validated.
          </Hint>
        </h2>
        <p className="metric-value">
          {rate}
          <small>%</small>
        </p>
        <p className="metric-note">
          {totals.completed} of {totals.runs} runs completed
        </p>
        <div className="completion-meter" aria-hidden="true">
          {runs.length <= SEGMENTS ? (
            runs.toReversed().map((run) => <i key={run.id} data-status={run.status} />)
          ) : (
            <>
              <i data-status="COMPLETED" style={{ flexGrow: totals.completed }} />
              <i data-status="FAILED" style={{ flexGrow: totals.failed }} />
            </>
          )}
        </div>
        <p className="metric-key">
          {totals.failed === 0 ? 'None failed' : `${totals.failed} failed`}
        </p>
      </div>

      <div className="metric">
        <h2>
          Median duration
          <Hint about="duration">
            Half of the completed runs finished faster than this. Read from the newest completed
            runs.
          </Hint>
        </h2>
        <p className="metric-value">
          {timing ? (
            timing.median < 1 ? (
              '<1'
            ) : (
              Math.round(timing.median)
            )
          ) : (
            <span className="metric-missing">{details.pending ? '…' : '–'}</span>
          )}
          {timing && <small>s</small>}
        </p>
        <p className="metric-note">
          {timing ? plural(timing.runs, 'completed run') : 'No duration read'}
        </p>
        {timing && (
          <>
            {/* Her nokta bir analiz; dik cizgi ortanca. */}
            <div className="duration-strip" aria-hidden="true">
              {durations.map(({ run, seconds }) => (
                <i key={run.id} style={{ left: `${place(seconds)}%` }} />
              ))}
              <b style={{ left: `${place(timing.median)}%` }} />
            </div>
            <p className="metric-key">
              <span>{formatSeconds(timing.fastest)}</span>
              <span>{formatSeconds(timing.slowest)}</span>
            </p>
          </>
        )}
      </div>
    </section>
  )
}
