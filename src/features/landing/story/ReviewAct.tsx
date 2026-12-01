import { useRef, useState } from 'react'
import { useScene } from '../useScene'
import CodeLine from './CodeLine'

const LINES = [
  { number: 1, text: 'import sqlite3' },
  { number: 2, text: '' },
  { number: 3, text: '# uid comes straight from the request', mark: '+' as const },
  { number: 4, text: 'def get_user(conn, uid):', mark: '+' as const },
  { number: 5, text: '    sql = f"SELECT * FROM users WHERE id={uid}"', mark: '+' as const },
  { number: 6, text: '    return conn.execute(sql).fetchone()', mark: '+' as const },
  { number: 7, text: '' },
  { number: 8, text: 'def count_users(conn):' },
  { number: 9, text: '    row = conn.execute("SELECT COUNT(*) FROM users")' },
  { number: 10, text: '    return row.fetchone()[0]' },
]
const FLAGGED = 5

const STATUS = ['Pull request received', 'Reading the changed lines', 'One finding, with evidence']

export default function ReviewAct({ onStage }: { onStage: (stage: number) => void }) {
  const root = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)

  useScene(root, {
    build(timeline) {
      timeline
        .fromTo('.lp-pr', { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.12 }, 0)
        .fromTo(
          '.lp-editor',
          { y: 140, rotateX: 22, scale: 0.9, autoAlpha: 0 },
          { y: 0, rotateX: 0, scale: 1, autoAlpha: 1, duration: 0.18 },
          0.07,
        )
        .fromTo(
          '.lp-codeline',
          { opacity: 0.22 },
          { opacity: 1, duration: 0.05, stagger: 0.027, ease: 'none' },
          0.27,
        )
        .fromTo(
          '.lp-scanbeam',
          { top: '0%', autoAlpha: 0 },
          { top: '100%', autoAlpha: 1, duration: 0.29, ease: 'none' },
          0.26,
        )
        .to('.lp-scanbeam', { autoAlpha: 0, duration: 0.04 }, 0.55)
        .to('.lp-codeline:not(.is-flagged)', { opacity: 0.48, duration: 0.08 }, 0.58)
        .fromTo('.lp-flag', { scaleX: 0 }, { scaleX: 1, duration: 0.1 }, 0.58)
        .fromTo('.lp-halo', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14 }, 0.6)
        .fromTo(
          '.lp-note',
          { x: 56, y: 26, autoAlpha: 0, filter: 'blur(10px)' },
          { x: 0, y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 0.14 },
          0.67,
        )
        .fromTo(
          '.lp-note-reveal',
          { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.09, stagger: 0.05, ease: 'none' },
          0.76,
        )
    },
    onProgress(progress) {
      const next = progress < 0.24 ? 0 : progress < 0.6 ? 1 : 2
      setStep(next)
      onStage(next)
    },
  })

  return (
    <section
      ref={root}
      id="review"
      className="lp-act lp-act-review"
      data-sky="0.16 0.85 0.5 0.55"
      aria-labelledby="review-title"
    >
      <div className="lp-pin">
        <div className="lp-act-copy">
          <span className="lp-chip" data-kind="live">
            Available today
          </span>
          <h2 id="review-title">It reads every changed line.</h2>
          <p>
            When a pull request is opened or updated, DevLens sends the diff to a language model and
            looks for security flaws and logic errors. A finding that cannot quote its evidence from
            the diff is thrown away.
          </p>
          <p className="lp-status">{STATUS[step]}</p>
        </div>

        <div className="lp-bench">
          <div className="lp-pr lp-glass">
            <span className="lp-pr-state">Open</span>
            <strong>Add user lookup by id</strong>
            <span className="lp-pr-meta">
              example/user-service #42, <code>feature/user-lookup</code> into <code>main</code>
            </span>
            <span className="lp-pr-count">
              <b>+4</b> <i>−0</i>
            </span>
          </div>

          <div className="lp-editor">
            <div className="lp-editor-bar">
              <span>app/db.py</span>
              <span>Example</span>
            </div>
            <div className="lp-editor-body">
              {LINES.map((line) => (
                <div className="lp-row" key={line.number} data-extra={line.number > 7 || undefined}>
                  {line.number === FLAGGED && <span className="lp-flag" aria-hidden="true" />}
                  <CodeLine {...line} className={line.number === FLAGGED ? 'is-flagged' : ''} />
                </div>
              ))}
              <span className="lp-scanbeam" aria-hidden="true" />
            </div>
          </div>

          <span className="lp-halo" aria-hidden="true" />
          <article className="lp-note lp-glass">
            <header>
              <span className="lp-severity">Critical</span>
              <span>Line {FLAGGED}</span>
            </header>
            <h3>SQL injection</h3>
            <p className="lp-note-reveal">
              <code>uid</code> is written into the query text. A value such as <code>0 OR 1=1</code>{' '}
              makes the condition true for every row.
            </p>
            <p className="lp-note-reveal lp-note-foot">Posted as a comment on the line.</p>
          </article>
        </div>
      </div>
    </section>
  )
}
