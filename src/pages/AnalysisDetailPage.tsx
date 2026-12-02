import { isAxiosError } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAnalysis } from '@/api/analysisApi'
import { describeFailure } from '@/features/analyses/failure'
import { bySeverity } from '@/features/analyses/metrics'
import RerunButton from '@/features/analyses/RerunButton'
import FindingNav from '@/features/inspect/FindingNav'
import FindingStage from '@/features/inspect/FindingStage'
import RunAside from '@/features/inspect/RunAside'
import RunHeader from '@/features/inspect/RunHeader'
import ApprovalPanel from '@/features/repair/ApprovalPanel'
import PatchPanel from '@/features/repair/PatchPanel'
import ValidationPanel from '@/features/repair/ValidationPanel'
import { useInspectorParams, type Tab } from '@/features/review-inspector/selection'
import StageTabs from '@/features/review-inspector/StageTabs'
import { isLiveRun, useWorkspace } from '@/features/workspace/workspace'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useWhileRunning } from '@/hooks/useWhileRunning'
import type { AnalysisDetail } from '@/types/api'
import '@/styles/workbench.css'
import '@/styles/inspect.css'

/** Her sekmenin ne icin oldugu, ilk kez gelen icin tek cumle. */
const TAB_HELP: Record<Tab, string> = {
  finding: 'Pick a finding on the left to see the code and why DevLens flagged it.',
  patch: 'The change DevLens proposes for the selected finding, next to the current code.',
  validation: 'The checks a proposed change must pass in an isolated sandbox.',
  approval: 'You decide whether a checked change is committed to the pull request.',
}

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
  return <Current key={analysis.data.id} loaded={analysis.data} />
}

/**
 * Suren analiz birkac saniyede bir kendiliginden, istenirse dugmeyle de yeniden okunur; ekran
 * yuklenme durumuna donmez.
 */
function Current({ loaded }: { loaded: AnalysisDetail }) {
  const { refresh } = useWorkspace()
  const [analysis, setAnalysis] = useState(loaded)

  function read() {
    // Okunamazsa eldeki kayit ekranda kalir; bir sonraki kontrolde yeniden denenir.
    getAnalysis(analysis.id).then(setAnalysis, () => {})
  }

  function check() {
    // Liste de yenilenir; analiz gecmisi ve diger ekranlar guncel kalir.
    refresh()
    read()
  }

  // Liste zaten suren analiz icin kendini yeniler; burada yalnizca bu kayit okunur.
  useWhileRunning(isLiveRun(analysis), read)

  return <Workspace analysis={analysis} onCheck={check} />
}

function errorText(error: unknown): string {
  const status = isAxiosError(error) ? error.response?.status : undefined
  // Gecersiz bicimdeki kimlik icin backend 400 dondurur.
  return status === 404 || status === 400
    ? 'Analysis not found. Choose one from the list of all reviews.'
    : 'Could not load the analysis. Check that the backend is running, then reload the page.'
}

function Workspace({ analysis, onCheck }: { analysis: AnalysisDetail; onCheck: () => void }) {
  const { analyses } = useWorkspace()
  // Secili bulgu, sekme ve suzgecler adreste durur.
  const params = useInspectorParams()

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
      <RunHeader analysis={analysis} />

      {analysis.model === 'fake' && (
        <p className="detail-notice" data-tone="warning">
          Fake mode: these findings are not a real code review.
        </p>
      )}
      {analysis.status === 'COMPLETED' && newer && (
        <p className="detail-notice">
          A newer completed analysis exists for this pull request.{' '}
          <Link to={`/app/analyses/${newer.id}`}>Open the newest</Link>
        </p>
      )}

      {!empty && (
        <div className="detail-steps">
          <StageTabs
            tab={params.tab}
            panelId="detail-panel"
            findingLabel="Findings"
            onTab={(tab) => params.update({ tab: tab === 'finding' ? null : tab })}
          />
          <p>{TAB_HELP[params.tab]}</p>
        </div>
      )}

      <div className="detail-body" data-empty={empty || undefined}>
        {!empty && (
          <FindingNav findings={findings} shown={shown} selectedId={selected?.id} params={params} />
        )}

        <div
          className="card detail-panel"
          id="detail-panel"
          role={empty ? undefined : 'tabpanel'}
          aria-labelledby={empty ? undefined : `tab-${params.tab}`}
        >
          {analysis.status === 'RUNNING' ? (
            <div className="detail-outcome" role="status">
              <h2>This analysis is still running</h2>
              <p>
                The model is reading the change. This can take a few minutes. This page updates by
                itself when it finishes.
              </p>
              <button type="button" className="ds-btn" data-primary onClick={onCheck}>
                Check again
              </button>
              {completed && (
                <Link className="ds-btn" to={`/app/analyses/${completed.id}`}>
                  Open the latest completed analysis
                </Link>
              )}
            </div>
          ) : analysis.status === 'FAILED' ? (
            <div className="detail-outcome" role="alert">
              <h2>This analysis did not finish</h2>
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
              <RerunButton key={analysis.id} id={analysis.id} primary />
              {completed && (
                <Link className="ds-btn" to={`/app/analyses/${completed.id}`}>
                  Open the latest completed analysis
                </Link>
              )}
            </div>
          ) : empty ? (
            <div className="detail-outcome">
              <h2>No problems reported</h2>
              <p>
                The model reported no security or logic problems in this change. This is not proof
                that the code is safe.
              </p>
            </div>
          ) : !selected ? (
            <div className="detail-outcome">
              <h2>Nothing matches the filter</h2>
              <p>Change or remove the filter to see the findings of this analysis.</p>
              <button
                type="button"
                className="ds-btn"
                onClick={() => params.update({ severity: null, category: null })}
              >
                Clear filter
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
              onPatch={() => params.update({ tab: 'patch' })}
            />
          ) : (
            <div className="detail-repair repair-lead" key={`${selected.id}-${params.tab}`}>
              {params.tab === 'patch' && <PatchPanel finding={selected} />}
              {params.tab === 'validation' && <ValidationPanel finding={selected} />}
              {params.tab === 'approval' && <ApprovalPanel finding={selected} />}
            </div>
          )}
        </div>

        <RunAside analysis={analysis} finding={selected} siblings={siblings} />
      </div>
    </div>
  )
}
