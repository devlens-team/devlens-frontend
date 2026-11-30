import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import LensStage, { CARD_LIFT, type LensMotion } from './LensStage'
import './landing.css'

gsap.registerPlugin(ScrollTrigger)

/** Dalisin yapildigi ekranlar; landing.css icindeki medya sorgusuyla ayni olmali. */
const DIVE = '(min-width: 961px) and (min-height: 620px)'

export type ServiceState = 'loading' | 'ok' | 'error'

const SERVICE_TEXT: Record<ServiceState, string> = {
  loading: 'Checking the service',
  ok: 'Service online',
  error: 'Service unreachable',
}

const FONTS =
  'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Instrument+Serif&display=swap'

const TITLES = {
  lens: ['Your code.', 'Under a', 'smarter lens.'],
  diff: ['See what', 'your diff', 'is hiding.'],
}

/** Yalnizca gelistirmede: ?title=diff ile onceki baslik karsilastirilir. */
const TITLE =
  TITLES[
    import.meta.env.DEV && new URLSearchParams(window.location.search).get('title') === 'diff'
      ? 'diff'
      : 'lens'
  ]

interface Props {
  service: ServiceState
  paused: boolean
  onToggleMotion: () => void
}

export default function LandingHero({ service, paused, onToggleMotion }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const motion = useRef<LensMotion>({
    intro: 0,
    assemble: 0,
    scan: 0,
    found: 0,
    emit: 0,
    scroll: 0,
    dive: 0,
  })
  const opening = useRef<gsap.core.Timeline>(null)

  useLayoutEffect(() => {
    const media = gsap.matchMedia(track)
    const values = motion.current

    media.add('(prefers-reduced-motion: reduce)', () => {
      Object.assign(values, { intro: 1, assemble: 1, scan: 1, found: 1, emit: 1 })
    })

    media.add('(prefers-reduced-motion: no-preference)', () => {
      // Tek bir acilis sahnesi, sirayla: isik akislari girer, camlar yerine kayar, tarama gecer,
      // satir turuncuya doner, isik teli uzanir ve vardigi yerde bulgu karti belirir.
      opening.current = gsap
        .timeline()
        .fromTo(values, { intro: 0 }, { intro: 1, duration: 2.8, ease: 'power1.inOut' }, 0)
        .fromTo(values, { assemble: 0 }, { assemble: 1, duration: 2.8, ease: 'power3.out' }, 0.2)
        .from(
          '.lp-line > span',
          { yPercent: 112, duration: 1.3, ease: 'expo.out', stagger: 0.12 },
          0.4,
        )
        .from(
          '.lp-lede, .lp-actions',
          {
            opacity: 0,
            y: 12,
            filter: 'blur(4px)',
            duration: 0.8,
            ease: 'power2.out',
            stagger: 0.1,
            clearProps: 'filter',
          },
          1,
        )
        .fromTo(values, { scan: 0 }, { scan: 1, duration: 1.6, ease: 'power1.inOut' }, 2)
        .fromTo(values, { found: 0 }, { found: 1, duration: 0.6, ease: 'power2.out' }, 2.95)
        .fromTo(values, { emit: 0 }, { emit: 1, duration: 0.9, ease: 'power2.inOut' }, 3.35)
        .from(
          '.lp-finding',
          { opacity: 0, x: -14, scale: 0.97, duration: 0.9, ease: 'power3.out' },
          4.05,
        )
    })

    // Genis ekran: acilis sabitlenir, kaydirdikca mercegin icindeki koda dalinir.
    media.add(`${DIVE} and (prefers-reduced-motion: no-preference)`, () => {
      const dive = gsap.timeline({
        scrollTrigger: {
          trigger: track.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.5,
        },
      })
      dive
        .fromTo(values, { dive: 0 }, { dive: 1, duration: 1, ease: 'none' }, 0)
        .to('.lp-copy-inner', { y: -120, autoAlpha: 0, duration: 0.32, ease: 'power1.in' }, 0)
        .to('.lp-finding-lift', { y: 60, autoAlpha: 0, duration: 0.25, ease: 'power1.in' }, 0)
        .to('.lp-foot', { autoAlpha: 0, duration: 0.15 }, 0)
        .fromTo('.lp-hero-veil', { opacity: 0 }, { opacity: 1, duration: 0.32 }, 0.68)
    })

    // Dar ekran: sayfa akar, mercek geride kalir.
    media.add('(max-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
      const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 }
      gsap.fromTo(values, { scroll: 0 }, { scroll: 1, ease: 'none', scrollTrigger: scrub })
      gsap.to('.lp-copy-inner', { y: -80, opacity: 0.2, ease: 'none', scrollTrigger: scrub })
      gsap.to('.lp-finding-lift', { y: -CARD_LIFT, ease: 'none', scrollTrigger: scrub })
    })

    return () => media.revert()
  }, [])

  function toggleMotion() {
    if (!paused) opening.current?.progress(1)
    onToggleMotion()
  }

  return (
    <div ref={track} className="lp-hero-track">
      <section ref={root} className="lp lp-hero" aria-labelledby="hero-title">
        <link rel="stylesheet" href={FONTS} precedence="default" />
        <LensStage motion={motion} slot={slot} card={card} paused={paused} />
        <div ref={slot} className="lp-lens-slot" aria-hidden="true" />

        <div className="lp-copy">
          <div className="lp-copy-inner">
            <h1 id="hero-title">
              {TITLE.map((line) => (
                <span className="lp-line" key={line}>
                  <span>{line} </span>
                </span>
              ))}
            </h1>
            <p className="lp-lede">
              DevLens reviews every pull request for security flaws and logic errors, then comments
              on the lines that cause them.
            </p>
            <div className="lp-actions">
              <Link className="lp-button lp-button-solid" to="/app">
                Open the app
              </Link>
              <Link className="lp-button lp-glass" to="#how-it-works">
                How it works
              </Link>
            </div>
          </div>
        </div>

        <div ref={card} className="lp-finding-anchor">
          <div className="lp-finding-lift">
            <figure className="lp-finding lp-glass">
              <div className="lp-finding-head">
                <span className="lp-severity">Critical</span>
                <span className="lp-preview">Product preview</span>
              </div>
              <figcaption>
                <strong>SQL injection</strong>
                <span className="lp-finding-text">
                  Request input is written straight into the query.
                </span>
                <code>app/db.py, line 5</code>
              </figcaption>
            </figure>
          </div>
        </div>

        <div className="lp-foot">
          <span className="lp-service" data-state={service} role="status">
            {SERVICE_TEXT[service]}
          </span>
          <button type="button" className="lp-motion" onClick={toggleMotion}>
            {paused ? 'Play motion' : 'Pause motion'}
          </button>
        </div>
        <div className="lp-hero-veil" aria-hidden="true" />
      </section>
    </div>
  )
}
