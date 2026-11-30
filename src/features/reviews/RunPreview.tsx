import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronIcon, CrossIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { RunState, SeverityMark, SeveritySplit } from '@/features/analyses/marks'
import { bySeverity } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

const SHOWN = 5

interface Props {
  run: AnalysisSummary
  detail: AnalysisDetail | undefined
  failed: boolean
  onClose: () => void
}

/** Listeden cikmadan analizin ozeti. Kod ve aciklama ayrinti sayfasindadir. */
export default function RunPreview({ run, detail, failed, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const findings = bySeverity(detail?.findings ?? [])
  const close = useRef(onClose)

  useEffect(() => {
    close.current = onClose
  })

  // Panel acilinca ya da baska analize gecince odak basliga gelir.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [run.id])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <button
        type="button"
        className="preview-scrim"
        tabIndex={-1}
        aria-label="Close preview"
        onClick={onClose}
      />
      <aside
        className="preview deck"
        data-severity={findings[0]?.severity}
        aria-labelledby="preview-title"
      >
        <header>
          <h2 id="preview-title" ref={heading} tabIndex={-1}>
            <span>#{run.prNumber}</span>
            <code>{shortSha(run.headSha)}</code>
          </h2>
          <button type="button" className="action" data-quiet data-icon onClick={onClose}>
            <CrossIcon />
            <span className="visually-hidden">Close preview</span>
          </button>
        </header>

        <div className="preview-body" key={run.id}>
          <p className="preview-meta">
            <RunState status={run.status} />
            <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
          </p>
          <p className="preview-repo">{run.repo}</p>

          {failed ? (
            <p className="preview-note" role="alert">
              This run did not load. Refresh the list, or open the review.
            </p>
          ) : !detail ? (
            <div className="preview-loading" role="status">
              <span className="visually-hidden">Loading preview</span>
              <span className="skeleton" />
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
          ) : detail.status === 'FAILED' ? (
            <div className="preview-failure">
              <strong>This run did not finish</strong>
              <p>{describeFailure(detail.errorCode)}</p>
              <code>{detail.errorCode}</code>
            </div>
          ) : findings.length === 0 ? (
            <p className="preview-note">The model reported no findings in this run.</p>
          ) : (
            <>
              <SeveritySplit findings={findings} />
              <ul className="preview-findings">
                {findings.slice(0, SHOWN).map((finding) => (
                  <li key={finding.id} data-severity={finding.severity}>
                    <Link to={`/app/analyses/${run.id}?finding=${finding.id}`}>
                      <SeverityMark severity={finding.severity} />
                      <span className="visually-hidden">{SEVERITY_LABEL[finding.severity]}: </span>
                      <span className="preview-title">{finding.title}</span>
                      <code>
                        {finding.file}, {formatLines(finding.lineStart, finding.lineEnd)}
                      </code>
                    </Link>
                  </li>
                ))}
              </ul>
              {findings.length > SHOWN && (
                <p className="preview-note">{findings.length - SHOWN} more in the review</p>
              )}
            </>
          )}

          {detail && (
            <dl className="preview-facts">
              <div>
                <dt>Model</dt>
                <dd>{detail.model ?? detail.provider}</dd>
              </div>
              {detail.latencyMs !== null && (
                <div>
                  <dt>Duration</dt>
                  <dd>{(detail.latencyMs / 1000).toFixed(1)} s</dd>
                </div>
              )}
              <div>
                <dt>Files not reviewed</dt>
                <dd>{detail.skippedFiles.length}</dd>
              </div>
            </dl>
          )}
        </div>

        <footer>
          <Link className="action" data-primary to={`/app/analyses/${run.id}`}>
            Open review
            <ChevronIcon />
          </Link>
          <span>
            <kbd className="kbd">Esc</kbd> closes
          </span>
        </footer>
      </aside>
    </>
  )
}
