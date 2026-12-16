import { useState } from 'react'
import { Link } from 'react-router-dom'
import HowItWorks from '@/features/overview/HowItWorks'
import MetricStrip from '@/features/overview/MetricStrip'
import { plural } from '@/features/overview/model'
import ActivityPanel from '@/features/overview/panels/ActivityPanel'
import SeverityRail from '@/features/overview/panels/SeverityRail'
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
import '@/styles/overview-glass.css'

/** Liste ucu en fazla bu kadar analiz dondurur. */
const LIST_LIMIT = 50
const GUIDE_KEY = 'devlens.guide'

const NONE: AnalysisSummary[] = []

/** Rehber tercihi yalnizca bu tarayicida saklanir; saklanamazsa acik gelir. */
function useGuide() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_KEY) !== 'hidden'
    } catch {
      return true
    }
  })

  function set(next: boolean) {
    setOpen(next)
    try {
      localStorage.setItem(GUIDE_KEY, next ? 'shown' : 'hidden')
    } catch {
      // Depolama kapaliysa tercih yalnizca bu oturumda kalir.
    }
  }

  return [open, set] as const
}

export default function OverviewPage() {
  const { analyses, attempt, refresh } = useWorkspace()
  const params = useInspectorParams()
  const [guide, setGuide] = useGuide()
  const list = analyses.status === 'ok' ? analyses.data : NONE
  const overview = useOverview(list, params.repo, params.run, attempt)
  const selection = resolveSelection(overview, params)
  useDocumentTitle('Overview')

  /** Yukaridaki bir secim: calisma alanina uygulanir ve gerekiyorsa ekrana getirilir. */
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
        {guide && <HowItWorks onClose={() => setGuide(false)} />}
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
      <Heading
        repo={params.repo}
        overview={overview}
        guide={guide}
        onGuide={() => setGuide(!guide)}
      />
      {guide && <HowItWorks onClose={() => setGuide(false)} />}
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

      <p className="ov-source">
        Based on the {plural(list.length, 'most recent analysis run')} (the list holds at most{' '}
        {LIST_LIMIT}).
      </p>
    </div>
  )
}

/** Baslik, kisa aciklama, kapsam ve rehber dugmesi. */
function Heading({
  repo,
  overview,
  guide,
  onGuide,
}: {
  repo: string | null
  overview?: Overview
  guide?: boolean
  onGuide?: () => void
}) {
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
        <h1>Review overview</h1>
        <p>Monitor changes, understand risks and improve your code.</p>
      </div>
      <div className="ov-context">
        <p>
          <b>{scope}</b>
          {first && <span>{first === last ? first : `${first} to ${last}`}</span>}
        </p>
        {onGuide && (
          <button
            type="button"
            className="ds-btn"
            aria-expanded={guide}
            aria-controls={guide ? 'guide' : undefined}
            onClick={onGuide}
          >
            How it works
          </button>
        )}
      </div>
    </header>
  )
}
