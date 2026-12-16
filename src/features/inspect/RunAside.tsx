import { Link } from 'react-router-dom'
import { ExternalIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import RerunButton from '@/features/analyses/RerunButton'
import { plural } from '@/features/overview/model'
import Hint from '@/features/shell/Hint'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary, Finding } from '@/types/api'

interface Props {
  analysis: AnalysisDetail
  finding: Finding | undefined
  /** Ayni PR'in listede bilinen analizleri, yeniden eskiye. */
  siblings: AnalysisSummary[]
}

/** Sagdaki bilgiler: once en cok sorulanlar, kalanlar istenince acilir. */
export default function RunAside({ analysis, finding, siblings }: Props) {
  const number = (value: number | null) => value?.toLocaleString('en-GB') ?? '–'
  const repoUrl = githubRepoUrl(analysis.repo)
  // Yalnizca GitHub adresine baglanti verilir.
  const reviewUrl = analysis.reviewUrl?.startsWith('https://github.com/')
    ? analysis.reviewUrl
    : null
  const facts: [string, string][] = [
    ['Model', analysis.model ?? '–'],
    ['Duration', analysis.latencyMs === null ? '–' : `${(analysis.latencyMs / 1000).toFixed(1)} s`],
    ['Tokens in / out', `${number(analysis.inputTokens)} / ${number(analysis.outputTokens)}`],
  ]
  // Atlanan dosya bilgisi yalnizca tamamlanan analizde anlamlidir.
  if (analysis.status === 'COMPLETED') {
    facts.push(['Files skipped', String(analysis.skippedFiles.length)])
  }

  return (
    <aside className="card detail-aside" aria-label="Analysis details">
      <h2>Analysis details</h2>

      {finding && (
        <div className="detail-confidence">
          <h3>
            Model confidence
            <Hint about="confidence">
              How sure the model says it is about this finding. It is not a measured accuracy.
            </Hint>
          </h3>
          <p>
            {Math.round(finding.confidence * 100)}
            <span className="unit">%</span>
          </p>
          <small>Reported by the model</small>
        </div>
      )}

      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {analysis.skippedFiles.length > 0 && (
        <ul className="detail-skipped" aria-label="Files not reviewed">
          {analysis.skippedFiles.map((file) => (
            <li key={file.path}>
              <code>{file.path}</code>
              <span>{file.reason.replaceAll('_', ' ')}</span>
            </li>
          ))}
        </ul>
      )}

      {(reviewUrl || repoUrl) && (
        <nav className="detail-links" aria-label="More on GitHub">
          {reviewUrl && (
            <a href={reviewUrl} target="_blank" rel="noreferrer">
              Review comment
              <ExternalIcon />
            </a>
          )}
          {repoUrl && (
            <a href={`${repoUrl}/commit/${analysis.headSha}`} target="_blank" rel="noreferrer">
              Commit
              <ExternalIcon />
            </a>
          )}
        </nav>
      )}

      {siblings.length > 1 && (
        <details className="detail-runs">
          <summary>
            All runs of this PR
            <span className="count">{siblings.length}</span>
          </summary>
          <ol>
            {siblings.map((run) => (
              <li key={run.id}>
                <Link
                  to={`/app/analyses/${run.id}`}
                  aria-current={run.id === analysis.id ? 'page' : undefined}
                >
                  <code>{shortSha(run.headSha)}</code>
                  <span data-status={run.status}>
                    {run.status === 'RUNNING'
                      ? 'Running'
                      : run.status === 'FAILED'
                        ? 'Failed'
                        : run.findingCount === 0
                          ? 'Clean'
                          : plural(run.findingCount, 'finding')}
                  </span>
                  <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
                </Link>
              </li>
            ))}
          </ol>
        </details>
      )}

      {analysis.status === 'COMPLETED' && <RerunButton key={analysis.id} id={analysis.id} />}

      <details className="detail-more">
        <summary>More technical details</summary>
        <dl>
          <div>
            <dt>Provider</dt>
            <dd>{analysis.provider}</dd>
          </div>
          <div>
            <dt>Prompt version</dt>
            <dd>{analysis.promptVersion}</dd>
          </div>
        </dl>
      </details>
    </aside>
  )
}
