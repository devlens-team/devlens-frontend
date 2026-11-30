import { isAxiosError } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAnalysis } from '@/api/analysisApi'
import { PanelLeftIcon, PanelRightIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { bySeverity } from '@/features/analyses/metrics'
import FindingNav from '@/features/inspect/FindingNav'
import FindingStage from '@/features/inspect/FindingStage'
import RunAside from '@/features/inspect/RunAside'
import RunHeader from '@/features/inspect/RunHeader'
import ApprovalPanel from '@/features/repair/ApprovalPanel'
import PatchPanel from '@/features/repair/PatchPanel'
import ValidationPanel from '@/features/repair/ValidationPanel'
import { useInspectorParams } from '@/features/review-inspector/selection'
import StageTabs from '@/features/review-inspector/StageTabs'
import { useWorkspace } from '@/features/workspace/workspace'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisDetail } from '@/types/api'
import '@/styles/workbench.css'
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
      <div className="detail detail-loading" role="status">
        <span className="visually-hidden">Loading analysis</span>
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    )
  }
  if (analysis.status === 'error') {
    return (
      <div className="detail-message ds-panel" role="alert">
        <h1>This review did not open</h1>
        <p>{errorText(analysis.error)}</p>
        <Link className="ds-btn" data-primary to="/app/analyses">
          All reviews
        </Link>
      </div>
    )
  }
  // Baska analize gecince panel durumu sifirlanir.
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
  // Secili bulgu, sekme ve suzgecler adreste durur.
  const params = useInspectorParams()
  const [showList, setShowList] = useState(true)
  const [showAside, setShowAside] = useState(true)

  /** Ayni PR'in listede bilinen analizleri, yeniden eskiye. */
  const siblings =
    analyses.status === 'ok'
      ? analyses.data
          .filter((run) => run.repo === analysis.repo && run.prNumber === analysis.prNumber)
          .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
      : []
  const findings = bySeverity(analysis.findings)
  const shown = findings.filter(
    (finding) =>
      (!params.severity || finding.severity === params.severity) &&
      (!params.category || finding.category === params.category),
  )
  // Adresteki bulgu suzgec disinda kalirsa suzgecin ilk bulgusu gosterilir.
  const selected = shown.find((finding) => finding.id === params.finding) ?? shown[0]
  const position = selected ? shown.indexOf(selected) : -1

  function step(by: 1 | -1) {
    const next = shown[position + by]
    if (next) params.update({ finding: next.id })
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if ((event.target as HTMLElement).closest('input, textarea, select, dialog')) return
      if (event.key === 'j') step(1)
      if (event.key === 'k') step(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const newer = siblings.find(
    (run) => run.createdAt > analysis.createdAt && run.status === 'COMPLETED',
  )
  const completed = siblings.find((run) => run.status === 'COMPLETED' && run.id !== analysis.id)
  const empty = findings.length === 0

  return (
    <div className="detail">
      <RunHeader analysis={analysis} siblings={siblings} />

      {analysis.model === 'fake' && (
        <p className="detail-notice" data-tone="warning">
          Fake mode: these findings are not a real code review.
        </p>
      )}
      {analysis.status === 'COMPLETED' && newer && (
        <p className="detail-notice">
          A newer completed run exists for this pull request.{' '}
          <Link to={`/app/analyses/${newer.id}`}>Open the newest</Link>
        </p>
      )}

      {!empty && (
        <StageTabs
          tab={params.tab}
          panelId="detail-panel"
          findingLabel="Findings"
          onTab={(tab) => params.update({ tab: tab === 'finding' ? null : tab })}
        >
          <div className="detail-tools">
            <button
              type="button"
              className="ds-btn"
              data-icon
              aria-pressed={showList}
              aria-label="Findings list"
              title={showList ? 'Hide findings' : 'Show findings'}
              onClick={() => setShowList(!showList)}
            >
              <PanelLeftIcon />
            </button>
            <button
              type="button"
              className="ds-btn"
              data-icon
              aria-pressed={showAside}
              aria-label="Analysis details"
              title={showAside ? 'Hide details' : 'Show details'}
              onClick={() => setShowAside(!showAside)}
            >
              <PanelRightIcon />
            </button>
          </div>
        </StageTabs>
      )}

      <div
        className="detail-body"
        data-list={showList && !empty ? undefined : 'closed'}
        data-aside={showAside ? undefined : 'closed'}
      >
        {showList && !empty && (
          <FindingNav findings={findings} shown={shown} selectedId={selected?.id} params={params} />
        )}

        <div
          className="detail-panel"
          id="detail-panel"
          role={empty ? undefined : 'tabpanel'}
          aria-labelledby={empty ? undefined : `tab-${params.tab}`}
        >
          {analysis.status === 'FAILED' ? (
            <div className="detail-outcome" role="alert">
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
                <Link className="ds-btn" data-primary to={`/app/analyses/${completed.id}`}>
                  Open the latest completed run
                </Link>
              )}
            </div>
          ) : empty ? (
            <div className="detail-outcome">
              <h2>No findings</h2>
              <p>
                The model reported no security or logic problems in this change. This is not proof
                that the code is safe.
              </p>
            </div>
          ) : !selected ? (
            <div className="detail-outcome">
              <h2>Nothing matches the filter</h2>
              <p>Change or remove the filter to see the findings of this run.</p>
              <button
                type="button"
                className="ds-btn"
                onClick={() => params.update({ severity: null, category: null })}
              >
                Clear filters
              </button>
            </div>
          ) : params.tab === 'finding' ? (
            <FindingStage
              key={selected.id}
              finding={selected}
              repo={analysis.repo}
              headSha={analysis.headSha}
              position={position}
              total={shown.length}
              onStep={step}
            />
          ) : (
            <div className="detail-repair repair-lead" key={`${selected.id}-${params.tab}`}>
              {params.tab === 'patch' && <PatchPanel finding={selected} />}
              {params.tab === 'validation' && <ValidationPanel />}
              {params.tab === 'approval' && <ApprovalPanel headSha={analysis.headSha} />}
            </div>
          )}
        </div>

        {showAside && <RunAside analysis={analysis} finding={selected} siblings={siblings} />}
      </div>
    </div>
  )
}
