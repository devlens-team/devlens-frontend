/* Yon A, "Atmosphere": gorsel butun ekranin ortami; veriler cevresinde asimetrik yerlesir. */

import { LogoMark } from '@/components/icons'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { runLabel } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import sky from '@/prototypes/assets/atmosphere.webp'
import { repoName, reviewHref, useApiReachable, useWorkspace } from '@/prototypes/shared/data'
import type { Workspace } from '@/prototypes/shared/data'
import { day, seconds } from '@/prototypes/shared/format'
import { Evidence, Icon, Loaded, SeverityTag } from '@/prototypes/shared/parts'

function Bar({ repos }: { repos: string[] }) {
  const api = useApiReachable()
  return (
    <header className="a-bar">
      <div className="a-start">
        <a className="a-brand" href="/">
          <LogoMark />
          DevLens
        </a>
        {repos.length > 0 && (
          <a className="a-repo" href="/app/repositories">
            <Icon name="repos" />
            {repos.length === 1
              ? repoName(repos[0])
              : plural(repos.length, 'repository', 'repositories')}
          </a>
        )}
      </div>
      <nav className="a-tabs" aria-label="Workspace">
        <a href="#" aria-current="page">
          Overview
        </a>
        <a href="/app/analyses">Reviews</a>
        <a href="/app/repositories">Repositories</a>
        {['Patches', 'Experiments'].map((name) => (
          <span key={name} aria-disabled="true">
            {name}
            <small>Planned</small>
          </span>
        ))}
      </nav>
      <div className="a-tools">
        <span className="a-api" data-state={api}>
          {api === 'up' ? 'API reachable' : api === 'down' ? 'API unreachable' : 'Checking API'}
        </span>
        <a className="a-round" href="/app/analyses" aria-label="Search reviews">
          <Icon name="search" />
        </a>
        {repos.length === 1 && (
          <a
            className="a-round"
            href={`https://github.com/${repos[0]}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${repos[0]} on GitHub`}
          >
            <Icon name="external" />
          </a>
        )}
      </div>
    </header>
  )
}

function Intro({ data }: { data: Workspace }) {
  const { totals, severity } = data
  const reviewed = totals.pullRequests - totals.withoutResult
  return (
    <div className="a-left">
      <div className="a-intro">
        <h1>
          {totals.latestFindings === 0
            ? 'No findings in the latest reviews'
            : `${plural(totals.latestFindings, 'finding')} in the latest reviews`}
        </h1>
        <p>
          From the latest completed run of {plural(reviewed, 'pull request')}
          {data.repos.length === 1 ? ` in ${repoName(data.repos[0])}` : ''}.
        </p>
      </div>

      <section className="glass a-severity" aria-labelledby="a-severity">
        <h2 id="a-severity">Severity</h2>
        <ul>
          {SEVERITIES.map((level) => (
            <li key={level} data-severity={level} data-zero={severity[level] === 0 || undefined}>
              <span>{SEVERITY_LABEL[level]}</span>
              <i aria-hidden="true">
                {Array.from({ length: Math.min(severity[level], 12) }, (_, index) => (
                  <b key={index} />
                ))}
              </i>
              <strong>{severity[level]}</strong>
            </li>
          ))}
        </ul>
        {!data.complete && !data.pending && (
          <p>
            Read for {data.findings.length} of {totals.latestFindings} findings
          </p>
        )}
      </section>

      <dl className="a-figures">
        <div>
          <dt>Analysis runs</dt>
          <dd>{totals.runs}</dd>
          <dd className="a-note">
            {totals.completed} completed, {totals.failed} failed
          </dd>
        </div>
        <div>
          <dt>Typical analysis</dt>
          <dd>{seconds(data.medianSeconds)}</dd>
          <dd className="a-note">median of latest runs</dd>
        </div>
      </dl>
    </div>
  )
}

