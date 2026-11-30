import { Link } from 'react-router-dom'
import { formatDate, shortSha } from '@/features/analyses/format'
import { CAPABILITIES } from '@/features/capabilities'
import { plural } from '@/features/overview/model'
import PlannedAction from '@/features/repair/PlannedAction'
import Hint from '@/features/shell/Hint'
import type { AnalysisDetail, AnalysisSummary, Finding } from '@/types/api'

/** Guven gostergesindeki cizgi sayisi. */
const TICKS = 28

interface Props {
  analysis: AnalysisDetail
  finding: Finding | undefined
  /** Ayni PR'in listede bilinen analizleri, yeniden eskiye. */
  siblings: AnalysisSummary[]
}

/** Sagdaki teknik bilgiler: secili bulgunun guveni, analizin kunyesi ve PR'in diger analizleri. */
export default function RunAside({ analysis, finding, siblings }: Props) {
  const number = (value: number | null) => value?.toLocaleString('en-GB') ?? '–'
  const facts: [string, string][] = [
    ['Model', analysis.model ?? '–'],
    ['Provider', analysis.provider],
    ['Prompt', analysis.promptVersion],
    ['Duration', analysis.latencyMs === null ? '–' : `${(analysis.latencyMs / 1000).toFixed(1)} s`],
    ['Tokens in', number(analysis.inputTokens)],
    ['Tokens out', number(analysis.outputTokens)],
  ]
  // Atlanan dosya bilgisi yalnizca tamamlanan analizde anlamlidir.
  if (analysis.status === 'COMPLETED') {
    facts.push(['Files skipped', String(analysis.skippedFiles.length)])
  }

  return (
    <aside className="detail-aside" aria-label="Analysis details">
      <div>
        <h2>Analysis details</h2>

        {finding && (
          <section className="detail-confidence">
            <h3>
              Model confidence
              <Hint about="confidence">
                The model&apos;s own estimate of this finding. It is not a measured accuracy.
              </Hint>
            </h3>
            <p>
              {Math.round(finding.confidence * 100)}
              <small>%</small>
            </p>
            <span aria-hidden="true">
              {Array.from({ length: TICKS }, (_, index) => (
                <i
                  key={index}
                  data-on={index < Math.round(finding.confidence * TICKS) || undefined}
                />
              ))}
            </span>
            <small>Self-reported by the model.</small>
          </section>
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

        <section className="detail-runs">
          <h3>Runs of this pull request</h3>
          {siblings.length === 0 ? (
            <p>This run is not in the recent list.</p>
          ) : (
            <ol>
              {siblings.map((run) => (
                <li key={run.id}>
                  <Link
                    to={`/app/analyses/${run.id}`}
                    aria-current={run.id === analysis.id ? 'page' : undefined}
                    title={formatDate(run.createdAt)}
                  >
                    <code>{shortSha(run.headSha)}</code>
                    <span data-status={run.status}>
                      {run.status === 'FAILED'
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
          )}
          <PlannedAction label="Re-run analysis" available={CAPABILITIES.rerun} />
        </section>
      </div>
    </aside>
  )
}
