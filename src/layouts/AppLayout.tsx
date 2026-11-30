import { useEffect, useRef, useState } from 'react'
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import {
  ExternalIcon,
  LogoMark,
  PanelRightIcon,
  RefreshIcon,
  RepoIcon,
  SearchIcon,
} from '@/components/icons'
import art from '@/assets/atmosphere.webp'
import { API_TEXT, isActive, NAV, viewOf } from '@/features/shell/navigation'
import SearchDialog from '@/features/shell/SearchDialog'
import WorkspacePanel from '@/features/shell/WorkspacePanel'
import {
  githubRepoUrl,
  groupByRepo,
  repoName,
  useWorkspaceData,
} from '@/features/workspace/workspace'
import '@/styles/shell.css'

export default function AppLayout() {
  const location = useLocation()
  const { pathname } = location
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { workspace, api } = useWorkspaceData()
  const { analyses } = workspace
  // Acilir kutular acildiklari sayfaya baglidir; baska sayfaya gecince kendiliginden kapanir.
  const [open, setOpen] = useState<{ box: 'search' | 'panel'; path: string } | null>(null)
  const box = open?.path === pathname ? open.box : null
  const [scrolled, setScrolled] = useState(false)
  const content = useRef<HTMLElement>(null)
  const previous = useRef(pathname)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  // Sayfa degistiyse odak icerige tasinir; ilk yuklemede dokunulmaz.
  useEffect(() => {
    if (previous.current !== pathname) content.current?.focus({ preventScroll: true })
    previous.current = pathname
  }, [pathname])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      setOpen({ box: 'search', path: window.location.pathname })
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const list = analyses.status === 'ok' ? analyses.data : []
  const repos = groupByRepo(list).map((item) => item.repo)
  const view = viewOf(pathname)
  const scoped = view === 'overview' || view === 'reviews'
  const scope = scoped ? params.get('repo') : null

  const detailId = view === 'detail' ? pathname.split('/')[3] : null
  const detail = list.find((analysis) => analysis.id === detailId)
  const githubRepo = scope ?? (repos.length === 1 ? repos[0] : null)
  const githubUrl = view !== 'detail' && githubRepo ? githubRepoUrl(githubRepo) : null

  /** Depo secimi: Overview ve Reviews'da ayni sayfada kalir, digerlerinden Overview'a goturur. */
  function chooseRepo(repo: string) {
    const next = new URLSearchParams(scoped ? params : undefined)
    // Secili analiz baska depoya ait olabilir.
    for (const key of ['run', 'finding', 'preview']) next.delete(key)
    if (repo) next.set('repo', repo)
    else next.delete('repo')
    const query = next.size > 0 ? `?${next}` : ''
    navigate(`${scoped ? pathname : '/app'}${query}`, { replace: scoped })
  }

  return (
    <div className="shell" data-view={view}>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      {/* Ortam gorseli yalnizca ust bolumde durur ve zemine karisir. */}
      <div className="shell-art" aria-hidden="true">
        <img src={art} alt="" />
      </div>

      <header className="bar" data-scrolled={scrolled || undefined}>
        <div className="bar-start">
          <Link className="bar-brand" to="/" title="DevLens website">
            <LogoMark />
            <span>DevLens</span>
          </Link>
          {repos.length > 0 && (
            <label className="bar-scope">
              <RepoIcon />
              <span className="visually-hidden">Repository</span>
              <select value={scope ?? ''} onChange={(event) => chooseRepo(event.target.value)}>
                <option value="">All repositories</option>
                {repos.map((repo) => (
                  <option key={repo} value={repo}>
                    {repoName(repo)}
                  </option>
                ))}
                {scope && !repos.includes(scope) && <option value={scope}>{scope}</option>}
              </select>
            </label>
          )}
        </div>

        <nav className="bar-nav" aria-label="Workspace">
          <ul>
            {NAV.map((item) => (
              <li key={item.to} data-planned={item.planned || undefined}>
                <Link
                  to={item.to}
                  aria-current={isActive(item, pathname) ? 'page' : undefined}
                  title={item.planned ? `${item.label}: planned, not available yet` : undefined}
                >
                  {item.label}
                  {item.planned && <span className="visually-hidden">, planned</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="bar-actions">
          <span className="bar-note" role="status">
            {workspace.refreshFailed && analyses.status === 'ok' ? 'Refresh failed' : ''}
          </span>
          <button
            type="button"
            className="bar-button bar-search"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={() => setOpen({ box: 'search', path: pathname })}
          >
            <SearchIcon />
            <span>Search</span>
            <kbd className="kbd" aria-hidden="true">
              Ctrl K
            </kbd>
          </button>
          {/* Ayrinti sayfasi kendi istegini yapar; liste yenilemesi orada gosterilmez. */}
          {view !== 'detail' && view !== 'planned' && (
            <button
              type="button"
              className="bar-button"
              onClick={workspace.refresh}
              disabled={workspace.refreshing}
              data-busy={workspace.refreshing || undefined}
              aria-label={workspace.refreshing ? 'Refreshing' : 'Refresh'}
              title="Refresh"
            >
              <RefreshIcon />
            </button>
          )}
          {githubUrl && (
            <a
              className="bar-button bar-github"
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${githubRepo} on GitHub in a new tab`}
              title="Open on GitHub"
            >
              <ExternalIcon />
            </a>
          )}
          <button
            type="button"
            className="bar-button bar-panel"
            data-state={api.state}
            aria-label={`Open workspace panel. ${API_TEXT[api.state]}`}
            title={API_TEXT[api.state]}
            onClick={() => setOpen({ box: 'panel', path: pathname })}
          >
            <PanelRightIcon />
          </button>
        </div>
      </header>

      <main className="workspace-main" id="content" tabIndex={-1} ref={content} key={view}>
        {view === 'detail' && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>
                <Link to="/app/analyses">Reviews</Link>
              </li>
              <li aria-current="page">
                {detail ? `${repoName(detail.repo)} #${detail.prNumber}` : 'Analysis'}
              </li>
            </ol>
          </nav>
        )}
        <Outlet context={workspace} />
      </main>

      {box === 'search' && <SearchDialog runs={list} onClose={() => setOpen(null)} />}
      {box === 'panel' && (
        <WorkspacePanel runs={list} pathname={pathname} api={api} onClose={() => setOpen(null)} />
      )}
      <ScrollRestoration />
    </div>
  )
}
