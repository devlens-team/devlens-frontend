import { useRef, useState } from 'react'
import { revealOnFocus, useScene } from '../useScene'
import CodeLine from './CodeLine'

type View = 'before' | 'diff' | 'after'

const VIEWS: { id: View; label: string; sky: string }[] = [
  { id: 'before', label: 'Before', sky: '0.95 0.25 0.55 -0.35' },
  { id: 'diff', label: 'Changes', sky: '0.65 0.7 0.75 -0.55' },
  { id: 'after', label: 'After', sky: '0.18 1 0.6 -0.35' },
]

const viewAt = (progress: number): View =>
  progress < 0.3 ? 'before' : progress < 0.68 ? 'diff' : 'after'

export default function PatchAct({ onStage }: { onStage: (stage: number) => void }) {
  const root = useRef<HTMLElement>(null)
  const scrolled = useRef<View>('before')
  const [view, setView] = useState<View>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'diff' : 'before',
  )

  useScene(root, {
    build(timeline) {
      timeline
        .fromTo(
          '.lp-patch-head',
          { y: 60, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.14 },
          0,
        )
        .fromTo(
          '.lp-patch-stage',
          { y: 120, rotateX: 18, opacity: 0 },
          { y: 0, rotateX: 0, opacity: 1, duration: 0.2 },
          0.03,
        )
        .fromTo(
          '.lp-patch-note',
          { y: 30, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.1, stagger: 0.18 },
          0.4,
        )
    },
    onProgress(progress) {
      onStage(3)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      // Kaydirma yalnizca bir sinir gecildiginde gorunumu degistirir; dugmeyle secim korunur.
      const next = viewAt(progress)
      if (next !== scrolled.current) {
        scrolled.current = next
        setView(next)
      }
    },
  })

  return (
    <section
      ref={root}
      id="patch"
      className="lp-act lp-act-patch"
      data-sky={VIEWS.find((item) => item.id === view)!.sky}
      aria-labelledby="patch-title"
    >
      <div className="lp-pin">
        <header className="lp-patch-head">
          <span className="lp-chip">Planned workflow</span>
          <h2 id="patch-title">Then it writes the way out.</h2>
          <p>A small, readable patch for the line that failed, shown before anything changes.</p>
        </header>

        <div className="lp-patch-stage" onFocus={revealOnFocus('patch', 0.5)}>
          <div className="lp-switch lp-glass" role="group" aria-label="Compare the patch">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={view === item.id}
                onClick={() => setView(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="lp-editor lp-diff" data-view={view}>
            <div className="lp-editor-bar">
              <span>app/db.py</span>
              <span>Product preview</span>
            </div>
            <div className="lp-editor-body">
              <CodeLine number={3} text="# uid comes straight from the request" />
              <CodeLine number={4} text="def get_user(conn, uid):" />
              <div className="lp-fold is-removed">
                <div>
                  <CodeLine
                    number={5}
                    mark="-"
                    text={'    sql = f"SELECT * FROM users WHERE id={uid}"'}
                  />
                  <CodeLine number={6} mark="-" text="    return conn.execute(sql).fetchone()" />
                </div>
              </div>
              <div className="lp-fold is-added">
                <div>
                  <CodeLine
                    number={5}
                    mark="+"
                    text={'    sql = "SELECT * FROM users WHERE id = ?"'}
                  />
                  <CodeLine
                    number={6}
                    mark="+"
                    text="    return conn.execute(sql, (uid,)).fetchone()"
                  />
                </div>
              </div>
              <CodeLine number={7} text="" />
              <span key={view} className="lp-blade" aria-hidden="true" />
            </div>
          </div>

          <p className="lp-patch-note is-first">The value is no longer part of the query text.</p>
          <p className="lp-patch-note is-second">
            It travels separately, so the database reads it only as data.
          </p>
        </div>
      </div>
    </section>
  )
}
