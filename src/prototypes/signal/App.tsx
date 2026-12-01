import { useCallback, useState } from 'react'
import { getAnalysis, listAnalyses } from '@/api/analysisApi'
import { LogoMark } from '@/components/icons'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { bySeverity, countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import CodeEvidence from '@/features/code/CodeEvidence'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useApiReachable, useWorkspace } from '@/prototypes/shared/data'
import { Icon, SeverityTag } from '@/prototypes/shared/parts'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary, Severity } from '@/types/api'
import '@/prototypes/shared/base.css'
import './style.css'

const home = '/prototypes/signal.html'

const review = (id: string, finding?: string) =>
  `${home}?${new URLSearchParams({ run: id, ...(finding ? { finding } : {}) })}`

export default function Shell() {
  const query = new URLSearchParams(location.search)
  const id = query.get('run')
  const api = useApiReachable()
  useDocumentTitle(id ? 'Review Details' : 'Overview')
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="top">
        <div className="top-inner">
          <a className="brand" href={home}>
            <LogoMark /> DevLens
          </a>
          <nav aria-label="Workspace">
            <a href={home} aria-current={id ? undefined : 'page'}>
              Overview
            </a>
            <a href="/app/analyses">
              Reviews <span aria-hidden="true">↗</span>
            </a>
            <a href="/app/repositories">
              Repositories <span aria-hidden="true">↗</span>
            </a>
          </nav>
          <span className="connection" data-api={api} role="status">
            {api === 'up' ? 'API connected' : api === 'down' ? 'API unavailable' : 'Checking API'}
          </span>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {id ? <Details id={id} findingId={query.get('finding')} /> : <Overview />}
      </main>
    </>
  )
}

function State({ error, subject }: { error: boolean; subject: string }) {
  return (
    <section className="panel state" role="status">
      <h2>{error ? `Unable to load ${subject}` : `Loading ${subject}…`}</h2>
      {error && (
        <button className="control" onClick={() => location.reload()}>
          Retry
        </button>
      )}
    </section>
  )
}

function Overview() {
  const workspace = useWorkspace()
  const [filter, setFilter] = useState<Severity | 'all'>('all')
  const data = workspace.status === 'ok' ? workspace.data : null
  const findings = data?.findings.filter(
    ({ finding }) => filter === 'all' || finding.severity === filter,
  )
  const sampled = data ? Object.values(data.severity).reduce((sum, count) => sum + count, 0) : 0
  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Review overview</h1>
          <p>Track pull request analyses and triage reported findings.</p>
        </div>
        <a className="control primary" href="/app/analyses">
          Browse reviews <Icon name="arrow" />
        </a>
      </header>
      {!data ? (
        <State error={workspace.status === 'error'} subject="analysis history" />
      ) : (
        <>
          <dl className="summary panel">
            <div>
              <dt>Pull requests</dt>
              <dd>{data.totals.pullRequests}</dd>
              <dd className="metric-caption">
                {data.repos.length} {data.repos.length === 1 ? 'repository' : 'repositories'}
              </dd>
            </div>
            <div>
              <dt>Analysis runs</dt>
              <dd>{data.totals.runs}</dd>
              <dd className="metric-caption">
                {data.totals.completed} completed · {data.totals.failed} failed
              </dd>
            </div>
            <div>
              <dt>Latest findings</dt>
              <dd>{data.totals.latestFindings}</dd>
              <dd className="metric-caption">Latest completed run per pull request</dd>
            </div>
          </dl>
          <div className="overview-grid">
            <section className="panel queue">
              <header className="section-heading">
                <div>
                  <h2>Priority findings</h2>
                  <p>Ranked by severity across loaded reviews</p>
                </div>
                <select
                  aria-label="Filter findings by severity"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as Severity | 'all')}
                >
                  <option value="all">All severities</option>
                  {SEVERITIES.map((level) => (
                    <option key={level} value={level}>
                      {SEVERITY_LABEL[level]}
                    </option>
                  ))}
                </select>
              </header>
              <ul className="rows">
                {findings?.slice(0, 6).map(({ finding, run }) => (
                  <li key={finding.id}>
                    <a href={review(run.id, finding.id)}>
                      <SeverityTag severity={finding.severity} />
                      <div className="row-copy">
                        <strong lang="tr">{finding.title}</strong>
                        <small>
                          {run.repo} #{run.prNumber} ·{' '}
                          <code>
                            {finding.file}:{finding.lineStart}
                          </code>
                        </small>
                      </div>
                      <Icon name="arrow" />
                    </a>
                  </li>
                ))}
              </ul>
              {!findings?.length && (
                <p className="notice">
                  {data.pending
                    ? 'Loading finding details…'
                    : 'No loaded findings match this view.'}
                </p>
              )}
              {!data.complete && (
                <p className="scope" role="status">
                  {data.pending
                    ? 'Loading review details…'
                    : `Showing details for ${sampled} of ${data.totals.latestFindings} findings.`}
                </p>
              )}
            </section>
            <section className="panel distribution">
              <header className="section-heading">
                <div>
                  <h2>Severity</h2>
                  <p>{sampled} findings with details</p>
                </div>
              </header>
              <ul className="levels">
                {SEVERITIES.map((level) => (
                  <li key={level} data-severity={level}>
                    <button
                      aria-pressed={filter === level}
                      onClick={() => setFilter(filter === level ? 'all' : level)}
                    >
                      <SeverityTag severity={level} />
                      <b>{data.severity[level]}</b>
                      <span className="track" aria-hidden="true">
                        <i
                          style={{
                            width: `${sampled ? (100 * data.severity[level]) / sampled : 0}%`,
                          }}
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel history">
              <header className="section-heading">
                <div>
                  <h2>Recent analyses</h2>
                  <p>Each row is a separate analysis run.</p>
                </div>
                <a className="text-link" href="/app/analyses?view=runs">
                  All runs <Icon name="arrow" />
                </a>
              </header>
              {data.runs.length ? (
                <RunRows runs={data.runs.slice(-6).reverse()} />
              ) : (
                <p className="notice">No analysis runs yet.</p>
              )}
            </section>
          </div>
          <p className="scope">
            Scope · Latest {data.runs.length} analysis runs returned by the API (maximum 50)
          </p>
        </>
      )}
    </>
  )
}

