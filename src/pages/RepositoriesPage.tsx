import { Link } from 'react-router-dom'
import { ChevronIcon, RepoIcon } from '@/components/icons'
import { formatDate } from '@/features/analyses/format'
import {
  analysesHref,
  groupByRepo,
  repoName,
  type RepoStats,
  useAnalyses,
} from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function RepositoriesPage() {
  const analyses = useAnalyses()
  useDocumentTitle('Repositories')
  const repos = analyses.status === 'ok' ? groupByRepo(analyses.data) : []

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">Reviewed repositories</p>
          <h1>
            Keep your codebase <span className="accent">safe.</span>
          </h1>
          <p>Repositories DevLens has reviewed, with their latest results.</p>
        </div>
      </div>

      {analyses.status === 'loading' && (
        <div className="repo-grid" role="status">
          <span className="visually-hidden">Loading repositories</span>
          {[0, 1, 2].map((card) => (
            <div key={card} className="skeleton" style={{ height: 210 }} />
          ))}
        </div>
      )}
      {analyses.status === 'error' && (
        <div className="message message-error" role="alert">
          <h2>Repositories did not load</h2>
          <p>Check that the backend is running, then reload the page.</p>
        </div>
      )}
      {analyses.status === 'ok' && (
        <>
          {repos.length > 0 && <Summary repos={repos} />}
          <ul className="repo-grid">
            {repos.map((stats) => (
              <li key={stats.repo}>
                <RepoCard stats={stats} />
              </li>
            ))}
            <li>
              <div className="repo-card repo-card-new">
                <span className="stat-icon">
                  <RepoIcon />
                </span>
                <h2>Connect a repository</h2>
                <p>
                  Install the DevLens GitHub App on a repository. Its pull requests are reviewed
                  from then on.
                </p>
              </div>
            </li>
          </ul>
          <p className="footnote">Based on the latest {analyses.data.length} reviews.</p>
        </>
      )}
    </>
  )
}

/** Biten analizlerin basari yuzdesi; henuz biten yoksa null. */
function successRate(finished: number, failed: number): number | null {
  return finished ? Math.round(((finished - failed) / finished) * 100) : null
}

function Summary({ repos }: { repos: RepoStats[] }) {
  const reviews = repos.reduce((sum, repo) => sum + repo.reviews, 0)
  const failed = repos.reduce((sum, repo) => sum + repo.failed, 0)
  const running = repos.reduce((sum, repo) => sum + repo.running, 0)
  const success = successRate(reviews - running, failed)
  const findings = repos.reduce((sum, repo) => sum + repo.findings, 0)
  const items = [
    ['Repositories', repos.length],
    ['Reviews', reviews],
    ['Findings', findings],
    ['Completion rate', success === null ? '–' : `${success}%`],
  ]

  return (
    <dl className="summary-strip panel">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function RepoCard({ stats }: { stats: RepoStats }) {
  const owner = stats.repo.slice(0, stats.repo.indexOf('/'))
  const success = successRate(stats.reviews - stats.running, stats.failed)

  return (
    <article className="repo-card">
      <div className="repo-card-head">
        <span className="stat-icon">
          <RepoIcon />
        </span>
        <div>
          <p className="repo-owner">{owner}</p>
          <h2>{repoName(stats.repo)}</h2>
        </div>
      </div>
      <p className="meter-label">
        <span>Reviews finished</span>
        <strong>{success === null ? '–' : `${success}%`}</strong>
      </p>
      <span className="meter" aria-hidden="true">
        <span style={{ width: `${success ?? 0}%` }} />
      </span>
      <dl className="repo-facts">
        <div>
          <dt>Reviews</dt>
          <dd>{stats.reviews}</dd>
        </div>
        <div>
          <dt>Findings</dt>
          <dd data-warn={stats.findings > 0}>{stats.findings}</dd>
        </div>
        <div>
          <dt>Last review</dt>
          <dd>
            <time dateTime={stats.lastReviewAt}>{formatDate(stats.lastReviewAt)}</time>
          </dd>
        </div>
      </dl>
      <Link className="panel-link" to={analysesHref(stats.repo)}>
        View reviews
        <span className="visually-hidden"> for {stats.repo}</span>
        <ChevronIcon />
      </Link>
    </article>
  )
}
