import { Link } from 'react-router-dom'
import { ChevronIcon } from '@/components/icons'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { bySeverity } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { repoName } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

const SHOWN = 3

interface Props {
  run: AnalysisSummary | null
  detail: AnalysisDetail | undefined
  failed: boolean
}

/** Son tamamlanan analizin kisa ozeti; aciklama ve kod ayrinti sayfasindadir. */
export default function LatestReview({ run, detail, failed }: Props) {
  const findings = bySeverity(detail?.findings ?? [])

  return (
    <section
      className="deck latest"
      data-severity={findings[0]?.severity}
      aria-labelledby="latest-title"
    >
      <header className="deck-head">
        <h2 id="latest-title">Latest completed review</h2>
        {run && (
          <Link to={`/app/analyses/${run.id}`}>
            Inspect review
            <ChevronIcon />
          </Link>
        )}
      </header>

      {run === null ? (
        <p className="deck-empty">No run has completed yet.</p>
      ) : (
        <>
          <p className="latest-context">
            <b>#{run.prNumber}</b>
            <span>
              {repoName(run.repo)}
              <code>{shortSha(run.headSha)}</code>
              <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
            </span>
          </p>

          {run.findingCount === 0 ? (
            <p className="deck-empty">The model reported no findings in this run.</p>
          ) : failed ? (
            <p className="deck-empty" role="alert">
              The findings did not load. Refresh, or open the review.
            </p>
          ) : !detail ? (
            <div className="latest-loading" role="status">
              <span className="visually-hidden">Loading findings</span>
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
          ) : (
            <ul>
              {findings.slice(0, SHOWN).map((finding) => (
                <li key={finding.id} data-severity={finding.severity}>
                  <Link to={`/app/analyses/${run.id}?finding=${finding.id}`}>
                    <SeverityMark severity={finding.severity} />
                    <span className="latest-title">{finding.title}</span>
                    <span className="latest-meta">
                      <b>{SEVERITY_LABEL[finding.severity]}</b>
                      <span>{finding.category.replaceAll('_', ' ')}</span>
                      <code>
                        {finding.file}, {formatLines(finding.lineStart, finding.lineEnd)}
                      </code>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {findings.length > SHOWN && (
            <p className="latest-more">{findings.length - SHOWN} more in the review</p>
          )}
        </>
      )}
    </section>
  )
}
