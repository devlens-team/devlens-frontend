import type { KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { DownIcon, ExternalIcon, UpIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatLines, shortSha } from '@/features/analyses/format'
import { RunState, SeverityMark } from '@/features/analyses/marks'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { CAPABILITIES } from '@/features/capabilities'
import CodeEvidence from '@/features/code/CodeEvidence'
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
import type { AnalysisDetail, Finding } from '@/types/api'

const TAB_LABEL: Record<Tab, string> = {
  finding: 'Finding',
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
  onStep: (step: 1 | -1) => void
}

/** Secili bulgunun calisma alani: kanit, aciklama ve ileride onarim adimlari. */
export default function InspectorStage({ params, selection, onStep }: Props) {
  const { run, detail, current, position, shown } = selection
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
    <div className="stage-pane" data-severity={finding?.severity}>
      {run && (
        <header className="stage-context">
          <div>
            <p>
              <b>
                {run.repo} #{run.prNumber}
              </b>
              <code>{shortSha(run.headSha)}</code>
              <RunState status={run.status} />
            </p>
          </div>
          <div className="stage-context-actions">
            <PlannedAction label="Re-run analysis" available={CAPABILITIES.rerun} />
            {detail?.reviewUrl && (
              <a className="stage-link" href={detail.reviewUrl} target="_blank" rel="noreferrer">
                <ExternalIcon />
                GitHub comment
              </a>
            )}
            <Link
              className="stage-link"
              data-primary
              to={`/app/analyses/${run.id}${finding ? `?finding=${finding.id}` : ''}`}
            >
              Open Review Details
            </Link>
          </div>
        </header>
      )}

      {detail?.model === 'fake' && (
        <p className="stage-warning">Fake mode: these findings are not a real code review.</p>
      )}

      {finding && detail ? (
        <>
          <div className="stage-bar">
            <div
              className="stage-tabs"
              role="tablist"
              aria-label="Review steps"
              onKeyDown={onTabKey}
            >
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
                  {!TAB_READY[tab] && <span className="visually-hidden">, planned</span>}
                </button>
              ))}
            </div>
            <div className="stage-steps">
              <span>
                {position + 1} of {shown.length}
              </span>
              <button
                type="button"
                aria-label="Previous finding (K)"
                title="Previous finding (K)"
                disabled={position <= 0}
                onClick={() => onStep(-1)}
              >
                <UpIcon />
              </button>
              <button
                type="button"
                aria-label="Next finding (J)"
                title="Next finding (J)"
                disabled={position >= shown.length - 1}
                onClick={() => onStep(1)}
              >
                <DownIcon />
              </button>
            </div>
          </div>

          <div
            className="stage-body"
            id="stage-tabpanel"
            role="tabpanel"
            aria-labelledby={`tab-${params.tab}`}
            key={`${finding.id}-${params.tab}`}
          >
            {params.tab === 'finding' && <FindingDetail finding={finding} run={detail} />}
            {params.tab === 'patch' && <PatchPanel finding={finding} />}
            {params.tab === 'validation' && <ValidationPanel />}
            {params.tab === 'approval' && <ApprovalPanel headSha={detail.headSha} />}
          </div>
        </>
      ) : (
        <div className="stage-outcome">
          {!run ? (
            <p>No review to show.</p>
          ) : !detail ? (
            <div className="skeleton" role="status">
              <span className="visually-hidden">Loading review</span>
            </div>
          ) : detail.status === 'FAILED' ? (
            <>
              <h3>This review did not finish</h3>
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
              <h3>No findings</h3>
              <p>
                The model reported no security or logic problems in this change. This is not proof
                that the code is safe.
              </p>
            </>
          ) : (
            <>
              <h3>Nothing matches the filter</h3>
              <p>Change or remove the filter to see the findings of this run.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function FindingDetail({ finding, run }: { finding: Finding; run: AnalysisDetail }) {
  const confidence = Math.round(finding.confidence * 100)
  return (
    <div className="finding-detail">
      <div className="finding-heading">
        <p>
          <SeverityMark severity={finding.severity} />
          <b>{SEVERITY_LABEL[finding.severity]}</b>
          <span>{categoryName(finding.category)}</span>
        </p>
        <h3>{finding.title}</h3>
      </div>

      <CodeEvidence finding={finding} repo={run.repo} headSha={run.headSha} />

      <div className="finding-explain">
        <section aria-labelledby="explain-title">
          <h4 id="explain-title">DevLens explanation</h4>
          <p>{finding.explanation}</p>
        </section>
        <dl>
          <div className="finding-confidence">
            <dt>Model-reported confidence</dt>
            <dd>
              {confidence}%
              <span aria-hidden="true">
                <i style={{ width: `${confidence}%` }} />
              </span>
              <small>The model's own estimate, not a measured accuracy.</small>
            </dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{formatLines(finding.lineStart, finding.lineEnd)}</dd>
          </div>
          <div>
            <dt>Model</dt>
            <dd>{run.model ?? run.provider}</dd>
          </div>
          <div>
            <dt>Prompt</dt>
            <dd>{run.promptVersion}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
