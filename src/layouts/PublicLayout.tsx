import { Link, Outlet, ScrollRestoration, useMatch } from 'react-router-dom'
import { ChevronIcon, LogoMark } from '@/components/icons'
import LandingNav from '@/features/landing/LandingNav'

/** Karsilama sayfasi: disaridan gelenin gordugu yuz. Uygulamanin kendisi /app altindadir. */
export default function PublicLayout() {
  // Karsilama sayfasinin kendi ust cubugu ve tam genislikte acilisi var; diger genel sayfalar ayni kalir.
  const isLanding = useMatch('/') !== null

  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      {isLanding ? (
        <LandingNav />
      ) : (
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
      )}
      <main className={isLanding ? undefined : 'app-main'} id="content" tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  )
}
