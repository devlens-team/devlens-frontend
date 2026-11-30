import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/icons'
import './landing.css'

export default function LandingNav() {
  return (
    <header className="lp lp-nav">
      <Link className="lp-brand" to="/">
        <LogoMark />
        DevLens
      </Link>
      <nav aria-label="Main" className="lp-links lp-glass">
        <Link to="#flow-title">How it works</Link>
        <Link to="/app/analyses">Reviews</Link>
        <Link to="/app/repositories">Repositories</Link>
      </nav>
      <Link className="lp-button lp-glass lp-nav-cta" to="/app">
        Open the app
      </Link>
    </header>
  )
}
