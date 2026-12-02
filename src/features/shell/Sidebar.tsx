import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CrossIcon,
  ExternalIcon,
  LogoMark,
  RepoIcon,
  SidebarIcon,
  SignOutIcon,
} from '@/components/icons'
import { useSession } from '@/features/auth/session'
import ConfirmDialog from '@/features/shell/ConfirmDialog'
import { API_TEXT, isActive, isPlanned, NAV_GROUPS } from '@/features/shell/navigation'
import { repoName, type ApiState } from '@/features/workspace/workspace'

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
}: SidebarProps) {
  const checked = api.checkedAt?.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const { user, signOut } = useSession()
  const [leaving, setLeaving] = useState(false)

  const nav = useRef<HTMLElement>(null)
  const marker = useRef<HTMLSpanElement>(null)

  // Isaret secili baglantinin arkasina tasinir; ilk yerlesimde kaymaz.
  useLayoutEffect(() => {
    const list = nav.current
    const mark = marker.current
    if (!list || !mark) return
    const place = () => {
      const link = list.querySelector<HTMLElement>('a[aria-current]')
      mark.hidden = !link
      if (link) mark.style.translate = `0 ${link.offsetTop}px`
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

  return (
    <div className="side">
      <div className="side-head">
        <Link className="side-brand" to="/" title="DevLens website">
          <LogoMark />
          <span className="side-text">DevLens</span>
        </Link>
        {onToggle && (
          <button
            type="button"
            className="side-toggle"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            onClick={onToggle}
          >
            <SidebarIcon />
          </button>
        )}
        {onClose && (
          <button type="button" className="side-toggle" aria-label="Close menu" onClick={onClose}>
            <CrossIcon />
          </button>
        )}
      </div>

      {collapsed ? (
        <button
          type="button"
          className="side-scope"
          aria-label={`Repository: ${scope ?? 'all repositories'}. Expand to change`}
          title={scope ?? 'All repositories'}
          onClick={onToggle}
        >
          <RepoIcon />
        </button>
      ) : (
        <label className="side-scope">
          <RepoIcon />
          <span className="visually-hidden">Repository</span>
          <select value={scope ?? ''} onChange={(event) => onScope(event.target.value)}>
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

      <nav aria-label="Workspace" ref={nav}>
        <span className="side-marker" aria-hidden="true" ref={marker} />
        {NAV_GROUPS.map((group) => (
          <div className="side-group" key={group.label} data-planned={group.planned || undefined}>
            <p id={`nav-${group.label}`}>
              <span className="side-text">{group.label}</span>
              {group.planned && <small className="side-text">Planned</small>}
            </p>
            <ul aria-labelledby={`nav-${group.label}`}>
              {group.items.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={isActive(item, pathname) ? 'page' : undefined}
                    title={
                      isPlanned(group, item)
                        ? `${item.label}: planned, not available yet`
                        : collapsed
                          ? item.label
                          : undefined
                    }
                    onClick={onClose}
                  >
                    <item.icon />
                    <span className="side-text">{item.label}</span>
                    {!group.planned && item.planned && (
                      <small className="side-text side-planned">Planned</small>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="side-foot">
        <p
          className="side-api"
          data-state={api.state}
          role="status"
          title={checked ? `${API_TEXT[api.state]}, checked ${checked}` : API_TEXT[api.state]}
        >
          <span className="side-text">
            {API_TEXT[api.state]}
            {checked && <small>checked {checked}</small>}
          </span>
        </p>
        <Link className="side-back" to="/" title="Back to website">
          <ExternalIcon />
          <span className="side-text">Back to website</span>
        </Link>
        {user && (
          <>
            <p className="side-user" title={`Signed in as ${user.login}`}>
              {user.avatarUrl && <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />}
              <span className="side-text">{user.login}</span>
            </p>
            <button
              type="button"
              className="side-back"
              title="Sign out"
              aria-haspopup="dialog"
              onClick={() => setLeaving(true)}
            >
              <SignOutIcon />
              <span className="side-text">Sign out</span>
            </button>
            {leaving && (
              <ConfirmDialog
                title="Sign out of DevLens?"
                message={`You are signed in as ${user.login}. You will need to sign in with GitHub again to read reviews.`}
                confirmLabel="Sign out"
                cancelLabel="Stay signed in"
                onConfirm={signOut}
                onClose={() => setLeaving(false)}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
