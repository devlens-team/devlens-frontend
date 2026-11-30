import { Link } from 'react-router-dom'
import { ExternalIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { CAPABILITIES } from '@/features/capabilities'
import FindingDetail from '@/features/review-inspector/FindingDetail'
import FindingList from '@/features/review-inspector/FindingList'
import type { InspectorParams, Selection } from '@/features/review-inspector/selection'
import StageTabs from '@/features/review-inspector/StageTabs'
import ApprovalPanel from '@/features/repair/ApprovalPanel'
import PatchPanel from '@/features/repair/PatchPanel'
import PlannedAction from '@/features/repair/PlannedAction'
import ValidationPanel from '@/features/repair/ValidationPanel'

interface Props {
  params: InspectorParams
  selection: Selection
  pending: boolean
  failed: boolean
}

/** Secili analizin calisma alani: bulgu listesi ile kanit, aciklama ve ileride onarim adimlari. */
export default function InspectorStage({ params, selection, pending, failed }: Props) {
  const { run, detail, current } = selection
  const finding = current?.finding

  return (
    <div className="rw-stage">
      <FindingList
        key={run?.id}
        params={params}
        selection={selection}
        pending={pending}
        failed={failed}
      />

      <div className="rw-detail">
        <StageTabs
          tab={params.tab}
          panelId="stage-tabpanel"
          onTab={(tab) => params.update({ tab: tab === 'finding' ? null : tab })}
        />

        {run && (
          <p className="rw-run">
            <span>
              {run.repo} <b>#{run.prNumber}</b>
            </span>
            <code>{shortSha(run.headSha)}</code>
            <RunState status={run.status} />
            <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
          </p>
        )}
        {detail?.model === 'fake' && (
          <p className="rw-warning">Fake mode: these findings are not a real code review.</p>
        )}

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

        {run && (
          <footer className="rw-actions">
            <Link
              className="ds-btn"
              data-primary
              to={`/app/analyses/${run.id}${finding ? `?finding=${finding.id}` : ''}`}
            >
              {finding ? 'Inspect full finding' : 'Open full review'}
            </Link>
            {detail?.reviewUrl && (
              <a className="ds-btn" href={detail.reviewUrl} target="_blank" rel="noreferrer">
                <ExternalIcon />
                GitHub comment
              </a>
            )}
            <span className="rw-planned">
              {/* Onarim sekmeleri kendi eylemini gosterir. */}
              {params.tab === 'finding' && (
                <PlannedAction label="Generate patch" available={CAPABILITIES.patch} />
              )}
              <PlannedAction label="Re-run" available={CAPABILITIES.rerun} />
            </span>
          </footer>
        )}
      </div>
    </div>
  )
}