function RunRows({ runs }: { runs: AnalysisSummary[] }) {
  return (
    <ul className="rows run-rows">
      {runs.map((run) => (
        <li key={run.id}>
          <a href={review(run.id)}>
            <strong>
              {run.repo} <span>#{run.prNumber}</span>
            </strong>
            <code>{shortSha(run.headSha)}</code>
            <span className="run-result" data-status={run.status}>
              {run.status === 'FAILED' ? 'Failed' : `${run.findingCount} findings`}
            </span>
            <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
            <Icon name="arrow" />
          </a>
        </li>
      ))}
    </ul>
  )
}

function Details({ id, findingId }: { id: string; findingId: string | null }) {
  const load = useCallback((signal: AbortSignal) => getAnalysis(id, signal), [id])
  const run = useApiData(load)
  const history = useApiData(listAnalyses)
  return (
    <>
      <a className="back text-link" href={home}>
        <Icon name="back" /> Overview
      </a>
      {run.status !== 'ok' ? (
        <State error={run.status === 'error'} subject="review details" />
      ) : (
        <Review
          run={run.data}
          findingId={findingId}
          history={history.status === 'ok' ? history.data : []}
        />
      )}
    </>
  )
}

function Review({
  run,
  findingId,
  history,
}: {
  run: AnalysisDetail
  findingId: string | null
  history: AnalysisSummary[]
}) {
  const findings = bySeverity(run.findings)
  const selected = findings.find((finding) => finding.id === findingId) ?? findings[0]
  const counts = countBySeverity(findings)
  const repo = githubRepoUrl(run.repo)
  const siblings = history.filter(
    (item) => item.repo === run.repo && item.prNumber === run.prNumber && item.id !== run.id,
  )
  const values = [
    ['Model', run.model],
    ['Provider', run.provider],
    ['Prompt version', run.promptVersion],
    ['Latency', run.latencyMs === null ? null : `${(run.latencyMs / 1000).toFixed(2)} s`],
    ['Input tokens', run.inputTokens],
    ['Output tokens', run.outputTokens],
  ] as const
  return (
    <>
      <header className="page-heading review-heading">
        <div>
          <h1>Pull request #{run.prNumber}</h1>
          <p>
            {run.repo} <span className="context-divider">/</span>{' '}
            <code>{shortSha(run.headSha)}</code> <span className="context-divider">/</span>{' '}
            {formatDate(run.createdAt)}
          </p>
        </div>
        <div className="heading-actions">
          {repo && (
            <a
              className="control"
              href={`${repo}/pull/${run.prNumber}`}
              target="_blank"
              rel="noreferrer"
            >
              GitHub PR <Icon name="external" />
            </a>
          )}
          {run.reviewUrl?.startsWith('https://github.com/') && (
            <a className="control" href={run.reviewUrl} target="_blank" rel="noreferrer">
              Review comment <Icon name="external" />
            </a>
          )}
        </div>
      </header>
      <div className="review-grid">
        <aside className="panel finding-index">
          <header className="section-heading">
            <div>
              <h2>
                Findings <span>{findings.length}</span>
              </h2>
              <p>{run.status === 'FAILED' ? 'Analysis failed' : 'Analysis completed'}</p>
            </div>
          </header>
          <div className="index-summary">
            {SEVERITIES.filter((level) => counts[level]).map((level) => (
              <span key={level}>
                <SeverityTag severity={level} /> {counts[level]}
              </span>
            ))}
          </div>
          {selected && (
            <label className="mobile-findings">
              <span>Selected finding</span>
              <select
                value={selected.id}
                onChange={(event) => location.assign(review(run.id, event.target.value))}
              >
                {findings.map((finding) => (
                  <option key={finding.id} value={finding.id}>
                    {SEVERITY_LABEL[finding.severity]} / {finding.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <ul className="rows">
            {findings.map((finding) => (
              <li key={finding.id}>
                <a
                  href={review(run.id, finding.id)}
                  aria-current={finding.id === selected?.id ? 'true' : undefined}
                >
                  <SeverityTag severity={finding.severity} />
                  <strong lang="tr">{finding.title}</strong>
                  <small>
                    <code>
                      {finding.file.split('/').at(-1)}:{finding.lineStart}
                    </code>
                  </small>
                </a>
              </li>
            ))}
          </ul>
          {siblings.length > 0 && (
            <details className="disclosure">
              <summary>Other recent runs · {siblings.length}</summary>
              <RunRows runs={siblings} />
            </details>
          )}
        </aside>
        <div className="review-content">
          <article className="panel evidence-panel">
            {selected ? (
              <>
                <header className="section-heading finding-heading">
                  <div>
                    <SeverityTag severity={selected.severity} />
                    <h2 lang="tr">{selected.title}</h2>
                    <p>
                      {formatLines(selected.lineStart, selected.lineEnd)} ·{' '}
                      {selected.category.replaceAll('_', ' ')}
                    </p>
                  </div>
                  <p className="confidence" title="Confidence reported by the model">
                    <b>{Math.round(selected.confidence * 100)}%</b> Model confidence
                  </p>
                </header>
                <CodeEvidence
                  key={selected.id}
                  finding={selected}
                  repo={run.repo}
                  headSha={run.headSha}
                />
                <section className="explanation">
                  <h3>Model explanation</h3>
                  <p lang="tr">{selected.explanation}</p>
                </section>
              </>
            ) : (
              <div className="notice">
                <h2>{run.status === 'FAILED' ? 'Analysis failed' : 'No findings reported'}</h2>
                {run.errorCode && (
                  <p>
                    <code>{run.errorCode}</code>
                  </p>
                )}
                {run.errorMessage && <p>{run.errorMessage}</p>}
              </div>
            )}
          </article>
          <details className="panel disclosure">
            <summary>
              Run metadata
              {run.skippedFiles.length > 0 && ` · ${run.skippedFiles.length} skipped files`}
            </summary>
            <dl className="metadata">
              {values.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value ?? 'Unavailable'}</dd>
                </div>
              ))}
            </dl>
            {run.skippedFiles.length > 0 && (
              <ul className="skipped">
                {run.skippedFiles.map((item) => (
                  <li key={item.path}>
                    <code>{item.path}</code>
                    <p>{item.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </details>
          {selected && (
            <details className="panel disclosure roadmap">
              <summary>
                Repair workflow <span>Planned</span>
              </summary>
              <ol>
                <li>
                  <strong>Suggested patch</strong>
                  <p>Inspect the proposed diff for this finding.</p>
                </li>
                <li>
                  <strong>Sandbox validation</strong>
                  <p>Review checks and logs for the proposed change.</p>
                </li>
                <li>
                  <strong>Approve and commit</strong>
                  <p>Review the validated changes before applying them to the pull request.</p>
                </li>
              </ol>
            </details>
          )}
        </div>
      </div>
    </>
  )
}
