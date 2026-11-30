import type { KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { ExternalIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { CAPABILITIES } from '@/features/capabilities'
import FindingDetail from '@/features/review-inspector/FindingDetail'
import FindingList from '@/features/review-inspector/FindingList'
import {
  TABS,
  type InspectorParams,
  type Selection,
  type Tab,
} from '@/features/review-inspector/selection'
import ApprovalPanel from '@/features/repair/ApprovalPanel'
import PatchPanel from '@/features/repair/PatchPanel'
import PlannedAction from '@/features/repair/PlannedAction'
import ValidationPanel from '@/features/repair/ValidationPanel'

const TAB_LABEL: Record<Tab, string> = {
  finding: 'Findings',
  patch: 'Suggested patch',
  validation: 'Validation',
  approval: 'Approval',
}

const TAB_READY: Record<Tab, boolean> = {
  finding: true,
  patch: CAPABILITIES.patch,
  validation: CAPABILITIES.validation,
  approval: CAPABILITIES.approval,
}

interface Props {
  params: InspectorParams
  selection: Selection
  pending: boolean
  failed: boolean
}

/** Secili analizin calisma alani: bulgu listesi ile kanit, aciklama ve ileride onarim adimlari. */
export default function InspectorStage({ params, selection, pending, failed }: Props) {
  const { run, detail, current, pool } = selection
  const finding = current?.finding

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    event.preventDefault()
    const next = TABS[(TABS.indexOf(params.tab) + by + TABS.length) % TABS.length]
    params.update({ tab: next === 'finding' ? null : next })
    document.getElementById(`tab-${next}`)?.focus()
  }

  return (
    <div className="rw-stage ds-panel" data-severity={finding?.severity}>
      <header className="rw-head">
        <div>
          <h3>Finding inspector</h3>
          {run && (
            <p>
              <span>
                {run.repo} <b>#{run.prNumber}</b>
              </span>
              <code>{shortSha(run.headSha)}</code>
              <RunState status={run.status} />
              <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
            </p>
          )}
        </div>
        {run && (
          <div className="rw-actions">
            <PlannedAction label="Re-run" available={CAPABILITIES.rerun} />
            {detail?.reviewUrl && (
              <a
                className="ds-btn rw-comment"
                href={detail.reviewUrl}
                title="GitHub comment"
                target="_blank"
                rel="noreferrer"
              >
                <ExternalIcon />
                <span>GitHub comment</span>
              </a>
            )}
            <Link
              className="ds-btn"
              to={`/app/analyses/${run.id}${finding ? `?finding=${finding.id}` : ''}`}
            >
              Open full review
            </Link>
          </div>
        )}
      </header>

      <div className="rw-tabs" role="tablist" aria-label="Review steps" onKeyDown={onTabKey}>
        {TABS.map((tab) => (
          <button
            key={tab}
            id={`tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={params.tab === tab}
            aria-controls="stage-tabpanel"
            tabIndex={params.tab === tab ? 0 : -1}
            data-planned={!TAB_READY[tab] || undefined}
            onClick={() => params.update({ tab: tab === 'finding' ? null : tab })}
          >
            {TAB_LABEL[tab]}
            {tab === 'finding' && detail && <span className="rw-count">{pool.length}</span>}
            {!TAB_READY[tab] && <span className="visually-hidden">, planned</span>}
          </button>
        ))}
      </div>

      {detail?.model === 'fake' && (
        <p className="rw-warning">Fake mode: these findings are not a real code review.</p>
      )}

      <div className="rw-grid">
        <FindingList
          key={run?.id}
          params={params}
          selection={selection}
          pending={pending}
          failed={failed}
        />

        <div
          className="rw-body"
          id="stage-tabpanel"
          role="tabpanel"
          aria-labelledby={`tab-${params.tab}`}
          key={`${finding?.id ?? run?.id}-${params.tab}`}
        >
          {finding && detail ? (
            <>
              {params.tab === 'finding' && <FindingDetail finding={finding} run={detail} />}
              {params.tab === 'patch' && <PatchPanel finding={finding} />}
              {params.tab === 'validation' && <ValidationPanel />}
              {params.tab === 'approval' && <ApprovalPanel headSha={detail.headSha} />}
            </>
          ) : (
            <div className="rw-outcome">
              {!run ? (
                <p>No review to show.</p>
              ) : !detail ? (
                failed ? (
                  <p>This review did not load. Refresh to try again.</p>
                ) : (
                  <div className="skeleton" role="status">
                    <span className="visually-hidden">Loading review</span>
                  </div>
                )
              ) : detail.status === 'FAILED' ? (
                <>
                  <h4>This review did not finish</h4>
                  <p>{describeFailure(detail.errorCode)}</p>
                  <p>
                    Error code <code>{detail.errorCode}</code>
                  </p>
                  {detail.errorMessage && (
                    <details>
                      <summary>Technical message</summary>
                      <code>{detail.errorMessage}</code>
                    </details>
                  )}
                </>
              ) : detail.findings.length === 0 ? (
                <>
                  <h4>Clean review</h4>
                  <p>
                    The run completed and the model reported no security or logic problems. This is
                    not proof that the code is safe.
                  </p>
                </>
              ) : (
                <>
                  <h4>Nothing matches the filter</h4>
                  <p>Change or remove the filter to see the findings of this review.</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
