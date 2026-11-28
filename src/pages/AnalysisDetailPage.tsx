import { isAxiosError } from 'axios'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAnalysis } from '@/api/analysisApi'
import FindingCard from '@/features/analyses/FindingCard'
import { formatDate, shortSha } from '@/features/analyses/format'
import StatusBadge from '@/features/analyses/StatusBadge'
import { useApiData } from '@/hooks/useApiData'
import type { AnalysisDetail, Severity } from '@/types/api'

const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 }

export default function AnalysisDetailPage() {
  const { id = '' } = useParams()
  const load = useCallback((signal: AbortSignal) => getAnalysis(id, signal), [id])
  const analysis = useApiData(load)

  return (
    <section>
      <Link to="/analyses">← All analyses</Link>

      {analysis.status === 'loading' && <p className="muted">Loading…</p>}
      {analysis.status === 'error' && (
        <p className="err" role="alert">
          {errorText(analysis.error)}
        </p>
      )}
      {analysis.status === 'ok' && <AnalysisView analysis={analysis.data} />}
    </section>
  )
}

function errorText(error: unknown): string {
  const status = isAxiosError(error) ? error.response?.status : undefined
  // Gecersiz bicimdeki kimlik icin backend 400 dondurur.
  return status === 404 || status === 400
    ? 'Analysis not found.'
    : 'Could not load the analysis. Check that the backend is running.'
}

function AnalysisView({ analysis }: { analysis: AnalysisDetail }) {
  const findings = analysis.findings.toSorted(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  )

  return (
    <>
      <h1>
        {analysis.repo} #{analysis.prNumber}
      </h1>
      <p className="meta">
        <StatusBadge status={analysis.status} />
        <span>
          commit <code>{shortSha(analysis.headSha)}</code>
        </span>
        <span>{formatDate(analysis.createdAt)}</span>
        <span>
          {analysis.provider}
          {analysis.model && ` / ${analysis.model}`} · {analysis.promptVersion}
        </span>
        {analysis.latencyMs !== null && (
          <span>
            {analysis.inputTokens} in / {analysis.outputTokens} out tokens · {analysis.latencyMs} ms
          </span>
        )}
      </p>

      {analysis.model === 'fake' && (
        <p className="notice">Fake mode: these findings are not a real code review.</p>
      )}

      {analysis.status === 'FAILED' ? (
        <div className="notice notice-error" role="alert">
          <strong>Analysis failed ({analysis.errorCode})</strong>
          <p>{analysis.errorMessage}</p>
        </div>
      ) : (
        <>
          <h2>Findings ({findings.length})</h2>
          {findings.length === 0 && <p className="muted">No findings.</p>}
          {findings.map((finding) => (
            <FindingCard key={finding.id} finding={finding} />
          ))}
        </>
      )}

      {analysis.skippedFiles.length > 0 && (
        <>
          <h2>Skipped files</h2>
          <ul className="skipped">
            {analysis.skippedFiles.map((file) => (
              <li key={file.path}>
                <code>{file.path}</code>{' '}
                <span className="muted">{file.reason.replaceAll('_', ' ')}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
