import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/icons'
import LensStage, { type LensMotion } from './LensStage'
import { useScene } from './useScene'
import './sections.css'

interface Props {
  paused: boolean
  onToggleMotion: () => void
}

export default function Finale({ paused, onToggleMotion }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const motion = useRef<LensMotion>({
    intro: 0,
    assemble: 0,
    scan: 0,
    found: 0,
    emit: 0,
    scroll: 0,
    dive: 0,
  })

  // Sayfa sonuna yaklastikca isiklar yeniden toplanir.
  useScene(root, {
    pin: false,
    build(timeline) {
      timeline
        .fromTo(motion.current, { intro: 0 }, { intro: 1, duration: 0.5, ease: 'none' }, 0)
        .fromTo(motion.current, { assemble: 0 }, { assemble: 1, duration: 0.7 }, 0)
    },
  })

  return (
    <div ref={root} className="lp lp-finale">
      <section className="lp-closing" aria-labelledby="closing-title">
        <LensStage motion={motion} slot={slot} paused={paused} quiet />
        <div ref={slot} className="lp-closing-slot" aria-hidden="true" />
        <div className="lp-closing-copy">
          <h2 id="closing-title">Look closer before you merge.</h2>
          <div className="lp-actions">
            <Link className="lp-button lp-button-solid" to="/app">
              Open the app
            </Link>
            <Link className="lp-button lp-glass" to="#how-it-works">
              See how it works
            </Link>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div>
          <Link className="lp-brand" to="/">
            <LogoMark />
            DevLens
          </Link>
          <p>AI-assisted review for pull requests.</p>
        </div>
        <nav aria-label="Footer">
          <Link to="#how-it-works">How it works</Link>
          <Link to="#security">Security</Link>
          <Link to="/app/analyses">Reviews</Link>
          <Link to="/app/repositories">Repositories</Link>
        </nav>
        <button type="button" className="lp-motion" onClick={onToggleMotion}>
          {paused ? 'Play motion' : 'Pause motion'}
        </button>
      </footer>
    </div>
  )
}
