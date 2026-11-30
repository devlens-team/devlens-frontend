import { Link } from 'react-router-dom'
import { ArrowLeftIcon, ExternalIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState, RunTrace } from '@/features/analyses/marks'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

interface Props {
  analysis: AnalysisDetail
  /** Ayni PR'in listede bilinen analizleri, eskiden yeniye. */
  siblings: AnalysisSummary[]
}

/** Inceleme baglami: hangi PR, hangi analiz, diger analizler ve GitHub. */
export default function RunHeader({ analysis, siblings }: Props) {
  const repoUrl = githubRepoUrl(analysis.repo)
  // Yalnizca GitHub adresine baglanti verilir.
  const reviewUrl = analysis.reviewUrl?.startsWith('https://github.com/')
    ? analysis.reviewUrl
    : null
  const position = siblings.findIndex((run) => run.id === analysis.id)
  const links = [
    reviewUrl && { href: reviewUrl, label: 'Review comment', primary: true },
    repoUrl && { href: `${repoUrl}/pull/${analysis.prNumber}`, label: 'Pull request' },
    repoUrl && { href: `${repoUrl}/commit/${analysis.headSha}`, label: 'Commit' },
  ].filter(Boolean) as { href: string; label: string; primary?: boolean }[]

  return (
    <header className="run-head deck">
      <Link className="action" data-quiet data-icon to="/app/analyses" title="All reviews">
        <ArrowLeftIcon />
        <span className="visually-hidden">All reviews</span>
      </Link>

      <div className="run-identity">
        <h1>
          <span className="visually-hidden">{analysis.repo} pull request </span>#{analysis.prNumber}
        </h1>
        <p>
          <b>{analysis.repo}</b>
          <span>
            <code title={analysis.headSha}>{shortSha(analysis.headSha)}</code>
            <RunState status={analysis.status} />
            <time dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
          </span>
        </p>
      </div>

      {siblings.length > 1 && position >= 0 && (
        <nav className="run-switch" aria-label="Analysis runs of this pull request">
          <span>
            Run {position + 1} of {siblings.length}
          </span>
          <RunTrace runs={siblings} currentId={analysis.id} linked />
        </nav>
      )}

      {links.length > 0 && (
        <div className="run-links">
          <span>GitHub</span>
          {links.map((link) => (
            <a
              key={link.label}
              className="action"
              data-primary={link.primary || undefined}
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              {link.label}
              <ExternalIcon />
              <span className="visually-hidden">(opens GitHub in a new tab)</span>
            </a>
          ))}
        </div>
      )}
    </header>
  )
}
