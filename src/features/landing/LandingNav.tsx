import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/icons'
import './landing.css'

export default function LandingNav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > window.innerHeight * 0.7)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <header className="lp lp-nav" data-scrolled={scrolled || undefined}>
      <Link className="lp-brand" to="/">
        <LogoMark />
        DevLens
      </Link>
      <nav aria-label="Main" className="lp-links lp-glass">
        <Link to="#how-it-works">How it works</Link>
        <Link to="#security">Security</Link>
        <Link to="/app/analyses">Reviews</Link>
        <Link to="/app/repositories">Repositories</Link>
      </nav>
      <Link className="lp-button lp-glass lp-nav-cta" to="/app">
        Open the app
      </Link>
    </header>
  )
}
