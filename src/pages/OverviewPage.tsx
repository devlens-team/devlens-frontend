import { Link } from 'react-router-dom'
import { plural } from '@/features/overview/model'
import ActivityPanel from '@/features/overview/panels/ActivityPanel'
import CategoryPanel from '@/features/overview/panels/CategoryPanel'
import EnginePanel from '@/features/overview/panels/EnginePanel'
import LatestPanel from '@/features/overview/panels/LatestPanel'
import RunsPanel from '@/features/overview/panels/RunsPanel'
import SeverityPanel from '@/features/overview/panels/SeverityPanel'
import { useOverview, type Overview } from '@/features/overview/useOverview'
import ReviewInspector from '@/features/review-inspector/ReviewInspector'
import {
  resolveSelection,
  useInspectorParams,
  type Changes,
} from '@/features/review-inspector/selection'
import { analysesHref, repoName, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'
import '@/styles/atmosphere.css'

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

  /** Ustteki panellerden bir secim: inceleyiciye uygulanir ve ekrana getirilir. */
  function inspect(changes: Changes) {
    params.update(changes)
    const title = document.getElementById('inspector-title')
    if (!title) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    title.focus({ preventScroll: true })
    document
      .getElementById('inspector')
      ?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
  }

  const open = (id: string) =>
    inspect({ run: id, finding: null, scope: null, severity: null, category: null, tab: null })

  if (analyses.status === 'loading') {
    return (
      <div className="atmosphere" role="status">
        <h1>Overview</h1>
        <span className="visually-hidden">Loading reviews</span>
        <div className="tiles">
          {['severity', 'activity', 'runs', 'latest', 'categories', 'engine'].map((tile) => (
            <div key={tile} className={`skeleton tile-${tile}`} />
          ))}
        </div>
      </div>
    )
  }
  if (analyses.status === 'error') {
    return (
      <div className="atmosphere">
        <h1>Overview</h1>
        <div className="atmosphere-message" role="alert">
          <h2>The review list did not load</h2>
          <p>Check that the backend is running.</p>
          <button type="button" onClick={refresh}>
            Try again
          </button>
        </div>
      </div>
    )
  }
  if (overview.runs.length === 0) {
    return (
      <div className="atmosphere">
        <h1>Overview</h1>
        <div className="atmosphere-message">
          <h2>{params.repo ? 'No recent runs' : 'No reviews yet'}</h2>
          <p>
            {params.repo
              ? `There are no recent runs for ${params.repo}.`
              : 'Open a pull request in a repository where the DevLens GitHub App is installed. Its review will appear here.'}
          </p>
          {params.repo && <Link to="/app">Show all repositories</Link>}
        </div>
      </div>
    )
  }

  return (
    <div className="atmosphere">
      <Heading overview={overview} onInspect={() => inspect({})} />

      <div className="tiles">
        <SeverityPanel overview={overview} onInspect={inspect} />
        <ActivityPanel overview={overview} selectedId={selection.run?.id} onSelect={open} />
        <RunsPanel overview={overview} onSelect={open} />
        <LatestPanel overview={overview} onSelect={open} />
        <CategoryPanel overview={overview} active={params.category} onInspect={inspect} />
        <EnginePanel overview={overview} />
      </div>

      <ReviewInspector overview={overview} params={params} selection={selection} />

      <p className="atmosphere-note">
        Figures cover the {plural(list.length, 'analysis run')} returned by the API, which lists at
        most {LIST_LIMIT}. Times, tokens and categories come from the newest runs of the list.
      </p>
    </div>
  )
}

/** Baslik ve kapsam: hangi depolar, hangi zaman araligi. */
function Heading({ overview, onInspect }: { overview: Overview; onInspect: () => void }) {
  const { runs, totals } = overview
  const repos = [...new Set(runs.map((run) => run.repo))].sort()
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const first = date(runs[runs.length - 1].createdAt)
  const last = date(runs[0].createdAt)

  return (
    <header className="atmosphere-head">
      <div>
        <h1>Overview</h1>
        <p>
          {plural(totals.runs, 'analysis run')} on {plural(totals.pullRequests, 'pull request')},{' '}
          {first === last ? first : `${first} to ${last}`}
        </p>
      </div>
      <ul className="scope" aria-label="Repositories in scope">
        {repos.slice(0, 4).map((repo) => (
          <li key={repo}>
            <Link to={analysesHref(repo)} title={`Reviews of ${repo}`}>
              {repoName(repo)}
              <span>{runs.filter((run) => run.repo === repo).length}</span>
            </Link>
          </li>
        ))}
        {repos.length > 4 && <li className="scope-more">+{repos.length - 4} repositories</li>}
      </ul>
      <button type="button" className="head-action" onClick={onInspect}>
        Open the inspector
      </button>
    </header>
  )
}
