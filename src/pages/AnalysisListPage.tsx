import { Link } from 'react-router-dom'
import { listAnalyses } from '@/api/analysisApi'
import { ChevronIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import StatusBadge from '@/features/analyses/StatusBadge'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'

export default function AnalysisListPage() {
  const analyses = useApiData(listAnalyses)
  useDocumentTitle('Analyses')

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Analyses</h1>
          <p>The latest 50 pull request reviews, newest first.</p>
        </div>
      </div>

      {analyses.status === 'loading' && (
        <div className="analysis-list" role="status">
          <span className="visually-hidden">Loading analyses</span>
          {[0, 1, 2].map((row) => (
            <div key={row} className="skeleton" style={{ height: 84 }} />
          ))}
        </div>
      )}
      {analyses.status === 'error' && (
        <div className="message message-error" role="alert">
          <h2>Analyses did not load</h2>
          <p>Check that the backend is running, then reload the page.</p>
        </div>
      )}
      {analyses.status === 'ok' && analyses.data.length === 0 && (
        <div className="message">
          <h2>No analyses yet</h2>
          <p>Open a pull request in a connected repository and its review will appear here.</p>
        </div>
      )}
      {analyses.status === 'ok' && analyses.data.length > 0 && (
        <ul className="analysis-list">
          {analyses.data.map((analysis) => (
            <li key={analysis.id}>
              <Row analysis={analysis} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Row({ analysis }: { analysis: AnalysisSummary }) {
  const completed = analysis.status === 'COMPLETED'

  return (
    <Link className="analysis-row" to={`/analyses/${analysis.id}`}>
      {/* Basarisiz analizde "0 bulgu" temiz sonuc gibi okunmasin. */}
      <span className="analysis-count" data-empty={!completed || analysis.findingCount === 0}>
        {completed ? analysis.findingCount : '–'}
        <small>
          {completed ? (analysis.findingCount === 1 ? 'finding' : 'findings') : 'no result'}
        </small>
      </span>
      <span className="analysis-title">
        {analysis.repo} #{analysis.prNumber}
        <span>
          Commit <code>{shortSha(analysis.headSha)}</code>
        </span>
      </span>
      <StatusBadge status={analysis.status} />
      <time className="analysis-time" dateTime={analysis.createdAt}>
        {formatDate(analysis.createdAt)}
      </time>
      <ChevronIcon />
    </Link>
  )
}
