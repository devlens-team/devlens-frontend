/* Yon C, "Workbench": gelistirici odakli. Solda PR kutusu, ortada kod kaniti, sagda analiz gecmisi. */

import { useState } from 'react'
import { LogoMark } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { bySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { PullRequestRuns } from '@/features/overview/model'
import art from '@/prototypes/assets/atmosphere.webp'
import {
  categoryLabel,
  repoName,
  reviewHref,
  useApiReachable,
  useWorkspace,
} from '@/prototypes/shared/data'
import type { Workspace } from '@/prototypes/shared/data'
import { clock, day, seconds } from '@/prototypes/shared/format'
import { Evidence, Icon, Loaded, SeverityTag } from '@/prototypes/shared/parts'

function Rail() {
  const api = useApiReachable()
  const planned = [
    ['patches', 'Patches'],
    ['validations', 'Validation'],
    ['experiments', 'Experiments'],
    ['policies', 'Policies'],
  ] as const
  const apiText =
    api === 'up' ? 'API reachable' : api === 'down' ? 'API unreachable' : 'Checking API'
  return (
    <aside className="c-rail">
      <a href="/" aria-label="DevLens website">
        <LogoMark />
      </a>
      <nav aria-label="Workspace">
        <a href="#" aria-current="page">
          <Icon name="overview" />
          <span>Overview</span>
        </a>
        <a href="/app/analyses">
          <Icon name="reviews" />
          <span>Reviews</span>
        </a>
        <a href="/app/repositories">
          <Icon name="repos" />
          <span>Repos</span>
        </a>
        <hr />
        {planned.map(([icon, label]) => (
          <span key={label} className="c-planned" title={`${label}: planned`}>
            <Icon name={icon} />
            <span>{label}</span>
            <small className="hidden">planned</small>
          </span>
        ))}
      </nav>
      <p data-state={api} title={apiText}>
        <span className="hidden">{apiText}</span>
        API
      </p>
    </aside>
  )
}

function Queue({
  data,
  selected,
  onSelect,
}: {
  data: Workspace
  selected: string
  onSelect: (key: string) => void
}) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase().replace(/^#/, '')
  const visible = data.pullRequests.filter(
    (item) =>
      !needle ||
      `${item.repo} ${item.prNumber} ${item.runs.map((run) => run.headSha).join(' ')}`
        .toLowerCase()
        .includes(needle),
  )
  const { totals, severity } = data
  return (
    <section className="c-queue" aria-labelledby="c-queue">
      <div className="c-summary">
        <h1>
          <strong>{totals.latestFindings}</strong>
          {totals.latestFindings === 1 ? 'finding' : 'findings'} in the latest reviews
        </h1>
        <div className="c-bar" aria-hidden="true">
          {SEVERITIES.map(
            (level) =>
              severity[level] > 0 && (
                <i key={level} data-severity={level} style={{ flexGrow: severity[level] }} />
              ),
          )}
        </div>
        <ul>
          {SEVERITIES.map((level) => (
            <li key={level} data-severity={level}>
              {SEVERITY_LABEL[level]} <b>{severity[level]}</b>
            </li>
          ))}
        </ul>
      </div>

      <h2 id="c-queue">Pull requests</h2>
      <label className="c-search">
        <Icon name="search" />
        <span className="hidden">Filter pull requests</span>
        <input
          type="search"
          placeholder="Number, commit or repository"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <ul className="c-list">
        {visible.map((item) => (
          <li key={item.key}>
            <button
              type="button"
              aria-pressed={item.key === selected}
              onClick={() => onSelect(item.key)}
            >
              <strong>#{item.prNumber}</strong>
              <span>{repoName(item.repo)}</span>
              <b>
                {item.latestCompleted
                  ? plural(item.latestCompleted.findingCount, 'finding')
                  : 'No result'}
              </b>
              <small>
                {plural(item.runs.length, 'run')}, last {day(item.latest.createdAt)}
                {item.newerRunFailed && ', newer run failed'}
              </small>
              <i aria-hidden="true">
                {item.runs.slice(-10).map((run) => (
                  <em key={run.id} data-status={run.status} />
                ))}
              </i>
            </button>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="c-empty">No pull request matches.</p>}

      <dl className="c-totals">
        <div>
          <dt>Runs</dt>
          <dd>{totals.runs}</dd>
        </div>
        <div>
          <dt>Failed</dt>
          <dd>{totals.failed}</dd>
        </div>
        <div>
          <dt>Median time</dt>
          <dd>{seconds(data.medianSeconds)}</dd>
        </div>
      </dl>
    </section>
  )
}

function Reading({ data, item }: { data: Workspace; item: PullRequestRuns }) {
  const [chosen, setChosen] = useState<string>()
  const run = item.latestCompleted
  const detail = run ? data.detail(run.id) : undefined
  const findings = detail ? bySeverity(detail.findings) : []
  const finding = findings.find((entry) => entry.id === chosen) ?? findings[0]
  return (
    <>
      <header className="c-head">
        <img src={art} alt="" />
        <p>{item.repo}</p>
        <h2>Pull request #{item.prNumber}</h2>
        {run ? (
          <p className="c-meta">
            Latest completed run <code>{shortSha(run.headSha)}</code> {formatDate(run.createdAt)}
          </p>
        ) : (
          <p className="c-meta">No run of this pull request has completed yet.</p>
        )}
        {item.newerRunFailed && (
          <p className="c-warning">A newer run failed. These findings come from the run above.</p>
        )}
        <div className="c-actions">
          {run && (
            <a className="c-primary" href={reviewHref(run.id)}>
              Open review
              <Icon name="arrow" />
            </a>
          )}
          {detail?.reviewUrl && (
            <a href={detail.reviewUrl} target="_blank" rel="noreferrer">
              GitHub comment
              <Icon name="external" />
            </a>
          )}
          <button type="button" disabled>
            Re-run<small>Planned</small>
          </button>
        </div>
      </header>

      {run && !detail && (
        <p className="c-empty">{data.pending ? 'Loading findings…' : 'Findings were not read.'}</p>
      )}
      {detail && findings.length === 0 && (
        <p className="c-empty">This run completed without findings.</p>
      )}
      {detail && finding && (
        <>
          <div className="c-tabs" role="group" aria-label="Findings in this run">
            {findings.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={entry.id === finding.id}
                onClick={() => setChosen(entry.id)}
              >
                <SeverityTag severity={entry.severity} />
                <span>{categoryLabel(entry.category)}</span>
                <small>
                  {entry.file.slice(entry.file.lastIndexOf('/') + 1)}:{entry.lineStart}
                </small>
              </button>
            ))}
          </div>

          <article className="c-finding">
            <h3 lang="tr">{finding.title}</h3>
            <div className="c-code">
              <p>
                <Icon name="file" />
                <code>{finding.file}</code>
                <span>{formatLines(finding.lineStart, finding.lineEnd)}</span>
              </p>
              <Evidence finding={finding} />
              <small>Evidence quoted by the model. This is not the full file or the diff.</small>
            </div>
            <div className="c-columns">
              <section>
                <h4>Explanation</h4>
                <p lang="tr">{finding.explanation}</p>
              </section>
              <dl>
                <div>
                  <dt>Model-reported confidence</dt>
                  <dd>{Math.round(finding.confidence * 100)}%</dd>
                </div>
              </dl>
            </div>
            <div className="c-slot">
              <div>
                <h4>Suggested patch</h4>
                <p>Patch, sandbox tests and approval will appear here. None of them work yet.</p>
              </div>
              <button type="button" disabled>
                Planned
              </button>
            </div>
          </article>
        </>
      )}
    </>
  )
}

function History({ data, item }: { data: Workspace; item: PullRequestRuns }) {
  const detail = item.latestCompleted ? data.detail(item.latestCompleted.id) : undefined
  const most = Math.max(1, ...data.categories.map((entry) => entry.count))
  return (
    <aside className="c-history">
      <section>
        <h2>Runs on #{item.prNumber}</h2>
        <ol className="c-runs">
          {item.runs.toReversed().map((run) => {
            const failure = run.status === 'FAILED' ? data.detail(run.id) : undefined
            return (
              <li
                key={run.id}
                data-status={run.status}
                data-current={run.id === item.latestCompleted?.id || undefined}
              >
                <a href={reviewHref(run.id)}>
                  <span>
                    {run.status === 'FAILED' ? 'Failed' : plural(run.findingCount, 'finding')}
                  </span>
                  <time>
                    {day(run.createdAt)}, {clock(run.createdAt)}
                  </time>
                  <code>{shortSha(run.headSha)}</code>
                  {failure && <small>{describeFailure(failure.errorCode)}</small>}
                </a>
              </li>
            )
          })}
        </ol>
      </section>
      {detail && (
        <section>
          <h2>Run details</h2>
          <dl className="c-details">
            <div>
              <dt>Model</dt>
              <dd>{detail.model ?? '–'}</dd>
            </div>
            <div>
              <dt>Prompt</dt>
              <dd>{detail.promptVersion}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{seconds(detail.latencyMs === null ? null : detail.latencyMs / 1000)}</dd>
            </div>
            <div>
              <dt>Tokens in / out</dt>
              <dd>
                {detail.inputTokens?.toLocaleString('en-GB') ?? '–'} /{' '}
                {detail.outputTokens?.toLocaleString('en-GB') ?? '–'}
              </dd>
            </div>
            <div>
              <dt>Files skipped</dt>
              <dd>{detail.skippedFiles.length}</dd>
            </div>
          </dl>
        </section>
      )}
      <section>
        <h2>All latest reviews, by category</h2>
        <ul className="c-categories">
          {data.categories.slice(0, 5).map((entry) => (
            <li key={entry.name}>
              <span>{entry.name}</span>
              <strong>{entry.count}</strong>
              <i aria-hidden="true" style={{ width: `${(entry.count / most) * 100}%` }} />
            </li>
          ))}
        </ul>
      </section>
    </aside>
  )
}

function Bench({ data }: { data: Workspace }) {
  const [selected, setSelected] = useState(
    () => new URLSearchParams(window.location.search).get('pr') ?? '',
  )
  // Adresteki secim yoksa en yeni tamamlanan analizin PR'i acilir.
  const item =
    data.pullRequests.find((entry) => entry.key === selected) ??
    data.pullRequests.find((entry) => entry.latestCompleted?.id === data.latest?.id) ??
    data.pullRequests[0]
  const select = (key: string) => {
    setSelected(key)
    window.history.replaceState(null, '', `?pr=${encodeURIComponent(key)}`)
  }
  return (
    <>
      <Queue data={data} selected={item.key} onSelect={select} />
      <main>
        <Reading key={item.key} data={data} item={item} />
      </main>
      <History data={data} item={item} />
    </>
  )
}

export default function Workbench() {
  const state = useWorkspace()
  return (
    <div className="c">
      <Rail />
      <Loaded state={state}>{(data) => <Bench data={data} />}</Loaded>
    </div>
  )
}
