import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { listInstallations, type InstalledRepository, type Installations } from '@/api/githubApi'
import { ChevronIcon, ExternalIcon, RepoIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate } from '@/features/analyses/format'
import { RunState, SeverityCountSplit } from '@/features/analyses/marks'
import { categoryName } from '@/features/analyses/metrics'
import { repoHealth, runsByRepo, type RepoHealth } from '@/features/repositories/repoHealth'
import {
  analysesHref,
  groupByRepo,
  githubRepoUrl,
  repoName,
  type RepoStats,
  useWorkspace,
} from '@/features/workspace/workspace'
import { useApiData, type ApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import '@/styles/pages-glass.css'

interface RepoEntry {
  stats: RepoStats
  health: RepoHealth
}

export default function RepositoriesPage() {
  const { analyses, attempt } = useWorkspace()
  useDocumentTitle('Repositories')
  // Ustteki Refresh dugmesi kurulu repolari da yeniden ister.
  const loadInstallations = useCallback(
    (signal: AbortSignal) => {
      void attempt
      return listInstallations(signal)
    },
    [attempt],
  )
  const installations = useApiData(loadInstallations)
  const repos: RepoEntry[] = []
  if (analyses.status === 'ok') {
    const runs = runsByRepo(analyses.data)
    for (const stats of groupByRepo(analyses.data)) {
      repos.push({ stats, health: repoHealth(runs.get(stats.repo) ?? []) })
    }
  }
  const reviewed = new Set(repos.map((entry) => entry.stats.repo.toLowerCase()))
  const waiting =
    installations.status === 'ok'
      ? installations.data.repositories.filter(
          (repository) => !reviewed.has(repository.fullName.toLowerCase()),
        )
      : []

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
            <div key={card} className="skeleton" style={{ height: 300 }} />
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
          {repos.length + waiting.length > 0 && <Summary repos={repos} waiting={waiting.length} />}
          <ul className="repo-grid">
            {repos.map((entry) => (
              <li key={entry.stats.repo}>
                <RepoCard {...entry} />
              </li>
            ))}
            {waiting.map((repository) => (
              <li key={repository.fullName}>
                <WaitingCard repository={repository} />
              </li>
            ))}
            <li>
              <ConnectCard installations={installations} />
            </li>
          </ul>
          <p className="footnote">
            Based on the latest {analyses.data.length} reviews. Open findings count only the latest
            finished review of each pull request.
          </p>
        </>
      )}
    </>
  )
}

/** Kurulum adresi backend'in kullandigi GitHub App'ten gelir; App ayarli degilse kart bilgi verir. */
function ConnectCard({ installations }: { installations: ApiData<Installations> }) {
  const info = installations.status === 'ok' ? installations.data : null
  const installUrl =
    info?.installUrl && /^https:\/\/github\.com\//.test(info.installUrl) ? info.installUrl : null
  let note: string | null = null
  if (installations.status === 'error') note = 'The backend could not be asked for the app link.'
  else if (info && !info.appConfigured)
    note = 'The backend is not using a GitHub App, so there is nothing to install.'
  else if (info?.error) note = 'GitHub did not answer. Installed repositories may be missing.'

  const body = (
    <>
      <span className="stat-icon">
        <RepoIcon />
      </span>
      <h2>Connect a repository</h2>
      <p>
        Install the DevLens GitHub App on a repository. Its pull requests are reviewed from then on.
      </p>
      {note && <p className="repo-card-note">{note}</p>}
    </>
  )

  if (!installUrl) return <div className="repo-card repo-card-new">{body}</div>

  return (
    <a
      className="repo-card repo-card-new repo-card-link"
      href={installUrl}
      target="_blank"
      rel="noreferrer"
    >
      {body}
      <span className="panel-link">
        Install on GitHub
        <span className="visually-hidden"> (opens in a new tab)</span>
        <ExternalIcon />
      </span>
    </a>
  )
}

