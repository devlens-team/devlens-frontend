import { ExternalIcon } from '@/components/icons'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { plural } from '@/features/overview/model'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail } from '@/types/api'

/** Inceleme baglami: hangi PR, hangi commit, sonuc ve GitHub. */
export default function RunHeader({ analysis }: { analysis: AnalysisDetail }) {
  const repoUrl = githubRepoUrl(analysis.repo)

  return (
    <header className="detail-head">
      <div>
        <h1>{analysis.prTitle ?? `Pull request #${analysis.prNumber}`}</h1>
        <p className="detail-source">
          {analysis.prTitle && `#${analysis.prNumber} · `}
          {analysis.repo} · commit{' '}
          <code title={analysis.headSha}>{shortSha(analysis.headSha)}</code>
        </p>
        {(analysis.prAuthor || analysis.headBranch) && (
          <p className="detail-byline">
            {analysis.prAuthor && (
              <span>
                Opened by <b>{analysis.prAuthor}</b>
              </span>
            )}
            {analysis.headBranch && (
              <span>
                Branch <code>{analysis.headBranch}</code>
              </span>
            )}
          </p>
        )}
        <p className="detail-facts">
          <RunState status={analysis.status} />
          {analysis.status === 'COMPLETED' && (
            <span>{plural(analysis.findings.length, 'finding')}</span>
          )}
          {analysis.latencyMs !== null && (
            <span>analysed in {formatSeconds(analysis.latencyMs / 1000)}</span>
          )}
          <time dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
        </p>
      </div>

      {repoUrl && (
        <a
          className="ds-btn"
          href={`${repoUrl}/pull/${analysis.prNumber}`}
          target="_blank"
          rel="noreferrer"
        >
          Open on GitHub
          <ExternalIcon />
          <span className="visually-hidden">(new tab)</span>
        </a>
      )}
    </header>
  )
}
