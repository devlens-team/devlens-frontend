import { useState } from 'react'
import { ExternalIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import PlannedAction from '@/features/repair/PlannedAction'
import { usePatch } from '@/features/repair/usePatch'
import type { Finding } from '@/types/api'
import type { Patch } from '@/types/repair'
import '@/styles/repair.css'

type CheckState = 'met' | 'missing' | 'planned' | 'info'

interface Check {
  title: string
  detail: string
  state: CheckState
  label: string
}

/** Onayin kosullari; son kontrol (PR basi) backend'de, yazmadan hemen once yapilir. */
function checksOf(patch: Patch | null): Check[] {
  const ready = patch?.status === 'READY'
  return [
    {
      title: 'A suggested patch',
      detail: ready
        ? 'Generated for this finding and checked against the reviewed code.'
        : 'Generate a patch on the Suggested patch tab first.',
      state: ready ? 'met' : 'missing',
      label: ready ? 'Ready' : 'Missing',
    },
    {
      title: 'Current source commit',
      detail: !ready
        ? 'The patch must be written for the latest reviewed commit of the pull request.'
        : patch.stale
          ? `Written for ${shortSha(patch.sourceSha)}, but a newer commit was reviewed. Generate it again.`
          : `Written for ${shortSha(patch.sourceSha)}. GitHub is checked again before posting.`,
      state: ready && !patch.stale ? 'met' : 'missing',
      label: ready && !patch.stale ? 'Current' : ready ? 'Outdated' : 'Missing',
    },
    {
      title: 'Sandbox validation',
      detail: 'Tests are not run on the patch yet. Read the change carefully before approving.',
      state: 'planned',
      label: 'Planned',
    },
    {
      title: 'Posted as a suggestion',
      detail:
        'DevLens does not commit. The patch is posted to the pull request, where its author commits it with one click.',
      state: 'info',
      label: 'No commit',
    },
  ]
}

const GITHUB = /^https:\/\/github\.com\//

/** Insan onayi: hazir duzeltme PR'a GitHub onerisi olarak yazilir. */
export default function ApprovalPanel({ finding }: { finding: Finding }) {
  const { state, patch, approving, approvalProblem, approve } = usePatch(finding.id)
  const [confirming, setConfirming] = useState(false)
  const checks = checksOf(patch)
  const approvable = checks.every((check) => check.state !== 'missing')
  const posted = patch?.approvedAt ? patch : null

  return (
    <div className="repair-panel">
      <header>
        <div>
          <h3>Approval</h3>
          <p>
            Nothing reaches the pull request until you read the patch and approve it. Approving
            posts it as a GitHub suggestion; nothing is committed for you.
          </p>
        </div>
      </header>

      {state.status === 'loading' && (
        <div className="skeleton" role="status" style={{ height: 180 }}>
          <span className="visually-hidden">Loading approval</span>
        </div>
      )}
      {state.status === 'error' && (
        <p className="repair-note" data-tone="problem" role="alert">
          The patch did not load. Refresh the page to try again.
        </p>
      )}

      {state.status === 'ok' && (
        <>
          <ol className="repair-checks">
            {checks.map((check) => (
              <li key={check.title} data-state={check.state}>
                <b>{check.title}</b>
                <span>{check.detail}</span>
                <small>{check.label}</small>
              </li>
            ))}
          </ol>

          {posted ? (
            <div className="repair-posted" role="status">
              <p>
                Posted to pull request #{posted.prNumber} by <b>{posted.approvedBy}</b>
                {posted.approvedAt && <> on {formatDate(posted.approvedAt)}</>}.
              </p>
              {posted.reviewUrl && GITHUB.test(posted.reviewUrl) && (
                <a className="ds-btn" href={posted.reviewUrl} target="_blank" rel="noreferrer">
                  Open on GitHub
                  <ExternalIcon />
                </a>
              )}
            </div>
          ) : confirming && patch ? (
            <div className="repair-confirm" role="group" aria-label="Confirm approval">
              <p>
                Post this patch as a review comment on pull request #{patch.prNumber} in{' '}
                <code>{patch.repo}</code>? Everyone with access to the repository will see it.
              </p>
              <div className="repair-actions">
                <button
                  type="button"
                  className="planned-action"
                  data-busy={approving || undefined}
                  disabled={approving}
                  onClick={approve}
                >
                  {approving ? 'Posting' : 'Post suggestion'}
                </button>
                <button
                  type="button"
                  className="ds-btn"
                  disabled={approving}
                  onClick={() => setConfirming(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="repair-actions">
              <button
                type="button"
                className="planned-action"
                disabled={!approvable}
                title={approvable ? undefined : 'A current, ready patch is required'}
                onClick={() => setConfirming(true)}
              >
                Approve and post to PR
              </button>
              <PlannedAction label="Commit to branch" available={false} />
            </div>
          )}

          {approvalProblem && (
            <p className="repair-note" data-tone="problem" role="alert">
              {approvalProblem}
            </p>
          )}
        </>
      )}
    </div>
  )
}
