import gsap from 'gsap'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LOGIN_URL } from '@/api/authApi'
import { GitHubIcon, LogoMark } from '@/components/icons'
import { LANDING_FONTS } from '@/features/landing/fonts'
import LensStage, { type LensMotion } from '@/features/landing/LensStage'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import '@/features/landing/landing.css'
import '@/styles/signin.css'

/** Backend'in giristen donuste adrese yazdigi neden. */
const PROBLEMS: Record<string, string> = {
  denied: 'This GitHub account is not allowed to use DevLens. Sign in with an approved account.',
  failed: 'Sign-in did not finish. Try again.',
}

/**
 * Giris ekrani, karsilama sayfasinin devami: ayni mercek, ayni cam ve ayni yazi. Mercek bir kez
 * toplanir ve altindaki kodu taramayi surdurur.
 */
export default function SignIn({ reason }: { reason: string | null }) {
  useDocumentTitle('Sign in')
  const problem = reason ? PROBLEMS[reason] : undefined
  const root = useRef<HTMLElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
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
    const media = gsap.matchMedia(root)
    const values = motion.current

    media.add('(prefers-reduced-motion: reduce)', () => {
      Object.assign(values, { intro: 1, assemble: 1, scan: 1, found: 1 })
    })
    media.add('(prefers-reduced-motion: no-preference)', () => {
      opening.current = gsap
        .timeline()
        .fromTo(values, { intro: 0 }, { intro: 1, duration: 2.2, ease: 'power1.inOut' }, 0)
        .fromTo(values, { assemble: 0 }, { assemble: 1, duration: 2.2, ease: 'power3.out' }, 0.1)
        .from(
          '.lp-line > span',
          { yPercent: 112, duration: 1.1, ease: 'expo.out', stagger: 0.1 },
          0.2,
        )
        .from('.lp-signin-rest', { opacity: 0, y: 12, duration: 0.7, ease: 'power2.out' }, 0.7)
        .fromTo(values, { scan: 0 }, { scan: 1, duration: 1.4, ease: 'power1.inOut' }, 1.5)
        .fromTo(values, { found: 0 }, { found: 1, duration: 0.6, ease: 'power2.out' }, 2.3)
    })

    return () => media.revert()
  }, [])

  function toggleMotion() {
    if (!paused) opening.current?.progress(1)
    setPaused(!paused)
  }

  return (
    <main ref={root} className="lp lp-signin">
      <link rel="stylesheet" href={LANDING_FONTS} precedence="default" />
      <LensStage motion={motion} slot={slot} paused={paused} />
      <div ref={slot} className="lp-lens-slot" aria-hidden="true" />

      <header>
        <Link className="lp-brand" to="/">
          <LogoMark />
          DevLens
        </Link>
        <Link className="lp-button lp-glass" to="/">
          Back to website
        </Link>
      </header>

      <div className="lp-signin-copy">
        <h1>
          {['Sign in', 'to look', 'closer.'].map((line) => (
            <span className="lp-line" key={line}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        <div className="lp-signin-rest">
          <p className="lp-lede">
            Your reviews are private. Sign in with an approved GitHub account to read the findings.
          </p>
          {problem && (
            <p className="lp-signin-problem lp-glass" role="alert">
              {problem}
            </p>
          )}
          <div className="lp-actions">
            <a className="lp-button lp-button-solid" href={LOGIN_URL}>
              <GitHubIcon />
              Sign in with GitHub
            </a>
          </div>
          <p className="lp-signin-note">DevLens uses the sign-in only to confirm who you are.</p>
        </div>
      </div>

      <button type="button" className="lp-motion" onClick={toggleMotion}>
        {paused ? 'Play motion' : 'Pause motion'}
      </button>
    </main>
  )
}
