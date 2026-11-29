import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { LogoMark } from '@/components/icons'

export default function MainLayout() {
  const { pathname } = useLocation()
  const content = useRef<HTMLElement>(null)
  const previous = useRef(pathname)

  // Sayfa degisince odak icerige tasinir; ilk yuklemede dokunulmaz.
  useEffect(() => {
    if (previous.current !== pathname) content.current?.focus({ preventScroll: true })
    previous.current = pathname
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <Link className="brand" to="/">
            <LogoMark />
            DevLens
          </Link>
          <nav aria-label="Main">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/analyses">Analyses</NavLink>
          </nav>
        </div>
      </header>
      <main className="app-main" id="content" tabIndex={-1} ref={content}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  )
}
