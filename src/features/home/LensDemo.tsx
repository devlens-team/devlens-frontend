import { type PointerEvent, useState } from 'react'
import SeverityBadge from '@/features/analyses/SeverityBadge'

const LINES = [
  'import sqlite3',
  '',
  'def get_user(conn, uid):',
  '    # uid comes from the request',
  '    sql = f"SELECT * FROM users WHERE id={uid}"',
  '    return conn.execute(sql).fetchone()',
  '',
  'def count_users(conn):',
  '    return conn.execute(COUNT).fetchone()',
]
const FLAGGED_LINE = 5

function Code({ className }: { className: string }) {
  return (
    <pre className={`lens-code ${className}`}>
      {LINES.map((line, index) => (
        <span
          key={index}
          className={index + 1 === FLAGGED_LINE ? 'lens-line lens-flag' : 'lens-line'}
        >
          <span className="lens-number">{index + 1}</span>
          {line}
        </span>
      ))}
    </pre>
  )
}

/** Ornek kod uzerinde gezen mercek. Kendi kendine tarar; isaretciyi izler ve biraktigi yerde kalir. */
export default function LensDemo() {
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null)
  const [paused, setPaused] = useState(false)
  const stopped = paused || pointer !== null

  function toggle() {
    setPointer(null)
    setPaused(!stopped)
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    setPointer({
      x: ((event.clientX - box.left) / box.width) * 100,
      y: ((event.clientY - box.top) / box.height) * 100,
    })
  }

  return (
    <figure className="lens-figure">
      <div
        className={`lens${pointer ? ' is-held' : ''}${paused ? ' is-paused' : ''}`}
        style={
          pointer
            ? ({ '--lens-x': `${pointer.x}%`, '--lens-y': `${pointer.y}%` } as object)
            : undefined
        }
        onPointerMove={follow}
        onPointerDown={follow}
      >
        <Code className="lens-code-dim" />
        <div aria-hidden="true">
          <Code className="lens-code-lit" />
          <div className="lens-ring" />
        </div>
      </div>
      <figcaption className="lens-finding">
        <SeverityBadge severity="critical" />
        <span>
          <strong>SQL injection on line {FLAGGED_LINE}.</strong> Example, not a live result.
        </span>
        <button type="button" className="lens-toggle" onClick={toggle}>
          {stopped ? 'Resume scan' : 'Pause scan'}
        </button>
      </figcaption>
    </figure>
  )
}
