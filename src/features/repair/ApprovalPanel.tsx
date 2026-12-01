import { shortSha } from '@/features/analyses/format'
import { CAPABILITIES } from '@/features/capabilities'
import PlannedAction from '@/features/repair/PlannedAction'
import '@/styles/repair.css'

interface Props {
  headSha: string
  onApprove?: () => void
  onCommit?: () => void
}

/** Insan onayi ve commit: kosullar listelenir, eylemler backend hazir olana kadar kapalidir. */
export default function ApprovalPanel({ headSha, onApprove, onCommit }: Props) {
  return (
    <div className="repair-panel">
      <header>
        <div>
          <h3>Approval and commit</h3>
          <p>
            Nothing reaches the branch without you reading and approving the patch. Every commit is
            recorded in an audit log.
          </p>
        </div>
      </header>

      <ol className="repair-checks">
        <li>
          <b>A suggested patch</b>
          <span>Generated for this finding.</span>
          <small>Required</small>
        </li>
        <li>
          <b>Passing validation</b>
          <span>Every sandbox check succeeded for that patch.</span>
          <small>Required</small>
        </li>
        <li>
          <b>A branch in the same repository</b>
          <span>Commits are only made to the pull request branch of this repository.</span>
          <small>Required</small>
        </li>
        <li>
          <b>Current source commit</b>
          <span>
            The pull request head still matches <code>{shortSha(headSha)}</code>; a stale patch is
            not applied.
          </span>
          <small>Required</small>
        </li>
      </ol>

      <div className="repair-actions">
        <PlannedAction
          label="Approve patch"
          available={CAPABILITIES.approval}
          onClick={onApprove}
        />
        <PlannedAction
          label="Commit to branch"
          available={CAPABILITIES.approval}
          onClick={onCommit}
        />
      </div>
    </div>
  )
}
