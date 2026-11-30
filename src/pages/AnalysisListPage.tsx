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
  type SortKey,
  sortRuns,
  SORTS,
} from '@/features/reviews/filters'
import RunPreview from '@/features/reviews/RunPreview'
import RunTable from '@/features/reviews/RunTable'
import { groupByRepo, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import '@/styles/workbench.css'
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
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const data = useMemo(() => (analyses.status === 'ok' ? analyses.data : []), [analyses])
  const repos = useMemo(() => groupByRepo(data).map((item) => item.repo), [data])
  const pullRequests = useMemo(() => groupByPullRequest(data), [data])
  // Sayilar depo ve aramaya gore; secili filtreden bagimsiz.
  const scoped = data.filter((run) => (!repo || run.repo === repo) && matchesQuery(run, query))
  const visible = sortRuns(scoped.filter(FILTERS[filter].test), sort)
  const groups = groupVisible(pullRequests, visible)
  const preview = data.find((run) => run.id === previewId) ?? null
  /** Ekrandaki satir sirasi; J ve K bu sirada gezer. */
  const order = flat ? visible : groups.flatMap((group) => group.runs)

  // Onem derecesi ve sure icin yalnizca ustteki satirlarin ve onizlenenin ayrintisi istenir.
  const wanted = order.slice(0, DETAIL_LIMIT).map((run) => run.id)
  if (preview && !wanted.includes(preview.id)) wanted.push(preview.id)
  const details = useRunDetails(wanted, attempt)

  // "/" arama kutusuna goturur; J ve K satirlar arasinda onizlemeyi gezdirir.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if ((event.target as HTMLElement).closest('input, textarea, select, dialog')) return
      if (event.key === '/') {
        event.preventDefault()
        search.current?.focus()
        return
      }
      const by = event.key === 'j' ? 1 : event.key === 'k' ? -1 : 0
      if (!by || order.length === 0) return
      const at = order.findIndex((run) => run.id === previewId)
      const next = order[at < 0 ? 0 : Math.min(order.length - 1, Math.max(0, at + by))]
      update({ preview: next.id })
      document
        .querySelector(`[data-preview="${next.id}"]`)
        ?.closest('tr')
        ?.scrollIntoView({ block: 'nearest' })
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  function togglePreview(id: string) {
    update({ preview: previewId === id ? null : id })
  }

  function closePreview() {
    const opener = document.querySelector<HTMLElement>(`[data-preview="${previewId}"]`)
    update({ preview: null })
    opener?.focus()
  }

  const filtered = Boolean(query || repo || filter !== 'all')
  const ready = analyses.status === 'ok'

  return (
    <div className="rv" data-preview-open={preview !== null || undefined}>
      <div className="rv-main">
        <header className="rv-head">
          <div>
            <h1>Reviews</h1>
            <p>
              {ready
                ? `${plural(data.length, 'analysis run')} across ${plural(pullRequests.length, 'pull request')}`
                : 'Pull request analyses'}
            </p>
          </div>
          <label className="rv-search">
            <SearchIcon />
            <span className="visually-hidden">Search reviews</span>
            <input
              ref={search}
              type="search"
              value={query}
              placeholder="Search repository, PR or commit"
              aria-keyshortcuts="/"
              onChange={(event) => setQuery(event.target.value)}
            />
            <kbd className="kbd" aria-hidden="true">
              /
            </kbd>
          </label>
        </header>

        <div className="rv-filters">
          <div className="rv-results" role="group" aria-label="Filter by result">
            {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
              <button
                key={key}
                type="button"
                data-filter={key}
                aria-pressed={filter === key}
                onClick={() => update({ filter: key === 'all' ? null : key })}
              >
                <i aria-hidden="true" />
                {FILTERS[key].label}
                <b>{scoped.filter(FILTERS[key].test).length}</b>
              </button>
            ))}
          </div>
          <div className="ds-seg rv-view" role="group" aria-label="Group rows">
            <button type="button" aria-pressed={!flat} onClick={() => update({ view: null })}>
              By pull request
            </button>
            <button type="button" aria-pressed={flat} onClick={() => update({ view: 'runs' })}>
              All runs
            </button>
          </div>
        </div>

        <div className="rv-tools">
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
            <button type="button" className="ds-btn rv-clear" onClick={clearFilters}>
              <CrossIcon />
              Clear filters
            </button>
          )}
          <p role="status">{ready && `${visible.length} of ${data.length} shown`}</p>
          <p className="rv-keys">
            <kbd className="kbd">J</kbd> <kbd className="kbd">K</kbd> preview next or previous
          </p>
        </div>

        {analyses.status === 'loading' && (
          <div className="rv-loading" role="status">
            <span className="visually-hidden">Loading reviews</span>
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="skeleton" />
            ))}
          </div>
        )}
        {analyses.status === 'error' && (
          <div className="rv-empty" role="alert">
            <h2>Reviews did not load</h2>
            <p>Check that the backend is running.</p>
            <button type="button" className="ds-btn" data-primary onClick={refresh}>
              Try again
            </button>
          </div>
        )}
        {ready && visible.length === 0 && (
          <div className="rv-empty">
            <h2>{data.length === 0 ? 'No reviews yet' : 'Nothing matches'}</h2>
            <p>
              {data.length === 0
                ? 'Open a pull request in a repository where the DevLens GitHub App is installed.'
                : 'No analysis run matches these filters.'}
            </p>
            {filtered && (
              <button type="button" className="ds-btn" data-primary onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        )}
        {ready && visible.length > 0 && (
          <RunTable
            // Gorunum ya da filtre degisince liste yumusakca yeniden belirir.
            key={`${flat}-${filter}-${repo}`}
            groups={flat ? null : groups}
            runs={visible}
            all={data}
            sort={sort}
            onSort={(next: SortKey) => update({ sort: next === 'newest' ? null : next })}
            previewId={previewId}
            onPreview={togglePreview}
            detailOf={details.get}
          />
        )}
        {ready && data.length > 0 && (
          <p className="rv-note">
            Showing the latest {plural(data.length, 'run')}; the API lists at most {LIST_LIMIT}.
            Severity and duration are read for the top {DETAIL_LIMIT} rows and any run you preview.
          </p>
        )}
      </div>

      {preview && (
        <RunPreview
          run={preview}
          siblings={pullRequests.find(
            (item) => item.repo === preview.repo && item.prNumber === preview.prNumber,
          )}
          detail={details.get(preview.id)}
          failed={details.failed(preview.id)}
          onClose={closePreview}
        />
      )}
    </div>
  )
}
