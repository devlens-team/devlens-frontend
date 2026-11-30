import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useSearchParams,
} from 'react-router-dom'
import {
  CrossIcon,
  ExternalIcon,
  LogoMark,
  MenuIcon,
  OverviewMark,
  RefreshIcon,
  ReposMark,
  ReviewsMark,
  SidebarIcon,
} from '@/components/icons'
import { RunTrace } from '@/features/analyses/marks'
import {
  analysesHref,
  githubRepoUrl,
  groupByRepo,
  repoName,
  useWorkspaceData,
} from '@/features/workspace/workspace'
import '@/styles/shell.css'

/** Bu genislikten dar ekranda menu gizlenir, ust cubuktaki dugmeyle acilir. */
const COMPACT = '(max-width: 959px)'
const COLLAPSE_KEY = 'devlens.sidebar'

const API_TEXT = {
  checking: 'Checking the API',
  reachable: 'API reachable',
  unreachable: 'API unreachable',
}

const NAV = [
  { to: '/app', label: 'Overview', view: 'overview', icon: OverviewMark, end: true },
  { to: '/app/analyses', label: 'Reviews', view: 'reviews', icon: ReviewsMark, end: false },
  {
    to: '/app/repositories',
    label: 'Repositories',
    view: 'repositories',
    icon: ReposMark,
    end: false,
  },
]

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
  const { workspace, api } = useWorkspaceData()
  const { analyses } = workspace
  const compact = useCompact()
  const [collapsedChoice, toggleCollapsed] = useCollapsed()
  const collapsed = collapsedChoice && !compact
  // Menu acildigi gezinme anina baglidir; yeni bir sayfaya ya da filtreye gecince kendiliginden kapanir.
  const [menuOpenAt, setMenuOpenAt] = useState<string | null>(null)
  const menuOpen = menuOpenAt === location.key
  const [scrolled, setScrolled] = useState(false)
  const content = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const previous = useRef(pathname)
  const pendingFocus = useRef<'content' | 'menu' | null>(null)
  const wasOpen = useRef(false)
  const sidebar = useRef<HTMLElement>(null)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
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

  const list = analyses.status === 'ok' ? analyses.data : []
  const repos = groupByRepo(list)
  const scope = params.get('repo')
  const activeRepo = pathname === '/app/analyses' ? scope : null
  const activeIndex = NAV.findIndex((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )

  // Ust cubuk: bulunulan yer ve yalnizca o sayfada gercekten calisan eylemler.
  const detailId = pathname.startsWith('/app/analyses/') ? pathname.split('/')[3] : null
  const detail = list.find((analysis) => analysis.id === detailId)
  const crumbs: { label: string; to?: string }[] =
    activeIndex === -1
      ? [{ label: 'Not found' }]
      : [{ label: NAV[activeIndex].label, to: NAV[activeIndex].to }]
  if (detailId) {
    crumbs.push({ label: detail ? `${repoName(detail.repo)} #${detail.prNumber}` : 'Analysis' })
  } else if (scope && activeIndex !== 2) {
    crumbs.push({ label: scope })
  }
  const githubRepo =
    pathname === '/app' ? (scope ?? (repos.length === 1 ? repos[0].repo : null)) : null
  const githubUrl = githubRepo ? githubRepoUrl(githubRepo) : null
  const view = detailId ? 'detail' : activeIndex === -1 ? 'other' : NAV[activeIndex].view
  // Dar ekranda kapali menu klavye ve ekran okuyucudan da gizlenir.
  const hidden = compact && !menuOpen

  return (
    <div className="shell" data-collapsed={collapsed || undefined} data-view={view}>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="shell-air" aria-hidden="true" />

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
          <Link className="sidebar-brand" to="/" title="DevLens website">
            <span className="brand-optic">
              <LogoMark />
            </span>
            <span className="sidebar-text">DevLens</span>
          </Link>
          {compact ? (
            <button
              ref={closeButton}
              type="button"
              className="icon-button"
              aria-label="Close menu"
              onClick={closeMenu}
            >
              <CrossIcon />
            </button>
          ) : (
            <button
              type="button"
              className="icon-button sidebar-toggle"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              onClick={toggleCollapsed}
            >
              <SidebarIcon />
            </button>
          )}
        </div>

        <nav aria-label="Workspace">
          <ul className="nav-list" style={{ '--active': activeIndex } as CSSProperties}>
            {activeIndex >= 0 && <li className="nav-glide" aria-hidden="true" />}
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink className="nav-item" to={item.to} end={item.end} title={item.label}>
                  <span className="nav-optic">
                    <item.icon />
                  </span>
                  <span className="sidebar-text">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {repos.length > 0 && (
          <nav className="sidebar-section" aria-labelledby="repos-label">
            <p className="sidebar-label sidebar-text" id="repos-label">
              Repositories
            </p>
            <ul>
              {repos.map(({ repo, latestStatus }) => (
                <li key={repo}>
                  <Link
                    className="repo-link"
                    to={analysesHref(repo)}
                    aria-current={activeRepo === repo ? 'page' : undefined}
                    title={`${repo}: latest run ${latestStatus.toLowerCase()}`}
                  >
                    <span className="repo-mark" data-status={latestStatus} aria-hidden="true">
                      {repoName(repo).charAt(0)}
                    </span>
                    <span className="repo-text sidebar-text">
                      <span>{repoName(repo)}</span>
                      {/* Son analizlerin izi; en yeni sagda. */}
                      <RunTrace
                        runs={list.filter((run) => run.repo === repo).toReversed()}
                        limit={7}
                      />
                    </span>
                    <span className="visually-hidden">
                      , latest run {latestStatus.toLowerCase()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="sidebar-planned sidebar-text">
          <p className="sidebar-label">Planned</p>
          <ul>
            <li>Patch history</li>
            <li>Experiments</li>
          </ul>
        </div>

        <div className="sidebar-foot">
          <p className="api-state" data-state={api.state} role="status" title={API_TEXT[api.state]}>
            <span key={api.checkedAt?.getTime() ?? 0} className="api-dot" aria-hidden="true" />
            <span className="sidebar-text">
              {API_TEXT[api.state]}
              {api.checkedAt && (
                <small>
                  checked{' '}
                  {api.checkedAt.toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </small>
              )}
            </span>
          </p>
          <Link className="website-link" to="/" title="Back to website">
            <ExternalIcon />
            <span className="sidebar-text">Back to website</span>
          </Link>
        </div>
      </aside>

      {/* Menu acikken arkadaki sayfa klavyeyle de ulasilamaz olur. */}
      <div className="workspace" inert={compact && menuOpen}>
        <header className="topbar" data-scrolled={scrolled || undefined}>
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
              {crumbs.map((crumb, index) => {
                const last = index === crumbs.length - 1
                return (
                  <li key={crumb.label} aria-current={last ? 'page' : undefined}>
                    {!last && crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
                  </li>
                )
              })}
            </ol>
          </nav>
          <div className="topbar-actions">
            <span className="topbar-note" role="status">
              {workspace.refreshFailed && analyses.status === 'ok' ? 'Refresh failed' : ''}
            </span>
            {/* Ayrinti sayfasi kendi istegini yapar; liste yenilemesi orada gosterilmez. */}
            {!detailId && activeIndex >= 0 && (
              <div className="topbar-cluster">
                <button
                  type="button"
                  className="topbar-button"
                  onClick={workspace.refresh}
                  disabled={workspace.refreshing}
                  data-busy={workspace.refreshing || undefined}
                >
                  <RefreshIcon />
                  <span>{workspace.refreshing ? 'Refreshing' : 'Refresh'}</span>
                </button>
                {githubUrl && (
                  <a className="topbar-button" href={githubUrl} target="_blank" rel="noreferrer">
                    <ExternalIcon />
                    <span>GitHub</span>
                    <span className="visually-hidden">: open {githubRepo} in a new tab</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="workspace-main" id="content" tabIndex={-1} ref={content} key={view}>
          <Outlet context={workspace} />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
