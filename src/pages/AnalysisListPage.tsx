import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CrossIcon, SearchIcon } from '@/components/icons'
import { groupByPullRequest, plural } from '@/features/overview/model'
import { DETAIL_LIMIT, useRunDetails } from '@/features/overview/useRunDetails'
import {
  asFilter,
  asSort,
  type FilterKey,
  FILTERS,
  groupVisible,
  matchesQuery,
  sortRuns,
  SORTS,
} from '@/features/reviews/filters'
import RunPreview from '@/features/reviews/RunPreview'
import { FlatRuns, GroupedRuns } from '@/features/reviews/RunTable'
import { groupByRepo, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import '@/styles/reviews.css'

/** Liste ucu en fazla bu kadar analiz dondurur. */
const LIST_LIMIT = 50

export default function AnalysisListPage() {
  const { analyses, attempt, refresh } = useWorkspace()
  // Butun secimler adreste tutulur: yenilenince ya da link paylasilinca ayni gorunum gelir.
  const [params, setParams] = useSearchParams()
  const filter = asFilter(params.get('filter'))
  const sort = asSort(params.get('sort'))
  const repo = params.get('repo')
  const flat = params.get('view') === 'runs'
  const previewId = params.get('preview')
  const search = useRef<HTMLInputElement>(null)
  useDocumentTitle('Reviews')

  // Arama kutusu kendi degerini tutar ve adrese kisa gecikmeyle yazar; hizli yazarken harf dusmez.
  const urlQuery = params.get('q') ?? ''
  const [query, setQuery] = useState(urlQuery)
  const [seen, setSeen] = useState(urlQuery)
  const [sent, setSent] = useState(urlQuery)
  if (urlQuery !== seen) {
    setSeen(urlQuery)
    // Baska bir yerden gelen degisiklik (baglanti, geri tusu) kutuya yansir.
    if (urlQuery !== sent) {
      setQuery(urlQuery)
      setSent(urlQuery)
    }
  }

  useEffect(() => {
    if (query === sent) return
    const timer = window.setTimeout(() => {
      setSent(query)
      update({ q: query })
    }, 200)
    return () => window.clearTimeout(timer)
  })

  function clearFilters() {
    setQuery('')
    setSent('')
    update({ q: null, repo: null, filter: null })
  }

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(window.location.search)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  // "/" arama kutusuna goturur.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.key !== '/' || event.ctrlKey || event.metaKey) return
      if (target.closest('input, textarea, select')) return
      event.preventDefault()
      search.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const data = useMemo(() => (analyses.status === 'ok' ? analyses.data : []), [analyses])
  const repos = useMemo(() => groupByRepo(data).map((item) => item.repo), [data])
  const pullRequests = useMemo(() => groupByPullRequest(data), [data])
  // Sayilar depo ve aramaya gore; secili filtreden bagimsiz.
  const scoped = data.filter((run) => (!repo || run.repo === repo) && matchesQuery(run, query))
  const visible = sortRuns(scoped.filter(FILTERS[filter].test), sort)
  const groups = groupVisible(pullRequests, visible)
  const preview = data.find((run) => run.id === previewId) ?? null

  // Onem derecesi icin yalnizca en yeni birkac analizin ve onizlenenin ayrintisi istenir.
  const wanted = sortRuns(visible.filter(FILTERS.findings.test), 'newest')
    .slice(0, DETAIL_LIMIT)
    .map((run) => run.id)
  if (preview && !wanted.includes(preview.id)) wanted.push(preview.id)
  const details = useRunDetails(wanted, attempt)

  function togglePreview(id: string) {
    update({ preview: previewId === id ? null : id })
  }

  function closePreview() {
    const opener = document.querySelector<HTMLElement>(`[data-preview="${previewId}"]`)
    update({ preview: null })
    opener?.focus()
  }

  const shared = { previewId, onPreview: togglePreview, detailOf: details.get }
  const filtered = Boolean(query || repo || filter !== 'all')
  const share = (key: FilterKey) =>
    scoped.length ? scoped.filter(FILTERS[key].test).length / scoped.length : 0

  return (
    <div className="reviews">
      <header className="reviews-head">
        <div>
          <h1 className="view-title">Reviews</h1>
          <p>
            {analyses.status === 'ok'
              ? `${plural(data.length, 'analysis run')} across ${plural(pullRequests.length, 'pull request')}`
              : 'Pull request analyses'}
          </p>
        </div>
        <label className="reviews-search glass">
          <SearchIcon />
          <span className="visually-hidden">Search reviews</span>
          <input
            ref={search}
            type="search"
            value={query}
            placeholder="Search repository, PR or commit"
            onChange={(event) => setQuery(event.target.value)}
          />
          <kbd className="kbd" aria-hidden="true">
            /
          </kbd>
        </label>
      </header>

      {/* Filtreler ayni zamanda sonuclarin dagilimini gosterir. */}
      <div className="spectrum-filter deck" role="group" aria-label="Filter by result">
        {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
          <button
            key={key}
            type="button"
            data-filter={key}
            aria-pressed={filter === key}
            onClick={() => update({ filter: key === 'all' ? null : key })}
          >
            <b>{scoped.filter(FILTERS[key].test).length}</b>
            <span>{FILTERS[key].label}</span>
            <i aria-hidden="true" style={{ scale: `${share(key)} 1` }} />
          </button>
        ))}
      </div>

      <div className="reviews-tools">
        <label>
          <span>Repository</span>
          <select value={repo ?? ''} onChange={(event) => update({ repo: event.target.value })}>
            <option value="">All repositories</option>
            {repos.map((name) => (
              <option key={name}>{name}</option>
            ))}
            {repo && !repos.includes(repo) && <option>{repo}</option>}
          </select>
        </label>
        <label>
          <span>Sort</span>
          <select
            value={sort}
            onChange={(event) =>
              update({ sort: event.target.value === 'newest' ? null : event.target.value })
            }
          >
            {Object.entries(SORTS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {filtered && (
          <button type="button" className="action" data-quiet onClick={clearFilters}>
            <CrossIcon />
            Clear filters
          </button>
        )}
        <p role="status">
          {analyses.status === 'ok' && `${visible.length} of ${data.length} shown`}
        </p>
        <div className="view-switch" role="group" aria-label="Layout" data-flat={flat || undefined}>
          <button type="button" aria-pressed={!flat} onClick={() => update({ view: null })}>
            By pull request
          </button>
          <button type="button" aria-pressed={flat} onClick={() => update({ view: 'runs' })}>
            All runs
          </button>
        </div>
      </div>

      <div className="reviews-body" data-preview-open={preview !== null || undefined}>
        <div className="reviews-list">
          {analyses.status === 'loading' && (
            <div className="reviews-loading" role="status">
              <span className="visually-hidden">Loading reviews</span>
              {[0, 1, 2].map((row) => (
                <div key={row} className="skeleton" />
              ))}
            </div>
          )}
          {analyses.status === 'error' && (
            <div className="reviews-empty surface" role="alert">
              <h2>Reviews did not load</h2>
              <p>Check that the backend is running.</p>
              <button type="button" className="action" data-primary onClick={refresh}>
                Try again
              </button>
            </div>
          )}
          {analyses.status === 'ok' && visible.length === 0 && (
            <div className="reviews-empty surface">
              <h2>{data.length === 0 ? 'No reviews yet' : 'Nothing matches'}</h2>
              <p>
                {data.length === 0
                  ? 'Open a pull request in a repository where the DevLens GitHub App is installed.'
                  : 'No analysis run matches these filters.'}
              </p>
              {filtered && (
                <button type="button" className="action" data-primary onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          )}
          {analyses.status === 'ok' && visible.length > 0 && (
            // Gorunum ya da filtre degisince liste yumusakca yeniden belirir.
            <div className="reviews-results" key={`${flat}-${filter}-${repo}-${sort}`}>
              {flat ? (
                <FlatRuns runs={visible} all={data} {...shared} />
              ) : (
                <GroupedRuns groups={groups} {...shared} />
              )}
            </div>
          )}
          {analyses.status === 'ok' && data.length > 0 && (
            <p className="reviews-note">
              Showing the latest {plural(data.length, 'run')}; the API lists at most {LIST_LIMIT}.
              Severity is read for the {DETAIL_LIMIT} newest runs with findings and any run you
              preview.
            </p>
          )}
        </div>
        {preview && (
          <RunPreview
            run={preview}
            detail={details.get(preview.id)}
            failed={details.failed(preview.id)}
            onClose={closePreview}
          />
        )}
      </div>
    </div>
  )
}
