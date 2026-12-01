import { useState, type KeyboardEvent } from 'react'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, formatLines, formatSeconds, shortSha } from '@/features/analyses/format'
import { categoryName, countBySeverity } from '@/features/analyses/metrics'
import { plural } from '@/features/overview/model'
import { repoName } from '@/features/workspace/workspace'
import { derive, FAILURE_TITLE, kindOf, runResult, type Data } from './data'
import Stage from './Stage'
import { History, Icon, SeverityName, Spectrum } from './ui'

/** "Start here" listesinde en fazla bu kadar bulgu. */
const QUEUE = 4
const BARS = 20
const WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
]

export default function Overview({ data, repo }: { data: Data; repo: string }) {
  const { runs, pullRequests, totals, findings } = derive(data, repo)
  const [selectedId, setSelected] = useState<string | null>(null)
  const selected = findings.find((item) => item.finding.id === selectedId) ?? findings[0]
  const counts = countBySeverity(findings.map((item) => item.finding))
  const reviewed = totals.pullRequests - totals.withoutResult
  const position = selected ? findings.indexOf(selected) : -1
  // secili bulgu listenin disindaysa son satirin yerine gecer
  const queue =
    position >= QUEUE ? [...findings.slice(0, QUEUE - 1), selected] : findings.slice(0, QUEUE)

  function onKey(event: KeyboardEvent<HTMLOListElement>) {
    const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    const next = by ? findings[position + by] : undefined
    if (!next) return
    event.preventDefault()
    setSelected(next.finding.id)
    requestAnimationFrame(() => document.getElementById(`q-${next.finding.id}`)?.focus())
  }

  const count = findings.length
  const headline =
    reviewed === 0
      ? 'No completed review yet.'
      : count === 0
        ? 'The latest reviews report nothing.'
        : `${WORDS[count] ?? count} ${count === 1 ? 'finding needs' : 'findings need'} a closer look.`
  const lede =
    reviewed === 0
      ? 'A review appears here after the first analysis run finishes.'
      : count === 0
        ? `No findings in the latest review of ${plural(reviewed, 'pull request')}. This is not proof that the code is safe.`
        : `${counts.critical > 0 ? `${WORDS[counts.critical] ?? counts.critical} ${counts.critical === 1 ? 'is' : 'are'} critical. ` : ''}From the latest completed review of ${plural(reviewed, 'pull request')}.`

  return (
    <main className="overview">
      <div className="hero" data-empty={!selected || undefined}>
        <section className="verdict" aria-labelledby="verdict-title">
          <p className="context">
            {repo ||
              `${plural(new Set(runs.map((run) => run.repo)).size, 'repository', 'repositories')}`}
            {runs[0] && <span>Last run {formatDate(runs[0].createdAt)}</span>}
          </p>
          <h1 className="headline" id="verdict-title">
            {headline}
          </h1>
          <p className="lede">{lede}</p>
          <Spectrum counts={counts} />

          {queue.length > 0 && (
            <>
              <h2 id="queue-title">
                Start here
                {count > QUEUE && <span>{count - QUEUE} more in Reviews</span>}
              </h2>
              <ol className="queue" aria-labelledby="queue-title" onKeyDown={onKey}>
                {queue.map(({ finding, run }) => (
                  <li key={finding.id}>
                    <button
                      type="button"
                      id={`q-${finding.id}`}
                      data-severity={finding.severity}
                      aria-pressed={finding.id === selected?.finding.id}
                      onClick={() => setSelected(finding.id)}
                    >
                      <b>{categoryName(finding.category)}</b>
                      <SeverityName severity={finding.severity} />
                      <code>
                        {finding.file.slice(finding.file.lastIndexOf('/') + 1)}:{finding.lineStart}
                      </code>
                      <span>PR #{run.prNumber}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>

        {selected && (
          <Stage
            finding={selected.finding}
            run={selected.run}
            head={
              <header className="stage-head">
                <div>
                  <h2>{categoryName(selected.finding.category)}</h2>
                  <p>
                    <SeverityName severity={selected.finding.severity} />
                    <span>{kindOf(selected.finding.category)}</span>
                    <span>
                      {repoName(selected.run.repo)} #{selected.run.prNumber}
                    </span>
                    <span>{formatLines(selected.finding.lineStart, selected.finding.lineEnd)}</span>
                  </p>
                </div>
                <span>
                  {position + 1} of {count}
                </span>
              </header>
            }
          >
            <section className="why" aria-labelledby="why-title" key={selected.finding.id}>
              <h3 id="why-title">Why DevLens flagged it</h3>
              <p lang="tr">{selected.finding.explanation}</p>
            </section>
            <footer className="stage-foot">
              <a
                className="button primary"
                href={`#/review/${selected.run.id}?finding=${selected.finding.id}`}
              >
                Open finding
                <Icon name="arrow" />
              </a>
              <ol className="route" aria-label="From finding to fix">
                <li data-on>Understand</li>
                <li>Fix</li>
                <li>Verify</li>
                <li>Apply</li>
              </ol>
              <span className="route-note">Fix, verify and apply are planned</span>
            </footer>
          </Stage>
        )}
      </div>

      <div className="signals">
        <section className="pane" aria-labelledby="prs-title">
          <h2 id="prs-title">
            Pull requests
            <span>{reviewed} reviewed</span>
          </h2>
          <ul className="pr-list">
            {pullRequests.slice(0, 3).map((item) => (
              <li key={item.key}>
                <a href={`#/review/${(item.latestCompleted ?? item.latest).id}`}>
                  <b>#{item.prNumber}</b>
                  <span>{repoName(item.repo)}</span>
                  <strong
                    data-clean={item.latestCompleted?.findingCount === 0 || undefined}
                    data-none={!item.latestCompleted || undefined}
                  >
                    {item.latestCompleted ? runResult(item.latestCompleted) : 'No result'}
                  </strong>
                </a>
                <p>
                  <History runs={item.runs} />
                  <span>
                    {plural(item.runs.length, 'run')}
                    {item.newerRunFailed && <em>, a newer one failed</em>}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </section>

        <RunsChart data={data} runs={runs.slice(0, BARS).toReversed()} totals={totals} />
        <Failures data={data} runs={runs.filter((run) => run.status === 'FAILED')} />
      </div>
    </main>
  )
}

/** Analizler bitiyor mu ve ne kadar suruyor: analiz basina bir cubuk, basarisizlar dahil. */
function RunsChart({
  data,
  runs,
  totals,
}: {
  data: Data
  runs: ReturnType<typeof derive>['runs']
  totals: ReturnType<typeof derive>['totals']
}) {
  const seconds = (id: string) => {
    const latency = data.details.get(id)?.latencyMs
    return latency === null || latency === undefined ? null : latency / 1000
  }
  const known = runs
    .flatMap((run) => (run.status === 'COMPLETED' ? (seconds(run.id) ?? []) : []))
    .toSorted((a, b) => a - b)
  const middle = Math.floor(known.length / 2)
  const median = known.length
    ? known.length % 2
      ? known[middle]
      : (known[middle - 1] + known[middle]) / 2
    : null
  const top = Math.max(1, ...known)
  const newest = runs.findLast((run) => run.status === 'COMPLETED')
  const model = newest ? data.details.get(newest.id)?.model : null

  return (
    <section className="pane" aria-labelledby="runs-title">
      <h2 id="runs-title">
        Analysis runs
        <span>
          {totals.completed} of {totals.runs} finished
        </span>
      </h2>
      <p className="chart-lead">
        {median === null ? (
          'No duration yet'
        ) : (
          <>
            <strong>{formatSeconds(median)}</strong> median duration
          </>
        )}
      </p>
      <ol className="chart">
        {median !== null && (
          <li
            className="chart-median"
            aria-hidden="true"
            style={{ bottom: `calc(18px + ${(median / top) * 100}% * 0.72)` }}
          />
        )}
        {runs.map((run) => {
          const value = seconds(run.id)
          const failed = run.status === 'FAILED'
          return (
            <li key={run.id}>
              <a
                href={`#/review/${run.id}`}
                data-failed={failed || undefined}
                data-latest={run.id === newest?.id || undefined}
                aria-label={`Pull request ${run.prNumber}, ${shortSha(run.headSha)}: ${
                  failed ? 'failed' : value === null ? 'completed' : formatSeconds(value)
                }`}
              >
                <i style={failed ? undefined : { height: `${((value ?? 0) / top) * 72}%` }}>
                  <span>{failed ? 'Failed' : value === null ? '' : formatSeconds(value)}</span>
                </i>
              </a>
              <small>#{run.prNumber}</small>
            </li>
          )
        })}
      </ol>
      {model && <p className="pane-foot">Latest model: {model}</p>}
    </section>
  )
}

/** Neden bitmedi ve ne yapilmali. */
function Failures({ data, runs }: { data: Data; runs: ReturnType<typeof derive>['runs'] }) {
  const [first, ...rest] = runs
  const detail = first ? data.details.get(first.id) : undefined
  const title = (id: string) => {
    const code = data.details.get(id)?.errorCode
    return (code && FAILURE_TITLE[code]) || 'The run failed'
  }

  return (
    <section className="pane" aria-labelledby="failed-title">
      <h2 id="failed-title">
        Runs that failed
        {runs.length > 0 && <span>{runs.length}</span>}
      </h2>
      {!first ? (
        <p className="chart-lead">Every run in this list finished.</p>
      ) : (
        <>
          <a className="failure" href={`#/review/${first.id}`}>
            <b>{title(first.id)}</b>
            <span>
              PR #{first.prNumber}, {formatDate(first.createdAt)}
            </span>
            <p>{describeFailure(detail?.errorCode ?? null)}</p>
          </a>
          <ul className="failure-more">
            {rest.slice(0, 2).map((run) => (
              <li key={run.id}>
                <a href={`#/review/${run.id}`}>
                  <span>{title(run.id)}</span>
                  <span>#{run.prNumber}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
