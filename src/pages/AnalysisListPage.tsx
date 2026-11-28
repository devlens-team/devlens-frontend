import { Link } from 'react-router-dom'
import { listAnalyses } from '@/api/analysisApi'
import { formatDate, shortSha } from '@/features/analyses/format'
import StatusBadge from '@/features/analyses/StatusBadge'
import { useApiData } from '@/hooks/useApiData'

export default function AnalysisListPage() {
  const analyses = useApiData(listAnalyses)

  return (
    <section>
      <h1>Analyses</h1>

      {analyses.status === 'loading' && <p className="muted">Loading…</p>}
      {analyses.status === 'error' && (
        <p className="err" role="alert">
          Could not load analyses. Check that the backend is running.
        </p>
      )}
      {analyses.status === 'ok' && analyses.data.length === 0 && (
        <p className="muted">No analyses yet.</p>
      )}

      {analyses.status === 'ok' && analyses.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pull request</th>
                <th>Commit</th>
                <th>Status</th>
                <th>Findings</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {analyses.data.map((analysis) => (
                <tr key={analysis.id}>
                  <td>
                    <Link to={`/analyses/${analysis.id}`}>
                      {analysis.repo} #{analysis.prNumber}
                    </Link>
                  </td>
                  <td>
                    <code>{shortSha(analysis.headSha)}</code>
                  </td>
                  <td>
                    <StatusBadge status={analysis.status} />
                  </td>
                  {/* Basarisiz analizde "0 bulgu" temiz sonuc gibi okunmasin. */}
                  <td>{analysis.status === 'COMPLETED' ? analysis.findingCount : '—'}</td>
                  <td>{formatDate(analysis.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
