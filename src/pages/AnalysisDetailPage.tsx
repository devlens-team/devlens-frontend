import { isAxiosError } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getAnalysis } from '@/api/analysisApi'
import { PanelLeftIcon, PanelRightIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { bySeverity } from '@/features/analyses/metrics'
import FindingNav from '@/features/inspect/FindingNav'
import FindingStage from '@/features/inspect/FindingStage'
import RunAside from '@/features/inspect/RunAside'
import RunHeader from '@/features/inspect/RunHeader'
import { useWorkspace } from '@/features/workspace/workspace'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisDetail, Severity } from '@/types/api'
import '@/styles/inspect.css'

export default function AnalysisDetailPage() {
  const { id = '' } = useParams()
  const load = useCallback((signal: AbortSignal) => getAnalysis(id, signal), [id])
  const analysis = useApiData(load)
  useDocumentTitle(
    analysis.status === 'ok' ? `${analysis.data.repo} #${analysis.data.prNumber}` : 'Analysis',
  )

  if (analysis.status === 'loading') {
    return (
      <div className="inspect inspect-loading" role="status">
        <span className="visually-hidden">Loading analysis</span>
        <div className="skeleton" />
        <div className="inspect-body">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    )
  }
  if (analysis.status === 'error') {
    return (
      <div className="inspect-message surface" role="alert">
        <h1>This review did not open</h1>
        <p>{errorText(analysis.error)}</p>
        <Link className="action" data-primary to="/app/analyses">
          All reviews
        </Link>
      </div>
    )
  }
  // Baska analize gecince panel ve filtre durumu sifirlanir.
  return <Workspace key={analysis.data.id} analysis={analysis.data} />
}

function errorText(error: unknown): string {
  const status = isAxiosError(error) ? error.response?.status : undefined
  // Gecersiz bicimdeki kimlik icin backend 400 dondurur.
  return status === 404 || status === 400
    ? 'Analysis not found. Choose one from the list of all reviews.'
    : 'Could not load the analysis. Check that the backend is running, then reload the page.'
}

function Workspace({ analysis }: { analysis: AnalysisDetail }) {
  const { analyses } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<Severity | null>(null)
  const [showList, setShowList] = useState(true)
  const [showAside, setShowAside] = useState(true)

  const siblings =
    analyses.status === 'ok'
      ? analyses.data
          .filter((run) => run.repo === analysis.repo && run.prNumber === analysis.prNumber)
          .toReversed()
      : []
  const findings = bySeverity(analysis.findings)
  const shown = filter ? findings.filter((finding) => finding.severity === filter) : findings
  // Adresteki bulgu filtre disinda kalirsa filtrenin ilk bulgusu gosterilir.
  const selected = shown.find((finding) => finding.id === params.get('finding')) ?? shown[0]
  const position = selected ? shown.indexOf(selected) : -1

  function select(findingId: string) {
    setParams({ finding: findingId }, { replace: true })
  }

  function step(by: 1 | -1) {
    const next = shown[position + by]
    if (next) select(next.id)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if ((event.target as HTMLElement).closest('input, textarea, select')) return
      if (event.key === 'j') step(1)
      if (event.key === 'k') step(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const newer = siblings.filter(
    (run) => run.createdAt > analysis.createdAt && run.status === 'COMPLETED',
  )
  const completed = siblings.findLast((run) => run.status === 'COMPLETED' && run.id !== analysis.id)

  return (
    <div className="inspect" data-severity={selected?.severity}>
      <RunHeader analysis={analysis} siblings={siblings} />

      {analysis.model === 'fake' && (
        <p className="inspect-notice" data-tone="warning">
          Fake mode: these findings are not a real code review.
        </p>
      )}
      {analysis.status === 'COMPLETED' && newer.length > 0 && (
        <p className="inspect-notice">
          A newer completed run exists for this pull request.{' '}
          <Link to={`/app/analyses/${newer[newer.length - 1].id}`}>Open the newest</Link>
        </p>
      )}

      {analysis.status === 'FAILED' ? (
        <div className="inspect-body" data-single>
          <div className="outcome surface" data-tone="failed" role="alert">
            <h2>This review did not finish</h2>
            <p>{describeFailure(analysis.errorCode)}</p>
            <p>
              Error code <code>{analysis.errorCode}</code>
            </p>
            {analysis.errorMessage && (
              <details>
                <summary>Technical message</summary>
                <code>{analysis.errorMessage}</code>
              </details>
            )}
            {completed && (
              <Link className="action" data-primary to={`/app/analyses/${completed.id}`}>
                Open the latest completed run
              </Link>
            )}
          </div>
          <RunAside analysis={analysis} />
        </div>
      ) : !selected ? (
        <div className="inspect-body" data-single>
          <div className="outcome surface" data-tone="clean">
            <h2>No findings</h2>
            <p>
              The model reported no security or logic problems in this change. This is not proof
              that the code is safe.
            </p>
          </div>
          <RunAside analysis={analysis} />
        </div>
      ) : (
        <>
          <div className="inspect-tools">
            <button
              type="button"
              className="action"
              data-quiet
              aria-pressed={showList}
              onClick={() => setShowList(!showList)}
            >
              <PanelLeftIcon />
              {showList ? 'Hide findings' : 'Show findings'}
            </button>
            <button
              type="button"
              className="action"
              data-quiet
              aria-pressed={showAside}
              onClick={() => setShowAside(!showAside)}
            >
              {showAside ? 'Hide details' : 'Show details'}
              <PanelRightIcon />
            </button>
          </div>
          <div
            className="inspect-body"
            data-list={showList ? undefined : 'closed'}
            data-aside={showAside ? undefined : 'closed'}
          >
            {showList && (
              <FindingNav
                findings={findings}
                shown={shown}
                filter={filter}
                selectedId={selected.id}
                onFilter={setFilter}
                onSelect={select}
              />
            )}
            <FindingStage
              finding={selected}
              position={position}
              total={shown.length}
              onStep={step}
            />
            {showAside && <RunAside analysis={analysis} />}
          </div>
        </>
      )}
    </div>
  )
}
