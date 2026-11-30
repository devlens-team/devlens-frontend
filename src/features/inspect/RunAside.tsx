import { SeveritySplit } from '@/features/analyses/marks'
import type { AnalysisDetail } from '@/types/api'

/* Onarim akisinin yalnizca ilk adimi calisiyor; digerleri tiklanamaz bilgi satiridir. */
const REPAIR = ['Finding', 'Suggested patch', 'Sandbox validation', 'Human approval']

export default function RunAside({ analysis }: { analysis: AnalysisDetail }) {
  const facts: [string, string][] = [
    ['Model', analysis.model ?? analysis.provider],
    ['Provider', analysis.provider],
    ['Prompt', analysis.promptVersion],
  ]
  if (analysis.latencyMs !== null) {
    facts.push(['Duration', `${(analysis.latencyMs / 1000).toFixed(1)} s`])
  }
  if (analysis.inputTokens !== null) {
    facts.push(['Tokens in', analysis.inputTokens.toLocaleString('en-GB')])
  }
  if (analysis.outputTokens !== null) {
    facts.push(['Tokens out', analysis.outputTokens.toLocaleString('en-GB')])
  }

  return (
    <aside className="run-aside deck" aria-label="Run details">
      {analysis.findings.length > 0 && (
        <section>
          <h2>Severity in this run</h2>
          <SeveritySplit findings={analysis.findings} />
        </section>
      )}

      <section>
        <h2>Run details</h2>
        <dl>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>Files not reviewed</h2>
        {analysis.skippedFiles.length === 0 ? (
          <p>None were skipped.</p>
        ) : (
          <ul className="skipped-files">
            {analysis.skippedFiles.map((file) => (
              <li key={file.path}>
                <code>{file.path}</code>
                <span>{file.reason.replaceAll('_', ' ')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {analysis.findings.length > 0 && (
        <section>
          <h2>Repair workflow</h2>
          <ol className="repair">
            {REPAIR.map((step, index) => (
              <li key={step} data-current={index === 0 || undefined}>
                {step}
                <small>{index === 0 ? 'Available' : 'Planned'}</small>
              </li>
            ))}
          </ol>
        </section>
      )}
    </aside>
  )
}
