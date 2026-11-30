/* Yon B, "Editorial": aydinlik calisma alani; once cumle, sonra bulgu listesi. Gorsel tek karoda. */

import { LogoMark } from '@/components/icons'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import cover from '@/prototypes/assets/cover.webp'
import {
  categoryLabel,
  repoName,
  reviewHref,
  useApiReachable,
  useWorkspace,
} from '@/prototypes/shared/data'
import type { Workspace } from '@/prototypes/shared/data'
import { clock, day, seconds } from '@/prototypes/shared/format'
import { Icon, Loaded, SeverityTag, Trace } from '@/prototypes/shared/parts'

const PLANNED = [
  {
    group: 'Repair',
    items: [
      ['patches', 'Patches'],
      ['validations', 'Validation'],
      ['commits', 'Commits'],
    ],
  },
  { group: 'Research', items: [['experiments', 'Experiments']] },
  {
    group: 'Control',
    items: [
      ['policies', 'Policies'],
      ['audit', 'Audit log'],
    ],
  },
] as const

function Side({ data }: { data: Workspace | null }) {
  const api = useApiReachable()
  return (
    <aside className="b-side">
      <a className="b-brand" href="/">
        <LogoMark />
        DevLens
      </a>
      <nav aria-label="Workspace">
        <ul>
          <li>
            <a href="#" aria-current="page">
              <Icon name="overview" />
              Overview
            </a>
          </li>
          <li>
            <a href="/app/analyses">
              <Icon name="reviews" />
              Reviews
              {data && <small>{data.totals.pullRequests}</small>}
            </a>
          </li>
          <li>
            <a href="/app/repositories">
              <Icon name="repos" />
              Repositories
              {data && <small>{data.repos.length}</small>}
            </a>
          </li>
        </ul>
        {data && (
          <ul className="b-repos">
            {data.repos.slice(0, 4).map((repo) => (
              <li key={repo}>
                <a href={`/app/analyses?repo=${encodeURIComponent(repo)}`}>{repoName(repo)}</a>
              </li>
            ))}
          </ul>
        )}
        {PLANNED.map(({ group, items }) => (
          <div className="b-planned" key={group}>
            <h2>
              {group}
              <small>Planned</small>
            </h2>
            <ul>
              {items.map(([icon, label]) => (
                <li key={label} aria-disabled="true">
                  <Icon name={icon} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="b-api" data-state={api}>
        {api === 'up' ? 'API reachable' : api === 'down' ? 'API unreachable' : 'Checking API'}
      </p>
    </aside>
  )
}

function Cover({ data }: { data: Workspace }) {
  const { totals, severity } = data
  return (
    <section className="b-cover" aria-labelledby="b-headline">
      <img src={cover} alt="" />
      <h2 id="b-headline">
        {totals.latestFindings === 0
          ? 'No findings in the latest reviews'
          : `${plural(totals.latestFindings, 'finding')} in the latest reviews`}
      </h2>
      <p>
        From the latest completed run of{' '}
        {plural(totals.pullRequests - totals.withoutResult, 'pull request')}.
      </p>
      <dl>
        {SEVERITIES.map((level) => (
          <div key={level} data-severity={level} data-zero={severity[level] === 0 || undefined}>
            <dd>{severity[level]}</dd>
            <dt>{SEVERITY_LABEL[level]}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Latest({ data }: { data: Workspace }) {
  const run = data.latest
  return (
    <section className="b-latest" aria-labelledby="b-latest">
      <header>
        <h2 id="b-latest">Latest completed review</h2>
        <button type="button" disabled>
          Re-run<small>Planned</small>
        </button>
      </header>
      {!run ? (
        <p>{data.pending ? 'Loading…' : 'No completed review yet.'}</p>
      ) : (
        <>
          <h3>
            {repoName(run.repo)} <span>#{run.prNumber}</span>
          </h3>
          <p className="b-when">
            <code>{shortSha(run.headSha)}</code>
            {formatDate(run.createdAt)}
          </p>
          <dl>
            <div>
              <dt>Findings</dt>
              <dd>{run.findings.length}</dd>
            </div>
            <div>
              <dt>Analysis time</dt>
              <dd>{seconds(run.latencyMs === null ? null : run.latencyMs / 1000)}</dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd className="b-small">{run.model ?? '–'}</dd>
            </div>
            <div>
              <dt>Files skipped</dt>
              <dd className="b-small">{run.skippedFiles.length}</dd>
            </div>
          </dl>
          <div className="b-actions">
            <a className="b-primary" href={reviewHref(run.id)}>
              Open review
              <Icon name="arrow" />
            </a>
            {run.reviewUrl && (
              <a href={run.reviewUrl} target="_blank" rel="noreferrer">
                Comment
                <Icon name="external" />
              </a>
            )}
          </div>
        </>
      )}
    </section>
  )
}

function Board({ data }: { data: Workspace }) {
  const { totals } = data
  const most = Math.max(1, ...data.categories.map((item) => item.count))
  return (
    <div className="b-grid">
      <Cover data={data} />
      <Latest data={data} />

      <dl className="b-figures">
        <div>
          <dt>Pull requests</dt>
          <dd>{totals.pullRequests}</dd>
          <dd>in {plural(data.repos.length, 'repository', 'repositories')}</dd>
        </div>
        <div>
          <dt>Analysis runs</dt>
          <dd>{totals.runs}</dd>
          <dd>
            <span className="b-split" aria-hidden="true">
              <i style={{ flexGrow: totals.completed }} />
              <i data-failed style={{ flexGrow: totals.failed }} />
            </span>
            {totals.completed} completed, {totals.failed} failed
          </dd>
        </div>
        <div>
          <dt>Findings, all runs</dt>
          <dd>{totals.allFindings}</dd>
          <dd>reruns included</dd>
        </div>
        <div>
          <dt>Typical analysis</dt>
          <dd>{seconds(data.medianSeconds)}</dd>
          <dd>median of latest runs</dd>
        </div>
      </dl>

      <section className="b-card b-findings" aria-labelledby="b-findings">
        <header>
          <h2 id="b-findings">Findings to read</h2>
          <a href="/app/analyses?filter=findings">All reviews with findings</a>
        </header>
        <table>
          <thead>
            <tr>
              <th scope="col">Severity</th>
              <th scope="col">Finding</th>
              <th scope="col">Pull request</th>
              <th scope="col" title="Model-reported confidence">
                Confidence
              </th>
            </tr>
          </thead>
          <tbody>
            {data.findings.slice(0, 6).map(({ finding, run }) => (
              <tr key={finding.id}>
                <td>
                  <SeverityTag severity={finding.severity} />
                </td>
                <td>
                  <a href={reviewHref(run.id, finding.id)}>
                    <span lang="tr">{finding.title}</span>
                    <small>
                      {categoryLabel(finding.category)}
                      <code>
                        {finding.file}, {formatLines(finding.lineStart, finding.lineEnd)}
                      </code>
                    </small>
                  </a>
                </td>
                <td>#{run.prNumber}</td>
                <td>{Math.round(finding.confidence * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.findings.length === 0 && <p>{data.pending ? 'Loading…' : 'Nothing to read.'}</p>}
      </section>

      <section className="b-card b-activity" aria-labelledby="b-activity">
        <header>
          <h2 id="b-activity">Review activity</h2>
          <a href="/app/analyses?view=runs">All runs</a>
        </header>
        <ul className="b-traces">
          {data.pullRequests.slice(0, 3).map((item) => (
            <li key={item.key}>
              <strong>#{item.prNumber}</strong>
              <Trace runs={item.runs.slice(-8)} />
              <small>{plural(item.runs.length, 'run')}</small>
            </li>
          ))}
        </ul>
        <ol className="b-timeline">
          {data.runs
            .slice(-6)
            .reverse()
            .map((run) => (
              <li key={run.id} data-status={run.status}>
                <a href={reviewHref(run.id)}>
                  <span>
                    #{run.prNumber} <code>{shortSha(run.headSha)}</code>
                  </span>
                  <span>
                    {run.status === 'FAILED' ? 'Failed' : plural(run.findingCount, 'finding')}
                  </span>
                  <time>
                    {day(run.createdAt)}, {clock(run.createdAt)}
                  </time>
                </a>
              </li>
            ))}
        </ol>
      </section>

      <section className="b-card b-categories" aria-labelledby="b-categories">
        <header>
          <h2 id="b-categories">Findings by category</h2>
        </header>
        <ul>
          {data.categories.slice(0, 5).map((item) => (
            <li key={item.name}>
              <span>{item.name}</span>
              <i aria-hidden="true">
                <b style={{ width: `${(item.count / most) * 100}%` }} />
              </i>
              <strong>{item.count}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section className="b-card b-repair" aria-labelledby="b-repair">
        <header>
          <h2 id="b-repair">From finding to fix</h2>
        </header>
        <ol>
          <li data-live>
            <strong>Findings</strong>
            <span>Available now</span>
          </li>
          <li>
            <strong>Suggested patch</strong>
            <span>Planned</span>
          </li>
          <li>
            <strong>Sandbox tests</strong>
            <span>Planned</span>
          </li>
          <li>
            <strong>Approve and commit</strong>
            <span>Planned</span>
          </li>
        </ol>
      </section>
    </div>
  )
}

export default function Editorial() {
  const state = useWorkspace()
  const data = state.status === 'ok' ? state.data : null
  return (
    <div className="b">
      <Side data={data} />
      <main>
        <header className="b-top">
          <h1>Overview</h1>
          <form action="/app/analyses" role="search">
            <Icon name="search" />
            <input
              name="q"
              type="search"
              placeholder="Search pull request or commit"
              aria-label="Search reviews"
            />
          </form>
          {data?.repos.length === 1 && (
            <a
              className="b-github"
              href={`https://github.com/${data.repos[0]}`}
              target="_blank"
              rel="noreferrer"
            >
              GitHub
              <Icon name="external" />
            </a>
          )}
        </header>
        <Loaded state={state}>{(ready) => <Board data={ready} />}</Loaded>
      </main>
    </div>
  )
}
