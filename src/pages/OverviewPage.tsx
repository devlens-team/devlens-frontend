import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getAnalysis } from '@/api/analysisApi'
import { AlertIcon, ChevronIcon, CodeIcon, ShieldIcon, ZapIcon } from '@/components/icons'
import FindingInspector from '@/features/analyses/FindingInspector'
import { formatDate, shortSha } from '@/features/analyses/format'
import StatusBadge from '@/features/analyses/StatusBadge'
import { useAnalyses } from '@/features/workspace/workspace'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'

const ACTIVITY_DAYS = 10

export default function OverviewPage() {
  const analyses = useAnalyses()
  useDocumentTitle('Overview')

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <span className="live-tag">Live</span>
            Automatic review
          </p>
          <h1>
            Pull requests, <span className="accent">under the lens.</span>
          </h1>
          <p>
            Security and logic review for every change, with each finding checked against the diff.
          </p>
        </div>
      </div>

      {analyses.status === 'loading' && (
        <div className="stat-grid" role="status">
          <span className="visually-hidden">Loading overview</span>
          {[0, 1, 2, 3].map((card) => (
            <div key={card} className="skeleton" style={{ height: 150 }} />
          ))}
        </div>
      )}
      {analyses.status === 'error' && (
        <div className="message message-error" role="alert">
          <h2>The overview did not load</h2>
          <p>Check that the backend is running, then reload the page.</p>
        </div>
      )}
      {analyses.status === 'ok' && analyses.data.length === 0 && (
        <div className="message">
          <h2>No reviews yet</h2>
          <p>Open a pull request in a connected repository and its review will appear here.</p>
        </div>
      )}
      {analyses.status === 'ok' && analyses.data.length > 0 && (
        <>
          <Stats analyses={analyses.data} />
          <div className="overview-grid">
            <RecentReviews analyses={analyses.data} />
            <LatestReview analyses={analyses.data} />
          </div>
          <p className="footnote">Figures cover the latest {analyses.data.length} reviews.</p>
        </>
      )}
    </>
  )
}

function Stats({ analyses }: { analyses: AnalysisSummary[] }) {
  const completed = analyses.filter((analysis) => analysis.status === 'COMPLETED')
  const failed = analyses.length - completed.length
  const findings = completed.reduce((sum, analysis) => sum + analysis.findingCount, 0)
  const withFindings = completed.filter((analysis) => analysis.findingCount > 0).length
  const pullRequests = new Set(analyses.map((analysis) => `${analysis.repo}#${analysis.prNumber}`))
  const successRate = Math.round((completed.length / analyses.length) * 100)

  return (
    <dl className="stat-grid">
      <div className="stat-card">
        <dt>
          <span className="stat-icon">
            <CodeIcon />
          </span>
          Pull requests reviewed
        </dt>
        <dd>
          <span className="stat-value">{pullRequests.size}</span>
          <span className="stat-note">{analyses.length} reviews in total</span>
          <ActivityBars analyses={analyses} />
        </dd>
      </div>
      <div className="stat-card">
        <dt>
          <span className="stat-icon" data-tone="warning">
            <AlertIcon />
          </span>
          Findings reported
        </dt>
        <dd>
          <span className="stat-value">{findings}</span>
          <span className="stat-note">
            In {withFindings} of {completed.length} completed reviews
          </span>
        </dd>
      </div>
      <div className="stat-card">
        <dt>
          <span className="stat-icon" data-tone="ok">
            <ShieldIcon />
          </span>
          Success rate
        </dt>
        <dd>
          <span className="stat-value">{successRate}%</span>
          <span className="meter" aria-hidden="true">
            <span style={{ width: `${successRate}%` }} />
          </span>
          <span className="stat-note">
            {completed.length} of {analyses.length} reviews finished
          </span>
        </dd>
      </div>
      <div className="stat-card">
        <dt>
          <span className="stat-icon" data-tone={failed > 0 ? 'danger' : undefined}>
            <ZapIcon />
          </span>
          Failed reviews
        </dt>
        <dd>
          <span className="stat-value">{failed}</span>
          <span className="stat-note">
            {failed > 0 ? 'Open a failed review to see why' : 'Every review finished'}
          </span>
        </dd>
      </div>
    </dl>
  )
}

