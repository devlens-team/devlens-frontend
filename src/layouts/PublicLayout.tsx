import { Link, Outlet, ScrollRestoration } from 'react-router-dom'
import { ChevronIcon, LogoMark } from '@/components/icons'

/** Karsilama sayfasi: disaridan gelenin gordugu yuz. Uygulamanin kendisi /app altindadir. */
export default function PublicLayout() {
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
            <Link className="button button-quiet header-cta" to="/app">
              Open the app
              <ChevronIcon />
            </Link>
          </nav>
        </div>
      </header>
      <main className="app-main" id="content" tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  )
}
