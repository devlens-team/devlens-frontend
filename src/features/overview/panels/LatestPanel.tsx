import { Link } from 'react-router-dom'
import { ExternalIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { bySeverity, countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'

/** En yeni tamamlanan analiz: ekranin tek acik renkli yuzeyi. */
export default function LatestPanel({
  overview,
  onSelect,
}: {
  overview: Overview
  onSelect: (id: string) => void
}) {
  const run = overview.latestRuns[0]
  const detail = overview.latest
  const top = detail ? bySeverity(detail.findings)[0] : undefined

  return (
    <section className="tile tile-latest" aria-labelledby="tile-latest">
      <header>
        <h2 id="tile-latest">Latest completed review</h2>
        {run && <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>}
      </header>

      {!run ? (
        <p className="tile-note">No run has completed yet.</p>
      ) : (
        <>
          <p className="latest-title">
            <b>
              {run.repo.slice(run.repo.indexOf('/') + 1)} #{run.prNumber}
            </b>
            <code>{shortSha(run.headSha)}</code>
          </p>

          <p className="latest-summary">
            {plural(run.findingCount, 'finding')}
            {detail?.latencyMs != null && ` in ${Math.round(detail.latencyMs / 1000)} seconds`}
            {detail &&
              (detail.skippedFiles.length === 0
                ? ', no files skipped'
                : `, ${plural(detail.skippedFiles.length, 'file')} skipped`)}
          </p>

          {top && (
            <p className="latest-top" lang="tr">
              {top.title}
            </p>
          )}

          {detail && detail.findings.length > 0 && (
            <ul className="latest-severity" aria-label="Findings by severity">
              {SEVERITIES.map((level) => {
                const count = countBySeverity(detail.findings)[level]
                return count === 0 ? null : (
                  <li key={level} data-severity={level}>
                    <SeverityMark severity={level} />
                    <b>{count}</b> {SEVERITY_LABEL[level].toLowerCase()}
                  </li>
                )
              })}
            </ul>
          )}

          <div className="latest-actions">
            <button type="button" onClick={() => onSelect(run.id)}>
              Inspect here
            </button>
            <Link to={`/app/analyses/${run.id}`}>Review Details</Link>
            {detail?.reviewUrl && (
              <a href={detail.reviewUrl} target="_blank" rel="noreferrer">
                GitHub comment
                <ExternalIcon />
              </a>
            )}
          </div>
        </>
      )}
    </section>
  )
}
