import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { ExternalIcon, MenuIcon, RefreshIcon, SearchIcon } from '@/components/icons'
import { locate, viewOf } from '@/features/shell/navigation'
import SearchDialog from '@/features/shell/SearchDialog'
import Sidebar from '@/features/shell/Sidebar'
import {
  githubRepoUrl,
  groupByRepo,
  repoName,
  useWorkspaceData,
} from '@/features/workspace/workspace'
import '@/styles/ds.css'
import '@/styles/tokens.css'
import '@/styles/shell.css'
import '@/styles/sidebar.css'

/** Bu genislikten dar ekranda kenar menusu gizlenir, ust cubuktaki dugmeyle acilir. */
const COMPACT = '(max-width: 960px)'
const COLLAPSE_KEY = 'devlens.sidebar'

function useCompact(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(COMPACT)
      query.addEventListener('change', notify)
      return () => query.removeEventListener('change', notify)
    },
    () => window.matchMedia(COMPACT).matches,
  )
}

/** Daraltma tercihi yalnizca bu tarayicida saklanir; saklanamazsa genis acilir. */
function useCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === 'collapsed'
    } catch {
      return false
    }
  })

  function toggle() {
    setCollapsed(!collapsed)
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? 'expanded' : 'collapsed')
    } catch {
      // Depolama kapaliysa tercih yalnizca bu oturumda kalir.
    }
  }

  return [collapsed, toggle] as const
}

export default function AppLayout() {
  const location = useLocation()
  const { pathname } = location
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { workspace, api } = useWorkspaceData()
  const { analyses } = workspace
  const compact = useCompact()
  const [collapsed, toggleCollapsed] = useCollapsed()
  // Acilir kutular acildiklari sayfaya baglidir; baska sayfaya gecince kendiliginden kapanir.
  const [open, setOpen] = useState<{ box: 'search' | 'menu'; path: string } | null>(null)
  const box = open?.path === pathname ? open.box : null
  const [scrolled, setScrolled] = useState(false)
  const content = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const previous = useRef(pathname)
  const menuOpen = compact && box === 'menu'

  useEffect(() => {
    if (menuOpen) menu.current?.showModal()
  }, [menuOpen])

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4)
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

  const found = locate(pathname)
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
    setOpen(null)
    navigate(`${scoped ? pathname : '/app'}${query}`, { replace: scoped })
  }

  const side = {
    pathname,
    repos,
    scope,
    onScope: chooseRepo,
    api,
    onSearch: () => setOpen({ box: 'search', path: pathname }),
    runs: list,
  }

  return (
    <div className="shell" data-view={view} data-collapsed={(!compact && collapsed) || undefined}>
      <a className="skip-link" href="#content">
        Skip to content
      </a>

      {!compact && (
        <aside className="shell-side" aria-label="Sidebar">
          <Sidebar {...side} collapsed={collapsed} onToggle={toggleCollapsed} />
        </aside>
      )}

      <div className="shell-body">
        <header className="top" data-scrolled={scrolled || undefined}>
          {compact && (
            <button
              type="button"
              className="ds-btn"
              data-icon
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setOpen({ box: 'menu', path: pathname })}
            >
              <MenuIcon />
            </button>
          )}
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>{found?.group.label ?? 'Workspace'}</li>
              {detailId ? (
                <>
                  <li>
                    <Link to="/app/analyses">Reviews</Link>
                  </li>
                  <li aria-current="page">
                    {detail ? `${repoName(detail.repo)} #${detail.prNumber}` : 'Analysis'}
                  </li>
                </>
              ) : (
                <li aria-current="page">{found?.item.label ?? 'Not found'}</li>
              )}
            </ol>
          </nav>

          <div className="top-actions">
            <span className="top-note" role="status">
              {workspace.refreshFailed && analyses.status === 'ok' ? 'Refresh failed' : ''}
            </span>
            {/* Genis ekranda arama kenar menusundedir; dar ekranda menu kapali oldugu icin ikon kalir. */}
            {compact && (
              <button
                type="button"
                className="ds-btn"
                data-icon
                aria-label="Search reviews"
                aria-keyshortcuts="Control+K Meta+K"
                onClick={() => setOpen({ box: 'search', path: pathname })}
              >
                <SearchIcon />
              </button>
            )}
            {/* Ayrinti sayfasi kendi istegini yapar; liste yenilemesi orada gosterilmez. */}
            {view !== 'detail' && view !== 'planned' && (
              <button
                type="button"
                className="ds-btn top-refresh"
                onClick={workspace.refresh}
                disabled={workspace.refreshing}
                data-busy={workspace.refreshing || undefined}
                aria-label={workspace.refreshing ? 'Refreshing' : 'Refresh'}
              >
                <RefreshIcon />
                <span>{workspace.refreshing ? 'Refreshing' : 'Refresh'}</span>
              </button>
            )}
            {githubUrl && (
              <a
                className="ds-btn top-github"
                data-icon
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${githubRepo} on GitHub in a new tab`}
                data-tip="Open on GitHub"
              >
                <ExternalIcon />
              </a>
            )}
          </div>
        </header>

        <main className="workspace-main" id="content" tabIndex={-1} ref={content} key={view}>
          <Outlet context={workspace} />
        </main>
      </div>

      {menuOpen && (
        <dialog
          ref={menu}
          className="side-dialog"
          aria-label="Menu"
          onClose={() => setOpen(null)}
          onClick={(event) => event.target === event.currentTarget && setOpen(null)}
        >
          <Sidebar {...side} onClose={() => setOpen(null)} />
        </dialog>
      )}
      {box === 'search' && <SearchDialog runs={list} onClose={() => setOpen(null)} />}
      <ScrollRestoration />
    </div>
  )
}
