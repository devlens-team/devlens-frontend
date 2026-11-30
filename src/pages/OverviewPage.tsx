import { Link } from 'react-router-dom'
import MetricStrip from '@/features/overview/MetricStrip'
import { plural } from '@/features/overview/model'
import ActivityPanel from '@/features/overview/panels/ActivityPanel'
import CategoryPanel from '@/features/overview/panels/CategoryPanel'
import SeverityRail from '@/features/overview/panels/SeverityRail'
import UsagePanel, { FailurePanel } from '@/features/overview/panels/UsagePanel'
import { useOverview, type Overview } from '@/features/overview/useOverview'
import ReviewInspector from '@/features/review-inspector/ReviewInspector'
import {
  resolveSelection,
  useInspectorParams,
  type Changes,
} from '@/features/review-inspector/selection'
import { repoName, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'
import '@/styles/overview-workspace.css'

/** Liste ucu en fazla bu kadar analiz dondurur. */
const LIST_LIMIT = 50

const NONE: AnalysisSummary[] = []

export default function OverviewPage() {
  const { analyses, attempt, refresh } = useWorkspace()
  const params = useInspectorParams()
  const list = analyses.status === 'ok' ? analyses.data : NONE
  const overview = useOverview(list, params.repo, params.run, attempt)
  const selection = resolveSelection(overview, params)
  useDocumentTitle('Overview')

  /** Ustteki ya da alttaki bir secim: inceleyiciye uygulanir ve gerekiyorsa ekrana getirilir. */
  function inspect(changes: Changes) {
    params.update(changes)
    const section = document.getElementById('inspector')
    if (!section) return
    document.getElementById('inspector-title')?.focus({ preventScroll: true })
    const { top } = section.getBoundingClientRect()
    // Calisma alani zaten gorunuyorsa sayfa oynatilmaz.
    if (top >= 0 && top < window.innerHeight * 0.55) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    section.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
  }

  const open = (id: string) =>
    inspect({ run: id, finding: null, scope: null, severity: null, category: null, tab: null })

  if (analyses.status === 'loading') {
    return (
      <div className="ov" role="status">
        <Heading repo={params.repo} />
        <span className="visually-hidden">Loading reviews</span>
        <div className="skeleton ov-skeleton-summary" />
        <div className="skeleton ov-skeleton-workspace" />
      </div>
    )
  }
  if (analyses.status === 'error') {
    return (
      <div className="ov">
        <Heading repo={params.repo} />
        <div className="ov-message ds-panel" role="alert">
          <h2>The review list did not load</h2>
          <p>Check that the backend is running.</p>
          <button type="button" className="ds-btn" data-primary onClick={refresh}>
            Try again
          </button>
        </div>
      </div>
    )
  }
  if (overview.runs.length === 0) {
    return (
      <div className="ov">
        <Heading repo={params.repo} />
        <div className="ov-message ds-panel">
          <h2>{params.repo ? 'No recent runs' : 'No reviews yet'}</h2>
          <p>
            {params.repo
              ? `There are no recent runs for ${params.repo}.`
              : 'Open a pull request in a repository where the DevLens GitHub App is installed. Its review will appear here.'}
          </p>
          {params.repo && (
            <Link className="ds-btn" data-primary to="/app">
              Show all repositories
            </Link>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="ov">
      <Heading repo={params.repo} overview={overview} />
      <MetricStrip overview={overview} />
      {/* Solda etkinlik, sagda bulgu dagilimi. */}
      <div className="insight">
        <ActivityPanel overview={overview} selectedId={selection.run?.id} onSelect={open} />
        <SeverityRail
          overview={overview}
          active={params.across ? params.severity : null}
          onInspect={inspect}
        />
      </div>

      <ReviewInspector overview={overview} params={params} selection={selection} />

      <div className="data">
        <CategoryPanel overview={overview} active={params.category} onInspect={inspect} />
        <UsagePanel overview={overview} />
        <FailurePanel overview={overview} onSelect={open} />
      </div>
      <p className="ov-source">
        From the {plural(list.length, 'analysis run')} returned by the API, which lists at most{' '}
        {LIST_LIMIT}. Severity, category, duration and token figures come from the newest runs.
      </p>
    </div>
  )
}

/** Baslik ve kapsam: depo ve listelenen analizlerin tarih araligi. */
function Heading({ repo, overview }: { repo: string | null; overview?: Overview }) {
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const runs = overview?.runs ?? []
  const repos = [...new Set(runs.map((run) => run.repo))]
  const scope = repo
    ? repoName(repo)
    : repos.length === 1
      ? repoName(repos[0])
      : repos.length > 1
        ? `${repos.length} repositories`
        : 'All repositories'
  const first = runs.length ? date(runs[runs.length - 1].createdAt) : null
  const last = runs.length ? date(runs[0].createdAt) : null

  return (
    <header className="ov-head">
      <div>
        <h1>Overview</h1>
        <p>Monitor reviews, understand findings and improve your code.</p>
      </div>
      <p className="ov-context">
        <b>{scope}</b>
        {first && <span>{first === last ? first : `${first} to ${last}`}</span>}
      </p>
    </header>
  )
}
