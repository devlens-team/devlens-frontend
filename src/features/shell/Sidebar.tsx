import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronIcon,
  CrossIcon,
  DownIcon,
  ExternalIcon,
  LogoMark,
  RepoIcon,
  SearchIcon,
  SignOutIcon,
  UpIcon,
} from '@/components/icons'
import { statusText } from '@/features/analyses/status'
import { useSession } from '@/features/auth/session'
import ConfirmDialog from '@/features/shell/ConfirmDialog'
import { repoHealth, runsByRepo } from '@/features/repositories/repoHealth'
import { API_TEXT, isActive, isPlanned, NAV_GROUPS } from '@/features/shell/navigation'
import { repoName, type ApiState } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

const REVIEWS = '/app/analyses'
const SUB_KEY = 'devlens.sidebar.reviews'

/** Reviews sayfasindaki sonuc sekmeleriyle ayni adres parametresi. */
const SUB_ITEMS = [
  { filter: 'findings', label: 'With findings', tone: 'findings' },
  { filter: 'clean', label: 'Clean', tone: 'clean' },
  { filter: 'failed', label: 'Failed', tone: 'failed' },
] as const

function ago(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 60) return `${Math.max(1, minutes)}m`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`
  return `${Math.round(minutes / 1440)}d`
}

export interface SidebarProps {
  pathname: string
  repos: string[]
  scope: string | null
  onScope: (repo: string) => void
  api: { state: ApiState; checkedAt: Date | null }
  collapsed?: boolean
  /** Genis ekran: daralt ve genislet. */
  onToggle?: () => void
  /** Dar ekran: acilir menuyu kapat. */
  onClose?: () => void
  /** Arama kutusunu acar; ustteki arama dugmesi ile ayni islem. */
  onSearch?: () => void
  /** Calisma alaninda zaten yuklu analizler: rozet ve depo ozeti bunlardan okunur. */
  runs?: AnalysisSummary[]
}

export default function Sidebar({
  pathname,
  repos,
  scope,
  onScope,
  api,
  collapsed = false,
  onToggle,
  onClose,
  onSearch,
  runs = [],
}: SidebarProps) {
  const checked = api.checkedAt?.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const apiLine = checked ? `${API_TEXT[api.state]} · ${checked}` : API_TEXT[api.state]

  const { user, signOut } = useSession()
  const [leaving, setLeaving] = useState(false)
  const [menu, setMenu] = useState(false)
  const [reposOpen, setReposOpen] = useState(false)
  const [params] = useSearchParams()
  const [subOpen, setSubOpen] = useState(() => {
    try {
      return localStorage.getItem(SUB_KEY) === 'open'
    } catch {
      return false
    }
  })

  function toggleSub() {
    const next = !subOpen
    setSubOpen(next)
    try {
      localStorage.setItem(SUB_KEY, next ? 'open' : 'closed')
    } catch {
      // Depolama kapaliysa tercih yalnizca bu oturumda kalir.
    }
  }

  // Yalniz zaten yuklu analizlerden: toplam calistirma sayisi ve depo ozetleri.
  const byRepo = runsByRepo(runs)
  const activeFilter = pathname === REVIEWS ? params.get('filter') : null
  const subQuery = (filter: string) =>
    `${REVIEWS}?filter=${filter}${scope ? `&repo=${encodeURIComponent(scope)}` : ''}`

  const nav = useRef<HTMLElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const account = useRef<HTMLDivElement>(null)
  const scopeButton = useRef<HTMLButtonElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)

  // Isaret secili baglantinin arkasina tasinir; ilk yerlesimde kaymaz.
  useLayoutEffect(() => {
    const list = nav.current
    const mark = marker.current
    if (!list || !mark) return
    const place = () => {
      const link = list.querySelector<HTMLElement>('a[aria-current]')
      mark.hidden = !link
      // Baglantinin ust konumu menuye gore olculur; ic ice konumlu kutular sonucu bozmaz.
      if (link) {
        const top = link.getBoundingClientRect().top - list.getBoundingClientRect().top
        mark.style.translate = `0 ${top + list.scrollTop}px`
      }
    }
    place()
    const frame = requestAnimationFrame(() => mark.setAttribute('data-moving', ''))
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [pathname, collapsed])

  // Kullanici menusu: disariya tiklamak ya da Esc kapatir.
  useEffect(() => {
    if (!menu) return
    const onPointer = (event: PointerEvent) => {
      if (!account.current?.contains(event.target as Node)) setMenu(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menu])

  // Depo alt paneli: acilinca odak geri okuna, kapanınca depo dugmesine gider.
  function openRepos() {
    setReposOpen(true)
    requestAnimationFrame(() => backButton.current?.focus({ preventScroll: true }))
  }

  function closeRepos() {
    setReposOpen(false)
    requestAnimationFrame(() => scopeButton.current?.focus({ preventScroll: true }))
  }

  useEffect(() => {
    if (!reposOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setReposOpen(false)
        requestAnimationFrame(() => scopeButton.current?.focus({ preventScroll: true }))
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [reposOpen])

  function choose(repo: string) {
    setReposOpen(false)
    onScope(repo)
  }

  const scopeLabel = scope ? repoName(scope) : 'All repositories'
  const login = user?.login ?? null
  const initial = (login ?? 'D').slice(0, 1)
  // Daraltilmis menude depo dugmesi once menuyu genisletir, sonra alt paneli acar.
  const showRepos = reposOpen && !collapsed

  return (
    <div className="side" data-repos={showRepos || undefined}>
      {onToggle && (
        <button
          type="button"
          className="side-edge"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          data-tip={collapsed ? 'Expand' : undefined}
          onClick={onToggle}
        >
          <ChevronIcon />
        </button>
      )}

      <div className="side-views">
        <div className="side-view side-main" inert={showRepos || undefined}>
          <div className="side-head">
            <Link className="side-brand" to="/" title="DevLens website">
              <LogoMark />
              <span className="side-text">
                <b>DevLens</b>
                <small>AI code review</small>
              </span>
            </Link>
            {onClose && (
              <button
                type="button"
                className="side-close"
                aria-label="Close menu"
                onClick={onClose}
              >
                <CrossIcon />
              </button>
            )}
          </div>

          <button
            type="button"
            className="side-search"
            aria-label="Search reviews"
            aria-keyshortcuts="Control+K Meta+K"
            data-tip={collapsed ? 'Search reviews' : undefined}
            onClick={onSearch}
          >
            <SearchIcon />
            <span className="side-text">Search reviews</span>
            <kbd className="kbd side-text" aria-hidden="true">
              Ctrl K
            </kbd>
          </button>

          <hr className="side-rule" />

          <button
            type="button"
            ref={scopeButton}
            className="side-scope"
            aria-haspopup="true"
            aria-label={`Repository: ${scope ?? 'all repositories'}. Choose`}
            data-tip={collapsed ? (scope ?? 'All repositories') : undefined}
            onClick={() => {
              if (collapsed) onToggle?.()
              openRepos()
            }}
          >
            <RepoIcon />
            <span className="side-text">{scopeLabel}</span>
            <span className="side-text side-more">
              <ChevronIcon />
            </span>
          </button>

          <nav aria-label="Workspace" ref={nav}>
            <span className="side-marker" aria-hidden="true" ref={marker} />
            {NAV_GROUPS.map((group) => (
              <div
                className="side-group"
                key={group.label}
                data-planned={group.planned || undefined}
              >
                <p id={`nav-${group.label}`}>
                  <span className="side-text">{group.label}</span>
                  {group.planned && <small className="side-text">Planned</small>}
                </p>
                <ul aria-labelledby={`nav-${group.label}`}>
                  {group.items.map((item) => {
                    const expandable = item.to === REVIEWS
                    const badge = expandable && runs.length > 0 ? runs.length : null
                    const tip = badge === null ? item.label : `${item.label} ${badge}`
                    return (
                      <li key={item.to} data-expandable={expandable || undefined}>
                        <Link
                          to={item.to}
                          aria-current={isActive(item, pathname) ? 'page' : undefined}
                          title={
                            isPlanned(group, item)
                              ? `${item.label}: planned, not available yet`
                              : undefined
                          }
                          data-tip={collapsed ? tip : undefined}
                          onClick={onClose}
                        >
                          <item.icon />
                          <span className="side-text">{item.label}</span>
                          {!group.planned && item.planned && (
                            <small className="side-text side-planned">Planned</small>
                          )}
                          {badge !== null && (
                            <span className="side-badge">
                              {badge}
                              <span className="visually-hidden"> runs</span>
                            </span>
                          )}
                        </Link>
                        {expandable && (
                          <>
                            <button
                              type="button"
                              className="side-expand"
                              aria-expanded={subOpen}
                              aria-controls="side-sub-reviews"
                              aria-label={subOpen ? 'Hide review filters' : 'Show review filters'}
                              onClick={toggleSub}
                            >
                              <DownIcon />
                            </button>
                            <div className="side-sub-wrap" data-open={subOpen || undefined}>
                              <ul
                                className="side-sub"
                                id="side-sub-reviews"
                                inert={!subOpen || undefined}
                              >
                                {SUB_ITEMS.map((sub) => (
                                  <li key={sub.filter}>
                                    <Link
                                      to={subQuery(sub.filter)}
                                      data-tone={sub.tone}
                                      data-active={activeFilter === sub.filter || undefined}
                                      onClick={onClose}
                                    >
                                      <i aria-hidden="true" />
                                      {sub.label}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="side-foot" ref={account}>
            {menu && (
              <div className="side-menu" role="menu" aria-label="Account">
                <Link
                  to="/"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false)
                    onClose?.()
                  }}
                >
                  <ExternalIcon />
                  Back to website
                </Link>
                {user && (
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="dialog"
                    onClick={() => {
                      setMenu(false)
                      setLeaving(true)
                    }}
                  >
                    <SignOutIcon />
                    Sign out
                  </button>
                )}
              </div>
            )}
            <button
              type="button"
              className="side-account"
              aria-haspopup="menu"
              aria-expanded={menu}
              data-tip={collapsed ? (login ?? 'Account') : undefined}
              onClick={() => setMenu(!menu)}
            >
              <span className="side-avatar" data-state={api.state}>
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <span aria-hidden="true">{initial}</span>
                )}
                <i aria-hidden="true" />
              </span>
              <span className="side-text side-who">
                <b>{login ?? 'Local workspace'}</b>
                <small data-state={api.state} role="status">
                  {apiLine}
                </small>
              </span>
              <span className="side-text side-swap" aria-hidden="true">
                <UpIcon />
                <DownIcon />
              </span>
            </button>
          </div>
        </div>

        <div className="side-view side-repos" inert={!showRepos || undefined}>
          <div className="side-head">
            <button
              type="button"
              ref={backButton}
              className="side-return"
              aria-label="Back to menu"
              onClick={closeRepos}
            >
              <ArrowLeftIcon />
            </button>
            <p className="side-title">
              <b>Repositories</b>
              <small>{repos.length} connected</small>
            </p>
          </div>
          <ul className="side-repo-list" aria-label="Repositories">
            <li>
              <button
                type="button"
                aria-pressed={!scope}
                className="side-repo"
                onClick={() => choose('')}
              >
                <span className="side-repo-mark">
                  <RepoIcon />
                </span>
                <span className="side-repo-text">
                  <b>All repositories</b>
                  <small>{runs.length === 1 ? '1 review' : `${runs.length} reviews`}</small>
                </span>
                {!scope && <CheckIcon />}
              </button>
            </li>
            {repos.map((repo) => {
              const list = byRepo.get(repo)
              const health = list && list.length > 0 ? repoHealth(list) : null
              return (
                <li key={repo}>
                  <button
                    type="button"
                    aria-pressed={scope === repo}
                    className="side-repo"
                    onClick={() => choose(repo)}
                  >
                    <span className="side-repo-mark">{repoName(repo).slice(0, 1)}</span>
                    <span className="side-repo-text">
                      <b>
                        {repoName(repo)}
                        {health && health.openTotal > 0 && (
                          <i className="side-dot" role="img" aria-label="Has open findings" />
                        )}
                      </b>
                      <small>
                        {health
                          ? `PR #${health.latest.prNumber} · ${statusText(health.latest.status)}`
                          : repo.slice(0, repo.indexOf('/'))}
                      </small>
                    </span>
                    {scope === repo && <CheckIcon />}
                    {health && (
                      <time dateTime={health.latest.createdAt}>{ago(health.latest.createdAt)}</time>
                    )}
                  </button>
                </li>
              )
            })}
            {scope && !repos.includes(scope) && (
              <li>
                <button
                  type="button"
                  aria-pressed
                  className="side-repo"
                  onClick={() => choose(scope)}
                >
                  <span className="side-repo-mark">{repoName(scope).slice(0, 1)}</span>
                  <span className="side-repo-text">
                    <b>{scope}</b>
                  </span>
                  <CheckIcon />
                </button>
              </li>
            )}
          </ul>
          <div className="side-connect">
            <Link
              to="/app/repositories"
              onClick={() => {
                setReposOpen(false)
                onClose?.()
              }}
            >
              Connect a repository
            </Link>
            <p>Opens Repositories, where the GitHub App is installed.</p>
          </div>
        </div>
      </div>

      {leaving && user && (
        <ConfirmDialog
          title="Sign out of DevLens?"
          message={`You are signed in as ${user.login}. You will need to sign in with GitHub again to read reviews.`}
          confirmLabel="Sign out"
          cancelLabel="Stay signed in"
          onConfirm={signOut}
          onClose={() => setLeaving(false)}
        />
      )}
    </div>
  )
}
