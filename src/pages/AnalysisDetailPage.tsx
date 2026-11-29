import { isAxiosError } from 'axios'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAnalysis } from '@/api/analysisApi'
import { ArrowLeftIcon, ExternalIcon } from '@/components/icons'
import { describeFailure } from '@/features/analyses/failure'
import FindingCard from '@/features/analyses/FindingCard'
import { formatDate, shortSha } from '@/features/analyses/format'
import { SEVERITIES } from '@/features/analyses/severity'
import SeveritySpectrum from '@/features/analyses/SeveritySpectrum'
import StatusBadge from '@/features/analyses/StatusBadge'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisDetail } from '@/types/api'

export default function AnalysisDetailPage() {
  const { id = '' } = useParams()
  const load = useCallback((signal: AbortSignal) => getAnalysis(id, signal), [id])
  const analysis = useApiData(load)
  useDocumentTitle(
    analysis.status === 'ok' ? `${analysis.data.repo} #${analysis.data.prNumber}` : 'Analysis',
  )

  return (
    <section>
      <Link className="back-link" to="/analyses">
        <ArrowLeftIcon />
        All analyses
      </Link>

      {analysis.status === 'loading' && (
        <div className="findings" role="status">
          <span className="visually-hidden">Loading analysis</span>
          <div className="skeleton" style={{ height: 120 }} />
          <div className="skeleton" style={{ height: 240 }} />
        </div>
      )}
      {analysis.status === 'error' && (
        <div className="message message-error" role="alert">
          <p>{errorText(analysis.error)}</p>
        </div>
      )}
      {analysis.status === 'ok' && <AnalysisView analysis={analysis.data} />}
    </section>
  )
}

function errorText(error: unknown): string {
  const status = isAxiosError(error) ? error.response?.status : undefined
  // Gecersiz bicimdeki kimlik icin backend 400 dondurur.
  return status === 404 || status === 400
    ? 'Analysis not found. Choose one from the list of all analyses.'
    : 'Could not load the analysis. Check that the backend is running, then reload the page.'
}

function AnalysisView({ analysis }: { analysis: AnalysisDetail }) {
  const findings = analysis.findings.toSorted(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
  )
  // Yalnizca GitHub adresine baglanti verilir.
  const reviewUrl = analysis.reviewUrl?.startsWith('https://github.com/')
    ? analysis.reviewUrl
    : null

  return (
    <>
      <div className="page-head">
        <div>
          <h1>
            {analysis.repo} #{analysis.prNumber}
          </h1>
        </div>
        {reviewUrl && (
          <a className="button button-quiet" href={reviewUrl} target="_blank" rel="noreferrer">
            Open review on GitHub
            <ExternalIcon />
            <span className="visually-hidden">(opens in a new tab)</span>
          </a>
        )}
      </div>

      <dl className="facts">
        <div>
          <dt>Status</dt>
          <dd>
            <StatusBadge status={analysis.status} />
          </dd>
        </div>
        <div>
          <dt>Commit</dt>
          <dd>
            <code>{shortSha(analysis.headSha)}</code>
          </dd>
        </div>
        <div>
          <dt>Reviewed</dt>
          <dd>
            <time dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
          </dd>
        </div>
        <div>
          <dt>Model</dt>
          <dd>{analysis.model ?? analysis.provider}</dd>
        </div>
        <div>
          <dt>Prompt</dt>
          <dd>{analysis.promptVersion}</dd>
        </div>
        {analysis.latencyMs !== null && (
          <>
            <div>
              <dt>Duration</dt>
              <dd>{(analysis.latencyMs / 1000).toFixed(1)} s</dd>
            </div>
            <div>
              <dt>Tokens in and out</dt>
              <dd>
                {analysis.inputTokens} / {analysis.outputTokens}
              </dd>
            </div>
          </>
        )}
      </dl>

      {analysis.model === 'fake' && (
        <p className="message message-warning notice">
          Fake mode: these findings are not a real code review.
        </p>
      )}

      {analysis.status === 'FAILED' ? (
        <div className="message message-error block" role="alert">
          <h2>This review did not finish</h2>
          <p>
            {describeFailure(analysis.errorCode)} Error code: <code>{analysis.errorCode}</code>
          </p>
        </div>
      ) : findings.length === 0 ? (
        <div className="message block">
          <h2>No findings</h2>
          <p>The model reported no security or logic problems in this change.</p>
        </div>
      ) : (
        <>
          <SeveritySpectrum findings={findings} />
          <div className="block">
            <h2>
              {findings.length} {findings.length === 1 ? 'finding' : 'findings'}
            </h2>
            <ul className="findings">
              {findings.map((finding) => (
                <li key={finding.id}>
                  <FindingCard finding={finding} />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {analysis.skippedFiles.length > 0 && (
        <div className="block">
          <h2>Files not reviewed</h2>
          <ul className="skipped">
            {analysis.skippedFiles.map((file) => (
              <li key={file.path}>
                <code>{file.path}</code>
                <span>{file.reason.replaceAll('_', ' ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