function Latest({ data }: { data: Workspace }) {
  const run = data.latest
  if (!run) {
    return (
      <aside className="a-paper">
        <h2>Latest completed review</h2>
        <p>{data.pending ? 'Loading findings…' : 'No completed review yet.'}</p>
      </aside>
    )
  }
  const [first, ...rest] = data.findings
  return (
    <aside className="a-paper" aria-labelledby="a-latest">
      <header>
        <h2 id="a-latest">Most serious finding</h2>
        {first && (
          <a href={reviewHref(first.run.id, first.finding.id)}>
            Inspect
            <Icon name="arrow" />
          </a>
        )}
      </header>
      {first ? (
        <>
          <p className="a-where">
            <SeverityTag severity={first.finding.severity} />
            <span>
              {repoName(first.run.repo)} #{first.run.prNumber}
            </span>
          </p>
          <h3 lang="tr">{first.finding.title}</h3>
          <p className="a-path">
            {first.finding.file}, {formatLines(first.finding.lineStart, first.finding.lineEnd)}
          </p>
          <Evidence finding={first.finding} limit={3} />
          <p className="a-why" lang="tr">
            {first.finding.explanation}
          </p>
        </>
      ) : (
        <p>The latest completed review reported no findings.</p>
      )}
      {rest.length > 0 && (
        <ul className="a-more">
          {rest.slice(0, 3).map(({ finding, run: owner }) => (
            <li key={finding.id}>
              <a href={reviewHref(owner.id, finding.id)}>
                <i data-severity={finding.severity}>
                  <span className="hidden">{SEVERITY_LABEL[finding.severity]}</span>
                </i>
                <span lang="tr">{finding.title}</span>
                <small>#{owner.prNumber}</small>
              </a>
            </li>
          ))}
        </ul>
      )}
      <footer>
        <span>
          Latest run <code>{shortSha(run.headSha)}</code> {formatDate(run.createdAt)}
        </span>
        {run.reviewUrl && (
          <a href={run.reviewUrl} target="_blank" rel="noreferrer">
            GitHub comment
            <Icon name="external" />
          </a>
        )}
      </footer>
    </aside>
  )
}

function Activity({ data }: { data: Workspace }) {
  const counted = new Set(data.pullRequests.map((item) => item.latestCompleted?.id))
  const runs = data.runs.slice(-18)
  const columns = { gridTemplateColumns: `repeat(${runs.length}, minmax(0, 1fr))` }
  return (
    <section className="a-activity" aria-labelledby="a-activity">
      <header>
        <h2 id="a-activity">Review activity</h2>
        <a href="/app/analyses?view=runs">All runs</a>
      </header>
      {data.pullRequests.slice(0, 3).map((item) => (
        <div className="a-lane" key={item.key}>
          <span>#{item.prNumber}</span>
          <ol style={columns}>
            {runs.map((run) => (
              <li key={run.id}>
                {run.repo === item.repo && run.prNumber === item.prNumber && (
                  <a
                    href={reviewHref(run.id)}
                    title={runLabel(run)}
                    data-status={run.status}
                    data-counted={counted.has(run.id) || undefined}
                    style={
                      run.status === 'COMPLETED'
                        ? { height: Math.min(34, 10 + run.findingCount * 8) }
                        : undefined
                    }
                  >
                    <span className="hidden">{runLabel(run)}</span>
                  </a>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <div className="a-lane a-axis">
        <span />
        <ol style={columns}>
          {runs.map((run, index) => (
            <li key={run.id}>
              {(index === 0 || day(runs[index - 1].createdAt) !== day(run.createdAt)) &&
                day(run.createdAt)}
            </li>
          ))}
        </ol>
      </div>
      <p>Runs in order of time. Taller means more findings, outlined means failed.</p>
    </section>
  )
}

function Board({ data }: { data: Workspace }) {
  const most = Math.max(1, ...data.categories.map((item) => item.count))
  return (
    <main className="a-board">
      <Intro data={data} />
      <Latest data={data} />
      <div className="glass a-dock">
        <Activity data={data} />
        <section aria-labelledby="a-categories">
          <header>
            <h2 id="a-categories">Findings by category</h2>
          </header>
          <ul className="a-categories">
            {data.categories.slice(0, 4).map((item) => (
              <li key={item.name}>
                <span>{item.name}</span>
                <strong>{item.count}</strong>
                <i aria-hidden="true" style={{ width: `${(item.count / most) * 100}%` }} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="a-repair">
          <header>
            <h2 id="a-repair">From finding to fix</h2>
          </header>
          <ol className="a-steps">
            <li data-live>
              <span>Findings</span>
              <small>{data.totals.latestFindings} to read</small>
            </li>
            {['Suggested patch', 'Sandbox tests', 'Approve and commit'].map((name) => (
              <li key={name}>
                <span>{name}</span>
                <small>Planned</small>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  )
}

export default function Atmosphere() {
  const state = useWorkspace()
  return (
    <div className="a">
      <img className="a-sky" src={sky} alt="" />
      <Bar repos={state.status === 'ok' ? state.data.repos : []} />
      <Loaded state={state}>{(data) => <Board data={data} />}</Loaded>
    </div>
  )
}
