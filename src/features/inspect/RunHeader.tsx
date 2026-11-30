import { ExternalIcon } from '@/components/icons'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { plural } from '@/features/overview/model'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'

interface Props {
  analysis: AnalysisDetail
  /** Ayni PR'in listede bilinen analizleri, yeniden eskiye. */
  siblings: AnalysisSummary[]
}

/** Inceleme baglami: hangi PR, hangi commit, sonuc ve GitHub. */
export default function RunHeader({ analysis, siblings }: Props) {
  const repoUrl = githubRepoUrl(analysis.repo)
  // Yalnizca GitHub adresine baglanti verilir.
  const reviewUrl = analysis.reviewUrl?.startsWith('https://github.com/')
    ? analysis.reviewUrl
    : null
  const index = siblings.findIndex((run) => run.id === analysis.id)
  const links = [
    reviewUrl && { href: reviewUrl, label: 'Review comment' },
    repoUrl && { href: `${repoUrl}/pull/${analysis.prNumber}`, label: 'Pull request' },
    repoUrl && { href: `${repoUrl}/commit/${analysis.headSha}`, label: 'Commit' },
  ].filter(Boolean) as { href: string; label: string }[]

  return (
    <header className="detail-head">
      <div>
        <h1>Pull request #{analysis.prNumber}</h1>
        <p className="detail-source">
          <span>{analysis.repo}</span>
          <code title={analysis.headSha}>{shortSha(analysis.headSha)}</code>
        </p>
        <p className="detail-facts">
          <RunState status={analysis.status} />
          {analysis.status === 'COMPLETED' && (
            <span>{plural(analysis.findings.length, 'finding')}</span>
          )}
          {analysis.latencyMs !== null && <span>{formatSeconds(analysis.latencyMs / 1000)}</span>}
          <time dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
          {siblings.length > 1 && index >= 0 && (
            <span>
              Run {siblings.length - index} of {siblings.length}
            </span>
          )}
        </p>
      </div>

      {links.length > 0 && (
        <nav className="detail-links" aria-label="Open on GitHub">
          {links.map((link) => (
            <a
              key={link.label}
              className="ds-btn"
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              {link.label}
              <ExternalIcon />
              <span className="visually-hidden">(opens GitHub in a new tab)</span>
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
