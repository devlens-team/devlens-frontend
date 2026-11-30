import { Link } from 'react-router-dom'
import { ChevronIcon } from '@/components/icons'
import { formatDate, formatLines, shortSha } from '@/features/analyses/format'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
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
  const findings = (detail?.findings ?? []).toSorted(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
  )

  return (
    <section className="surface latest" aria-labelledby="latest-title">
      <header className="surface-head">
        <h2 id="latest-title">Latest completed review</h2>
      </header>

      {run === null ? (
        <p className="surface-empty">No run has completed yet.</p>
      ) : (
        <>
          <p className="latest-context">
            <b>
              {repoName(run.repo)} #{run.prNumber}
            </b>
            <code>{shortSha(run.headSha)}</code>
            <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
          </p>

          {run.findingCount === 0 ? (
            <p className="surface-empty">The model reported no findings in this run.</p>
          ) : failed ? (
            <p className="surface-empty" role="alert">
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
                  <span className="severity-bars" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <p className="latest-title">{finding.title}</p>
                  <p className="latest-meta">
                    <span className="latest-severity">{SEVERITY_LABEL[finding.severity]}</span>
                    <span>{finding.category.replaceAll('_', ' ')}</span>
                    <code>
                      {finding.file}, {formatLines(finding.lineStart, finding.lineEnd)}
                    </code>
                  </p>
                </li>
              ))}
            </ul>
          )}

          <footer>
            <Link className="latest-open" to={`/app/analyses/${run.id}`}>
              Inspect review
              <ChevronIcon />
            </Link>
            {findings.length > SHOWN && <span>{findings.length - SHOWN} more in the review</span>}
          </footer>
        </>
      )}
    </section>
  )
}