/** App'in kurulu oldugu ama henuz hic PR'i analiz edilmemis repo. */
function WaitingCard({ repository }: { repository: InstalledRepository }) {
  const owner = repository.fullName.slice(0, repository.fullName.indexOf('/'))
  const githubUrl = githubRepoUrl(repository.fullName)

  return (
    <article className="repo-card repo-card-waiting">
      <div className="repo-card-head">
        <span className="stat-icon">
          <RepoIcon />
        </span>
        <div>
          <p className="repo-owner">{owner}</p>
          <h2>{repoName(repository.fullName)}</h2>
        </div>
        <span className="repo-badge">{repository.isPrivate ? 'Private' : 'Public'}</span>
      </div>
      <p className="repo-quiet">
        Connected. DevLens reviews the next pull request opened or updated here.
      </p>
      {githubUrl && (
        <a className="panel-link" href={githubUrl} target="_blank" rel="noreferrer">
          Open on GitHub
          <span className="visually-hidden"> (opens in a new tab)</span>
          <ExternalIcon />
        </a>
      )}
    </article>
  )
}

/** Biten analizlerin basari yuzdesi; henuz biten yoksa null. */
function successRate(finished: number, failed: number): number | null {
  return finished ? Math.round(((finished - failed) / finished) * 100) : null
}

function Summary({ repos, waiting }: { repos: RepoEntry[]; waiting: number }) {
  const sum = (pick: (entry: RepoEntry) => number) =>
    repos.reduce((total, entry) => total + pick(entry), 0)
  const reviews = sum((entry) => entry.stats.reviews)
  const failed = sum((entry) => entry.stats.failed)
  const running = sum((entry) => entry.stats.running)
  const success = successRate(reviews - running, failed)
  const items = [
    ['Repositories', repos.length + waiting],
    ['Reviews', reviews],
    ['Open findings', sum((entry) => entry.health.openTotal)],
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

const SHOWN_CATEGORIES = 3

function RepoCard({ stats, health }: RepoEntry) {
  const owner = stats.repo.slice(0, stats.repo.indexOf('/'))
  const { latest } = health
  const hasSettled = stats.reviews - stats.running - stats.failed > 0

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
        <RunState status={latest.status} />
      </div>

      <section className="repo-section" aria-label="Open findings">
        <p className="meter-label">
          <span>Open findings</span>
          <strong data-zero={health.openTotal === 0 || undefined}>
            {hasSettled ? health.openTotal : '–'}
          </strong>
        </p>
        {health.openTotal > 0 ? (
          <SeverityCountSplit counts={health.open} />
        ) : (
          <p className="repo-quiet">
            {hasSettled ? 'No open findings in the latest reviews.' : 'No finished review yet.'}
          </p>
        )}
        {health.categories.length > 0 && (
          <ul className="repo-categories" aria-label="Most common categories">
            {health.categories.slice(0, SHOWN_CATEGORIES).map(({ code, count }) => (
              <li key={code}>
                {categoryName(code)} <b>{count}</b>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link className="repo-latest" to={`/app/analyses/${latest.id}`}>
        <span className="repo-latest-label">Latest pull request</span>
        <span className="repo-latest-title">
          {latest.prTitle ? (
            <>
              <b>#{latest.prNumber}</b> {latest.prTitle}
            </>
          ) : (
            `Pull request #${latest.prNumber}`
          )}
        </span>
        <span className="repo-latest-meta">
          {latest.prAuthor && <>by {latest.prAuthor} · </>}
          <time dateTime={latest.createdAt}>{formatDate(latest.createdAt)}</time>
        </span>
      </Link>

      {latest.status === 'FAILED' && (
        <p className="repo-failure" role="note">
          {describeFailure(latest.errorCode)}
        </p>
      )}

      <dl className="repo-facts">
        <div>
          <dt>Reviews</dt>
          <dd>{stats.reviews}</dd>
        </div>
        <div>
          <dt>Pull requests</dt>
          <dd>{health.pullRequests}</dd>
        </div>
        <div>
          <dt>Failed</dt>
          <dd data-warn={stats.failed > 0}>{stats.failed}</dd>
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
