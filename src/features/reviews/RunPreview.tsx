import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { CrossIcon, ExternalIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState, SeverityMark } from '@/features/analyses/marks'
import RerunButton from '@/features/analyses/RerunButton'
import { bySeverity, countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { CAPABILITIES } from '@/features/capabilities'
import type { PullRequestRuns } from '@/features/overview/model'
import FindingRow from '@/features/review-inspector/FindingRow'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

const REPAIR = [
  ['Suggested patch', CAPABILITIES.patch],
  ['Sandbox validation', CAPABILITIES.validation],
  ['Human approval', CAPABILITIES.approval],
] as const

interface Props {
  run: AnalysisSummary
  /** Analizin ait oldugu PR'in butun analizleri. */
  siblings: PullRequestRuns | undefined
  detail: AnalysisDetail | undefined
  failed: boolean
  onClose: () => void
}

/** Bu analiz PR'in gecmisinde nerede duruyor. */
function standing(run: AnalysisSummary, pullRequest: PullRequestRuns | undefined): string | null {
  if (!pullRequest) return null
  if (pullRequest.latestCompleted?.id === run.id) {
    return pullRequest.newerRunFailed
      ? 'Latest result of this pull request. A newer run failed.'
      : 'Latest result of this pull request.'
  }
  if (run.status === 'RUNNING') return 'This run is still in progress.'
  if (run.status === 'FAILED') return 'This run produced no result.'
  return 'An earlier result; a newer completed run exists.'
}

/** Listeden cikmadan analizin ozeti. Kod ve aciklama ayrinti sayfasindadir. */
export default function RunPreview({ run, siblings, detail, failed, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const findings = bySeverity(detail?.findings ?? [])
  const counts = countBySeverity(findings)
  const close = useRef(onClose)
  const repoUrl = githubRepoUrl(run.repo)
  // Yalnizca GitHub adresine baglanti verilir.
  const reviewUrl = detail?.reviewUrl?.startsWith('https://github.com/') ? detail.reviewUrl : null
  const where = standing(run, siblings)

  useEffect(() => {
    close.current = onClose
  })

  // Panel acilinca ya da baska analize gecince odak basliga gelir.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [run.id])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Acik bir iletisim kutusu ya da balon Esc'i kendisi kullanir.
      if (event.key === 'Escape' && !(event.target as HTMLElement).closest('dialog, .hint')) {
        close.current()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <button
        type="button"
        className="rv-scrim"
        tabIndex={-1}
        aria-label="Close preview"
        onClick={onClose}
      />
      <aside className="rv-preview" aria-labelledby="preview-title">
        <div>
          <header>
            <h2 id="preview-title" ref={heading} tabIndex={-1}>
              Pull request #{run.prNumber}
              <code>{shortSha(run.headSha)}</code>
            </h2>
            <button
              type="button"
              className="ds-btn"
              data-icon
              aria-label="Close preview"
              aria-keyshortcuts="Escape"
              title="Close (Esc)"
              onClick={onClose}
            >
              <CrossIcon />
            </button>
          </header>

          <div className="rv-preview-body" key={run.id}>
            <div className="rv-preview-meta">
              {run.prTitle && <p className="rv-preview-title">{run.prTitle}</p>}
              <p>{run.repo}</p>
              {run.prAuthor && (
                <p>
                  Opened by {run.prAuthor}
                  {run.headBranch && ` from ${run.headBranch}`}
                </p>
              )}
              <p>
                <RunState status={run.status} />
                <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
              </p>
              {where && <p>{where}</p>}
            </div>

            {failed ? (
              <p className="rv-preview-note" role="alert">
                This run did not load. Refresh the list, or open the review.
              </p>
            ) : !detail ? (
              <div className="rv-preview-loading" role="status">
                <span className="visually-hidden">Loading preview</span>
                <span className="skeleton" />
                <span className="skeleton" />
                <span className="skeleton" />
              </div>
            ) : detail.status === 'RUNNING' ? (
              <p className="rv-preview-note">
                This analysis is still running. Refresh to see the result.
              </p>
            ) : detail.status === 'FAILED' ? (
              <div className="rv-preview-failure">
                <h3>This run did not finish</h3>
                <p>{describeFailure(detail.errorCode)}</p>
                <code>{detail.errorCode}</code>
              </div>
            ) : findings.length === 0 ? (
              <p className="rv-preview-note">
                The model reported no findings in this run. This is not proof that the code is safe.
              </p>
            ) : (
              <>
                <ul className="rv-preview-counts" aria-label="Findings by severity">
                  {SEVERITIES.map((level) => (
                    <li key={level} data-severity={level} data-zero={!counts[level] || undefined}>
                      <b>{counts[level]}</b>
                      <span>
                        <SeverityMark severity={level} />
                        {SEVERITY_LABEL[level]}
                      </span>
                    </li>
                  ))}
                </ul>
                <ul className="rv-preview-findings">
                  {findings.map((finding) => (
                    <li key={finding.id}>
                      <FindingRow
                        finding={finding}
                        to={`/app/analyses/${run.id}?finding=${finding.id}`}
                      />
                    </li>
                  ))}
                </ul>
              </>
            )}

            {detail?.status === 'COMPLETED' && (
              <section>
                <h3>Analysis</h3>
                <dl>
                  <div>
                    <dt>Model</dt>
                    <dd>{detail.model ?? detail.provider}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>
                      {detail.latencyMs === null
                        ? '–'
                        : `${(detail.latencyMs / 1000).toFixed(1)} s`}
                    </dd>
                  </div>
                  <div>
                    <dt>Tokens in / out</dt>
                    <dd>
                      {detail.inputTokens?.toLocaleString('en-GB') ?? '–'} /{' '}
                      {detail.outputTokens?.toLocaleString('en-GB') ?? '–'}
                    </dd>
                  </div>
                  <div>
                    <dt>Files not reviewed</dt>
                    <dd>{detail.skippedFiles.length}</dd>
                  </div>
                </dl>
              </section>
            )}

            {findings.length > 0 && (
              <section>
                <h3>Repair</h3>
                <dl>
                  {REPAIR.map(([name, available]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd className="ds-tag">{available ? 'Available' : 'Planned'}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {(reviewUrl || repoUrl) && (
              <nav aria-label="Open on GitHub">
                {reviewUrl && (
                  <a href={reviewUrl} target="_blank" rel="noreferrer">
                    Review comment
                    <ExternalIcon />
                  </a>
                )}
                {repoUrl && (
                  <>
                    <a href={`${repoUrl}/pull/${run.prNumber}`} target="_blank" rel="noreferrer">
                      Pull request
                      <ExternalIcon />
                    </a>
                    <a href={`${repoUrl}/commit/${run.headSha}`} target="_blank" rel="noreferrer">
                      Commit
                      <ExternalIcon />
                    </a>
                  </>
                )}
              </nav>
            )}
          </div>

          <footer>
            <Link className="ds-btn" data-primary to={`/app/analyses/${run.id}`}>
              Open review
            </Link>
            {run.status !== 'RUNNING' && <RerunButton key={run.id} id={run.id} />}
          </footer>
        </div>
      </aside>
    </>
  )
}
