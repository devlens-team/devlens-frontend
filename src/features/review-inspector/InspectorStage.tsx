import { Link } from 'react-router-dom'
import { ChevronIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import FindingDetail from '@/features/review-inspector/FindingDetail'
import FindingList from '@/features/review-inspector/FindingList'
import type { InspectorParams, Selection } from '@/features/review-inspector/selection'
import StageTabs from '@/features/review-inspector/StageTabs'
import ApprovalPanel from '@/features/repair/ApprovalPanel'
import PatchPanel from '@/features/repair/PatchPanel'
import ValidationPanel from '@/features/repair/ValidationPanel'

interface Props {
  params: InspectorParams
  selection: Selection
  pending: boolean
  failed: boolean
}

/** Secili analizin bulgusu: sekmeler, bulgu secimi, kanit ve ayrintiya gecis. */
export default function InspectorStage({ params, selection, pending, failed }: Props) {
  const { run, detail, current, shown } = selection
  const finding = current?.finding

  return (
    <div className="card rw-detail">
      <StageTabs
        tab={params.tab}
        panelId="stage-tabpanel"
        findingLabel={detail || params.across ? `Findings (${shown.length})` : 'Findings'}
        onTab={(tab) => params.update({ tab: tab === 'finding' ? null : tab })}
      />

      {detail?.model === 'fake' && (
        <p className="rw-warning">Fake mode: these findings are not a real code review.</p>
      )}

      <div
        className="rw-body"
        id="stage-tabpanel"
        role="tabpanel"
        aria-labelledby={`tab-${params.tab}`}
      >
        {params.tab === 'finding' && <FindingList params={params} selection={selection} />}

        {finding && detail ? (
          <div className="rw-content" key={`${finding.id}-${params.tab}`}>
            {params.tab === 'finding' && <FindingDetail finding={finding} run={detail} />}
            {params.tab === 'patch' && <PatchPanel finding={finding} />}
            {params.tab === 'validation' && <ValidationPanel finding={finding} />}
            {params.tab === 'approval' && <ApprovalPanel finding={finding} />}
          </div>
        ) : (
          <div className="rw-outcome">
            {!run ? (
              <p>No review to show.</p>
            ) : !detail ? (
              failed && !pending ? (
                <p>This review did not load. Refresh to try again.</p>
              ) : (
                <div className="skeleton" role="status">
                  <span className="visually-hidden">Loading review</span>
                </div>
              )
            ) : detail.status === 'RUNNING' ? (
              <>
                <h4>This analysis is still running</h4>
                <p>Refresh to see the result.</p>
              </>
            ) : detail.status === 'FAILED' ? (
              <>
                <h4>This analysis did not finish</h4>
                <p>{describeFailure(detail.errorCode)}</p>
                <p>
                  Error code <code>{detail.errorCode}</code>
                </p>
              </>
            ) : detail.findings.length === 0 ? (
              <>
                <h4>No problems reported</h4>
                <p>
                  The analysis finished and found no security or logic problems. This is not proof
                  that the code is safe.
                </p>
              </>
            ) : (
              <>
                <h4>Nothing matches the filter</h4>
                <p>Clear the filter to see the findings of this review.</p>
              </>
            )}
          </div>
        )}
      </div>

      {run && (
        <footer className="rw-actions">
          <p>
            Pull request #{run.prNumber} in {run.repo}
          </p>
          <Link
            className="ds-btn"
            data-primary
            to={`/app/analyses/${run.id}${finding ? `?finding=${finding.id}` : ''}`}
          >
            {finding ? 'Inspect finding' : 'Open full review'}
            <ChevronIcon />
          </Link>
        </footer>
      )}
    </div>
  )
}
