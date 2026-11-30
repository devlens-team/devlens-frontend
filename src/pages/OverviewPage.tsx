import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import LatestReview from '@/features/overview/LatestReview'
import { groupByPullRequest, plural, summarize, type Totals } from '@/features/overview/model'
import ReviewActivity from '@/features/overview/ReviewActivity'
import ReviewStreams, { type SeverityState } from '@/features/overview/ReviewStreams'
import { DETAIL_LIMIT, useRunDetails } from '@/features/overview/useRunDetails'
import { groupByRepo, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'
import '@/styles/overview.css'

/** Liste ucu en fazla bu kadar analiz dondurur. */
const LIST_LIMIT = 50

export default function OverviewPage() {
  const { analyses, attempt, refresh } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const [activeId, setActiveId] = useState<string | null>(null)
  const repo = params.get('repo')
  useDocumentTitle('Overview')

  const data = analyses.status === 'ok' ? analyses.data : null
  const repos = useMemo(() => groupByRepo(data ?? []).map((item) => item.repo), [data])
  const scoped = useMemo(
    () => (data ?? []).filter((analysis) => !repo || analysis.repo === repo),
    [data, repo],
  )
  const pullRequests = useMemo(() => groupByPullRequest(scoped), [scoped])
  const totals = useMemo(() => summarize(pullRequests), [pullRequests])

  // Severity ve son ozet icin yalnizca gereken ayrintilar istenir, en yeniler once.
  const latest = scoped.find((run) => run.status === 'COMPLETED') ?? null
  const targets = pullRequests
    .map((item) => item.latestCompleted)
    .filter((run): run is AnalysisSummary => run !== null && run.findingCount > 0)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, DETAIL_LIMIT)
  const details = useRunDetails(
    targets.map((run) => run.id),
    attempt,
  )

  const severity: SeverityState = {
    counts: { critical: 0, high: 0, medium: 0, low: 0 },
    known: 0,
    pending: details.pending,
  }
  for (const run of targets) {
    for (const finding of details.get(run.id)?.findings ?? []) {
      severity.counts[finding.severity] += 1
      severity.known += 1
    }
  }

  const placeholder =
    analyses.status === 'loading'
      ? 'Loading runs'
      : analyses.status === 'error'
        ? 'No data'
        : scoped.length === 0
          ? 'No runs'
          : undefined
  const multipleRepos = !repo && repos.length > 1

  return (
    <div className="overview">
      <ReviewStreams
        pullRequests={pullRequests}
        totals={totals}
        severity={severity}
        multipleRepos={multipleRepos}
        placeholder={placeholder}
        activeId={activeId}
        onActive={setActiveId}
        findingsOf={(id) => details.get(id)?.findings}
      >
        <h1 id="overview-title">Overview</h1>
        {repos.length > 1 ? (
          <label className="overview-scope">
            <span className="visually-hidden">Repository</span>
            <select
              value={repo ?? ''}
              onChange={(event) =>
                setParams(event.target.value ? { repo: event.target.value } : {}, {
                  replace: true,
                })
              }
            >
              <option value="">All repositories</option>
              {repos.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        ) : (
          <p className="overview-repo">{repo ?? repos[0] ?? 'Review activity'}</p>
        )}
        {!placeholder && <Metrics totals={totals} severity={severity} />}
        {analyses.status === 'error' && (
          <div className="overview-message" role="alert">
            <p>The review list did not load. Check that the backend is running.</p>
            <button type="button" className="action" data-primary onClick={refresh}>
              Try again
            </button>
          </div>
        )}
        {analyses.status === 'ok' && scoped.length === 0 && (
          <div className="overview-message">
            <p>
              {repo
                ? `There are no recent runs for ${repo}.`
                : 'Open a pull request in a repository where the DevLens GitHub App is installed. Its review will appear here.'}
            </p>
            {repo && (
              <button
                type="button"
                className="action"
                data-primary
                onClick={() => setParams({}, { replace: true })}
              >
                Show all repositories
              </button>
            )}
          </div>
        )}
      </ReviewStreams>

      {!placeholder && (
        <>
          <div className="overview-lower">
            <ReviewActivity
              pullRequests={pullRequests}
              multipleRepos={multipleRepos}
              activeId={activeId}
              onActive={setActiveId}
            />
            <LatestReview
              run={latest}
              detail={latest ? details.get(latest.id) : undefined}
              failed={latest ? details.failed(latest.id) : false}
            />
          </div>
          <p className="overview-scope-note">
            Figures cover the {plural(data!.length, 'analysis run')} returned by the API, which
            lists at most {LIST_LIMIT}.
          </p>
        </>
      )}
    </div>
  )
}

/** Pull request ve analiz sayisi farkli seylerdir; agirliklari da farklidir. */
function Metrics({ totals, severity }: { totals: Totals; severity: SeverityState }) {
  return (
    <div className="overview-metrics">
      <dl>
        <div className="metric-primary">
          <dt>{totals.pullRequests === 1 ? 'pull request' : 'pull requests'}</dt>
          <dd>{totals.pullRequests}</dd>
        </div>
        <div>
          <dt>{totals.runs === 1 ? 'analysis run' : 'analysis runs'}</dt>
          <dd>{totals.runs}</dd>
        </div>
      </dl>
      <div className="completion">
        <span className="completion-bar" aria-hidden="true">
          {totals.completed > 0 && (
            <i data-status="COMPLETED" style={{ flexGrow: totals.completed }} />
          )}
          {totals.failed > 0 && <i data-status="FAILED" style={{ flexGrow: totals.failed }} />}
        </span>
        <p>
          <span className="run-state" data-status="COMPLETED">
            {totals.completed} completed
          </span>
          <span className="run-state" data-status="FAILED">
            {totals.failed} failed
          </span>
        </p>
      </div>
      <p className="overview-history">
        {plural(totals.allFindings, 'finding')} across all completed runs, reruns included
        {severity.known < totals.latestFindings && !severity.pending && (
          <span>
            Severity read for {severity.known} of {totals.latestFindings}
          </span>
        )}
      </p>
      {totals.newerFailed > 0 && (
        <p className="overview-warning">
          <Link to="/app/analyses?filter=failed">
            {plural(totals.newerFailed, 'pull request has', 'pull requests have')} a newer run that
            failed
          </Link>
        </p>
      )}
      {totals.withoutResult > 0 && (
        <p className="overview-warning">
          {plural(totals.withoutResult, 'pull request has', 'pull requests have')} no completed run
        </p>
      )}
    </div>
  )
}
