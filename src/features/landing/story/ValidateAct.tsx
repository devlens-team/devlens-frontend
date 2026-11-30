import { type CSSProperties, useRef, useState } from 'react'
import { revealOnFocus, useScene } from '../useScene'

const LAYERS = ['No network', 'Throwaway files', 'Patched code', 'Test run']

const CHECKS = [
  'The patched file parses',
  'The existing tests still pass',
  'The input 0 OR 1=1 returns no row',
  'A normal id returns its user',
]

export default function ValidateAct({ onStage }: { onStage: (stage: number) => void }) {
  const root = useRef<HTMLElement>(null)
  const reached = useRef(0)
  const [approved, setApproved] = useState(false)

  useScene(root, {
    build(timeline) {
      timeline
        .fromTo(
          '.lp-verify-head',
          { y: 50, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.12 },
          0,
        )
        .fromTo('.lp-chamber', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.02)
        .fromTo(
          '.lp-layer',
          { '--spread': 0 },
          { '--spread': 1, duration: 0.24, stagger: 0.025 },
          0.04,
        )
        .fromTo('.lp-post', { '--spread': 0 }, { '--spread': 1, duration: 0.3 }, 0.04)
        .fromTo(
          '.lp-capsule',
          { yPercent: -260, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.2, ease: 'power3.inOut' },
          0.18,
        )
        .fromTo('.lp-check', { opacity: 0.28 }, { opacity: 1, duration: 0.05, stagger: 0.09 }, 0.34)
        .fromTo(
          '.lp-check-mark path',
          { strokeDashoffset: 24 },
          { strokeDashoffset: 0, duration: 0.06, stagger: 0.09, ease: 'none' },
          0.37,
        )
        .fromTo('.lp-meter span', { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'none' }, 0.34)
        .fromTo('.lp-decision', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.12 }, 0.72)
    },
    onProgress(progress) {
      reached.current = progress < 0.7 ? 4 : 5
      onStage(approved ? 6 : reached.current)
    },
  })

  function decide(next: boolean) {
    setApproved(next)
    onStage(next ? 6 : 5)
  }

  return (
    <section
      ref={root}
      id="validate"
      className="lp-act lp-act-validate"
      data-sky={approved ? '0.2 0.9 0.65 -0.6' : '0.22 0.5 0.28 -0.9'}
      aria-labelledby="validate-title"
    >
      <div className="lp-pin">
        <div className="lp-chamber" data-approved={approved || undefined} aria-hidden="true">
          <span className="lp-shaft" />
          <div className="lp-stack">
            <i className="lp-post" />
            <i className="lp-post" />
            <i className="lp-post" />
            <i className="lp-post" />
            {LAYERS.map((label, index) => (
              <div className="lp-layer" key={label} style={{ '--level': index } as CSSProperties}>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="lp-capsule">
            <code>+ WHERE id = ?</code>
          </div>
        </div>

        <div className="lp-verify">
          <header className="lp-verify-head">
            <span className="lp-chip">Planned workflow</span>
            <h2 id="validate-title">Proven in isolation. Applied only by you.</h2>
            <p>
              The patch is meant to run in a sealed sandbox first. Nothing reaches your branch until
              you approve it.
            </p>
          </header>

          <ul className="lp-checks">
            {CHECKS.map((check) => (
              <li className="lp-check" key={check}>
                <svg className="lp-check-mark" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10.5" />
                  <path d="m7.5 12.5 3 3 6-7" />
                </svg>
                {check}
              </li>
            ))}
          </ul>
          <div className="lp-meter" aria-hidden="true">
            <span />
          </div>

          <div
            className="lp-decision lp-glass"
            data-approved={approved || undefined}
            onFocus={revealOnFocus('validate', 0.96)}
          >
            <div className="lp-decision-text" role="status">
              <strong>{approved ? 'Committed to the branch' : 'Waiting for your approval'}</strong>
              <span>
                {approved
                  ? 'fix: use a parameterized query'
                  : 'Product preview. Nothing is sent to GitHub.'}
              </span>
            </div>
            <svg className="lp-branch" viewBox="0 0 150 52" aria-hidden="true">
              <path d="M4 40H146" />
              <path className="lp-branch-side" d="M26 40C44 40 42 14 62 14H108" />
              <circle cx="26" cy="40" r="4" />
              <circle cx="74" cy="14" r="4" />
              <circle className="lp-branch-new" cx="112" cy="14" r="6" />
            </svg>
            <button type="button" className="lp-button" onClick={() => decide(!approved)}>
              {approved ? 'Replay' : 'Approve patch'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
