import { Link, useSearchParams } from 'react-router-dom'
import { ChevronIcon, CrossIcon, SearchIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import StatusBadge from '@/features/analyses/StatusBadge'
import { useAnalyses } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'

const FILTERS = {
  all: { label: 'All', test: () => true },
  findings: {
    label: 'With findings',
    test: (a: AnalysisSummary) => a.status === 'COMPLETED' && a.findingCount > 0,
  },
  clean: {
    label: 'Clean',
    test: (a: AnalysisSummary) => a.status === 'COMPLETED' && a.findingCount === 0,
  },
  failed: { label: 'Failed', test: (a: AnalysisSummary) => a.status === 'FAILED' },
} as const

type FilterKey = keyof typeof FILTERS

function isFilter(value: string | null): value is FilterKey {
  return value !== null && value in FILTERS
}

export default function AnalysisListPage() {
  const analyses = useAnalyses()
  // Filtreler adreste tutulur: sayfa yenilenince ya da link paylasilinca ayni liste gorunur.
  const [params, setParams] = useSearchParams()
  const filter = isFilter(params.get('filter')) ? (params.get('filter') as FilterKey) : 'all'
  const query = params.get('q') ?? ''
  const repo = params.get('repo')
  useDocumentTitle('Reviews')

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const scoped =
    analyses.status === 'ok'
      ? analyses.data.filter((analysis) => !repo || analysis.repo === repo)
      : []
  const needle = query.trim().toLowerCase()
  const visible = scoped.filter(
    (analysis) =>
      FILTERS[filter].test(analysis) &&
      (!needle ||
        `${analysis.repo} #${analysis.prNumber} ${analysis.headSha}`
          .toLowerCase()
          .includes(needle)),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>
            Every change, <span className="accent">at a glance.</span>
          </h1>
          <p>Pull request reviews, newest first.</p>
        </div>
      </div>

      <section className="panel" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="visually-hidden">
          Reviews
        </h2>
        <div className="toolbar">
          <div className="segments" role="group" aria-label="Filter reviews">
            {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => update('filter', key === 'all' ? null : key)}
              >
                {FILTERS[key].label}
                <span className="segment-count">{scoped.filter(FILTERS[key].test).length}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-end">
            {repo && (
              <button type="button" className="chip" onClick={() => update('repo', null)}>
                {repo}
                <CrossIcon />
                <span className="visually-hidden">Remove repository filter</span>
              </button>
            )}
            <label className="search">
              <SearchIcon />
              <span className="visually-hidden">Search reviews</span>
              <input
                type="search"
                value={query}
                placeholder="Search repository, PR or commit"
                onChange={(event) => update('q', event.target.value)}
              />
            </label>
          </div>
        </div>

        {analyses.status === 'loading' && (
          <div className="table-skeleton" role="status">
            <span className="visually-hidden">Loading reviews</span>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="skeleton" style={{ height: 56 }} />
            ))}
          </div>
        )}
        {analyses.status === 'error' && (
          <p className="panel-empty" role="alert">
            Reviews did not load. Check that the backend is running, then reload the page.
          </p>
        )}
        {analyses.status === 'ok' && visible.length === 0 && (
          <p className="panel-empty">
            {scoped.length === 0
              ? 'No reviews yet. Open a pull request in a connected repository.'
              : 'No review matches these filters.'}
          </p>
        )}
        {analyses.status === 'ok' && visible.length > 0 && (
          <table className="review-table">
            <thead>
              <tr>
                <th scope="col">Pull request</th>
                <th scope="col">Repository</th>
                <th scope="col">Status</th>
                <th scope="col" className="numeric">
                  Findings
                </th>
                <th scope="col">Reviewed</th>
                <th scope="col">
                  <span className="visually-hidden">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((analysis) => (
                <Row key={analysis.id} analysis={analysis} />
              ))}
            </tbody>
          </table>
        )}
      </section>
      {analyses.status === 'ok' && (
        <p className="footnote">Showing the latest {analyses.data.length} reviews.</p>
      )}
    </>
  )
}

function Row({ analysis }: { analysis: AnalysisSummary }) {
  const completed = analysis.status === 'COMPLETED'

  return (
    <tr>
      <td>
        {/* Baglanti tum satiri kaplar (CSS); satirda tek odak noktasi olur. */}
        <Link className="row-link" to={`/app/analyses/${analysis.id}`}>
          PR #{analysis.prNumber}
          <span className="visually-hidden"> in {analysis.repo}</span>
        </Link>
        <span className="cell-sub">
          <code>{shortSha(analysis.headSha)}</code>
        </span>
      </td>
      <td className="cell-repo">{analysis.repo}</td>
      <td>
        <StatusBadge status={analysis.status} />
      </td>
      <td className="numeric">
        {/* Basarisiz analizde "0" temiz sonuc gibi okunmasin. */}
        {completed ? (
          <span className="count-tag" data-empty={analysis.findingCount === 0}>
            {analysis.findingCount}
            <span className="visually-hidden">
              {analysis.findingCount === 1 ? ' finding' : ' findings'}
            </span>
          </span>
        ) : (
          <span className="cell-sub">
            –<span className="visually-hidden">no result</span>
          </span>
        )}
      </td>
      <td className="cell-time">
        <time dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
      </td>
      <td className="cell-chevron" aria-hidden="true">
        <ChevronIcon />
      </td>
    </tr>
  )
}
