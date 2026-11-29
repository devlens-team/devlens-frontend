import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { listAnalyses } from '@/api/analysisApi'
import { ping } from '@/api/healthApi'
import {
  ActivityIcon,
  ChevronIcon,
  CodeIcon,
  CrossIcon,
  DashboardIcon,
  LogoMark,
  MenuIcon,
  RepoIcon,
} from '@/components/icons'
import { analysesHref, groupByRepo, repoName } from '@/features/workspace/workspace'
import { useApiData } from '@/hooks/useApiData'

/** Bu genislikten dar ekranda menu gizlenir, ust cubuktaki dugmeyle acilir. */
const COMPACT = '(max-width: 959px)'

type ServiceState = 'loading' | 'ok' | 'error'

const SERVICE_TEXT: Record<ServiceState, string> = {
  loading: 'Checking the service',
  ok: 'All systems running',
  error: 'Backend unreachable',
}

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

function pageTitle(pathname: string): string {
  if (pathname.startsWith('/app/analyses/')) return 'Analysis'
  if (pathname.startsWith('/app/analyses')) return 'Reviews'
  if (pathname.startsWith('/app/repositories')) return 'Repositories'
  return 'Overview'
}

export default function AppLayout() {
  const location = useLocation()
  const { pathname, search } = location
  const analyses = useApiData(listAnalyses)
  const compact = useCompact()
  // Menu acildigi gezinme anina baglidir; yeni bir sayfaya ya da filtreye gecince kendiliginden kapanir.
  const [menuOpenAt, setMenuOpenAt] = useState<string | null>(null)
  const menuOpen = menuOpenAt === location.key
  const [service, setService] = useState<ServiceState>('loading')
  const content = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const previous = useRef(pathname)
  const pendingFocus = useRef<'content' | 'menu' | null>(null)
  const wasOpen = useRef(false)
  const sidebar = useRef<HTMLElement>(null)

  useEffect(() => {
    ping().then(
      () => setService('ok'),
      () => setService('error'),
    )
  }, [])

  // Sayfa degistiyse odak icerige tasinir; ilk yuklemede dokunulmaz.
  useEffect(() => {
    if (previous.current !== pathname) pendingFocus.current = 'content'
    previous.current = pathname
  }, [pathname])

  // Odak, menu kapanip arkadaki sayfa yeniden erisilebilir olduktan sonra tasinir.
  useEffect(() => {
    if (menuOpen) {
      wasOpen.current = true
      return
    }
    // Menudeki bir filtre linki ayni sayfada kalir; odak kaybolmasin diye icerige alinir.
    const lost =
      wasOpen.current &&
      (document.activeElement === document.body ||
        sidebar.current?.contains(document.activeElement))
    if (pendingFocus.current === 'content' || (pendingFocus.current === null && lost)) {
      content.current?.focus({ preventScroll: true })
    }
    if (pendingFocus.current === 'menu') menuButton.current?.focus()
    pendingFocus.current = null
    wasOpen.current = false
  }, [menuOpen, location.key])

  useEffect(() => {
    if (!menuOpen) return
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  function closeMenu() {
    pendingFocus.current = 'menu'
    setMenuOpenAt(null)
  }

  const repos = analyses.status === 'ok' ? groupByRepo(analyses.data) : []
  const activeRepo = pathname === '/app/analyses' ? new URLSearchParams(search).get('repo') : null
  const reviewCount = analyses.status === 'ok' ? analyses.data.length : null
  // Dar ekranda kapali menu klavye ve ekran okuyucudan da gizlenir.
  const hidden = compact && !menuOpen

  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        Skip to content
      </a>

      {compact && menuOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={closeMenu}
        />
      )}

      <aside
        id="sidebar"
        ref={sidebar}
        className="sidebar"
        data-open={menuOpen}
        inert={hidden}
        aria-label="Sidebar"
      >
        <div className="sidebar-head">
          <Link className="brand" to="/">
            <LogoMark />
            <span>
              DevLens
              <small>AI code review</small>
            </span>
          </Link>
          {compact && (
            <button
              ref={closeButton}
              type="button"
              className="icon-button"
              aria-label="Close menu"
              onClick={closeMenu}
            >
              <CrossIcon />
            </button>
          )}
        </div>

        <nav className="sidebar-section" aria-labelledby="workspace-label">
          <p className="sidebar-label" id="workspace-label">
            Workspace
          </p>
          <ul>
            <li>
              <NavLink className="nav-item" to="/app" end>
                <DashboardIcon />
                Overview
              </NavLink>
            </li>
            <li>
              <NavLink className="nav-item" to="/app/analyses">
                <CodeIcon />
                Reviews
                {reviewCount !== null && (
                  <span className="nav-count">
                    {reviewCount}
                    <span className="visually-hidden"> reviews</span>
                  </span>
                )}
              </NavLink>
            </li>
            <li>
              <NavLink className="nav-item" to="/app/repositories">
                <RepoIcon />
                Repositories
              </NavLink>
            </li>
            <li>
              {/* Backend'de karsiligi yok; neden tiklanamadigi yaninda yazar. */}
              <span className="nav-item" aria-disabled="true">
                <ActivityIcon />
                Experiments
                <span className="nav-soon">Soon</span>
              </span>
            </li>
          </ul>
        </nav>

        {repos.length > 0 && (
          <nav className="sidebar-section" aria-labelledby="repos-label">
            <p className="sidebar-label" id="repos-label">
              Repositories
            </p>
            <ul>
              {repos.map(({ repo }) => (
                <li key={repo}>
                  <Link
                    className="nav-item nav-repo"
                    to={analysesHref(repo)}
                    aria-current={activeRepo === repo ? 'page' : undefined}
                    title={repo}
                  >
                    <RepoIcon />
                    <span>{repoName(repo)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="sidebar-foot">
          <span className="service-state" data-state={service} role="status">
            {SERVICE_TEXT[service]}
          </span>
        </div>
      </aside>

      {/* Menu acikken arkadaki sayfa klavyeyle de ulasilamaz olur. */}
      <div className="workspace" inert={compact && menuOpen}>
        <header className="topbar">
          {compact && (
            <button
              ref={menuButton}
              type="button"
              className="icon-button"
              aria-label="Open menu"
              aria-controls="sidebar"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpenAt(location.key)}
            >
              <MenuIcon />
            </button>
          )}
          <nav aria-label="Breadcrumb" className="breadcrumb">
            <ol>
              <li>
                <Link to="/app">Workspace</Link>
              </li>
              <li aria-current="page">
                <ChevronIcon />
                {pageTitle(pathname)}
              </li>
            </ol>
          </nav>
        </header>

        <main className="workspace-main" id="content" tabIndex={-1} ref={content}>
          <Outlet context={analyses} />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