/** En son analizden geriye gun gun analiz sayisi. Gorsel ozet; ayni bilgi metin olarak da verilir. */
function ActivityBars({ analyses }: { analyses: AnalysisSummary[] }) {
  // Pencere en son analizin gunuyle biter; render sirasinda saate bakilmaz.
  const today = new Date(analyses[0].createdAt)
  today.setHours(0, 0, 0, 0)
  const days = Array.from({ length: ACTIVITY_DAYS }, (_, index) => {
    const start = new Date(today)
    start.setDate(today.getDate() - (ACTIVITY_DAYS - 1 - index))
    const end = new Date(start)
    end.setDate(start.getDate() + 1)
    return analyses.filter((analysis) => {
      const time = new Date(analysis.createdAt)
      return time >= start && time < end
    }).length
  })
  const highest = Math.max(1, ...days)
  const recent = days.reduce((sum, count) => sum + count, 0)

  return (
    <span className="activity">
      <span className="activity-bars" aria-hidden="true">
        {days.map((count, index) => (
          <span
            key={index}
            style={{ height: `${Math.max(8, (count / highest) * 100)}%` }}
            data-empty={count === 0}
          />
        ))}
      </span>
      <span className="visually-hidden">
        {recent} reviews in the {ACTIVITY_DAYS} days up to the latest one
      </span>
    </span>
  )
}

function RecentReviews({ analyses }: { analyses: AnalysisSummary[] }) {
  return (
    <section className="panel" aria-labelledby="recent-title">
      <div className="panel-head">
        <div>
          <h2 id="recent-title">Recent reviews</h2>
          <p>Latest updates first</p>
        </div>
        <Link className="panel-link" to="/app/analyses">
          View all
          <ChevronIcon />
        </Link>
      </div>
      <ul className="review-list">
        {analyses.slice(0, 5).map((analysis) => (
          <li key={analysis.id}>
            <Link className="review-item" to={`/app/analyses/${analysis.id}`}>
              <span className="review-title">
                {analysis.repo} <span>#{analysis.prNumber}</span>
              </span>
              <span className="review-meta">
                <code>{shortSha(analysis.headSha)}</code>
                <time dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
              </span>
              <span className="review-tags">
                <StatusBadge status={analysis.status} />
                {analysis.status === 'COMPLETED' && (
                  <span className="count-tag" data-empty={analysis.findingCount === 0}>
                    {analysis.findingCount} {analysis.findingCount === 1 ? 'finding' : 'findings'}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** En son bulgu cikan analiz; yoksa en son analiz. Bulgular sagdaki incelemecide acilir. */
function LatestReview({ analyses }: { analyses: AnalysisSummary[] }) {
  const latest =
    analyses.find((analysis) => analysis.status === 'COMPLETED' && analysis.findingCount > 0) ??
    analyses[0]
  const load = useCallback((signal: AbortSignal) => getAnalysis(latest.id, signal), [latest.id])
  const detail = useApiData(load)

  return (
    <section className="panel panel-wide" aria-labelledby="latest-title">
      <div className="panel-head">
        <div>
          <h2 id="latest-title">Latest findings</h2>
          <p>
            {latest.repo} #{latest.prNumber},{' '}
            <time dateTime={latest.createdAt}>{formatDate(latest.createdAt)}</time>
          </p>
        </div>
        <Link className="panel-link" to={`/app/analyses/${latest.id}`}>
          Open review
          <ChevronIcon />
        </Link>
      </div>
      {detail.status === 'loading' && <div className="skeleton panel-skeleton" role="status" />}
      {detail.status === 'error' && (
        <p className="panel-empty" role="alert">
          This review did not load. Open it from the list to try again.
        </p>
      )}
      {detail.status === 'ok' &&
        (detail.data.findings.length > 0 ? (
          <FindingInspector findings={detail.data.findings} />
        ) : (
          <p className="panel-empty">No findings in this review.</p>
        ))}
    </section>
  )
}
