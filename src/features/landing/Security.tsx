import { type CSSProperties, useRef } from 'react'
import { useScene } from './useScene'
import './sections.css'

/* Calisan ve planlanan adimlar kod tabanindaki duruma gore ayrilmistir. */
const NODES = [
  {
    title: 'GitHub App',
    text: 'Short-lived tokens for the repositories you install it on.',
    x: 10,
    y: 8,
  },
  {
    title: 'Signed webhook',
    text: 'Checked with HMAC-SHA256. A bad signature is rejected.',
    x: 30,
    y: 8,
  },
  {
    title: 'Diff only',
    text: 'The changed files are sent for review, not the repository.',
    x: 50,
    y: 8,
  },
  {
    title: 'Model review',
    text: 'A language model looks for flaws and logic errors.',
    x: 70,
    y: 8,
  },
  {
    title: 'Evidence check',
    text: 'Findings must match lines in the diff. Checked twice.',
    x: 90,
    y: 8,
  },
  {
    title: 'Line comment',
    text: 'DevLens only comments. It never approves or merges.',
    x: 90,
    y: 62,
  },
  { title: 'Patch', text: 'A suggested fix for the flagged lines.', x: 70, y: 62, planned: true },
  { title: 'Sandbox', text: 'Tests run isolated from your systems.', x: 50, y: 62, planned: true },
  {
    title: 'Your approval',
    text: 'No change is applied without your decision.',
    x: 30,
    y: 62,
    planned: true,
  },
  { title: 'Commit', text: 'The approved patch lands on the branch.', x: 10, y: 62, planned: true },
]

export default function Security() {
  const root = useRef<HTMLElement>(null)

  useScene(root, {
    pin: false,
    build(timeline) {
      timeline
        .fromTo(
          '.lp-wire',
          { opacity: 0 },
          { opacity: 1, duration: 0.05, stagger: 0.062, ease: 'none' },
          0.1,
        )
        .fromTo(
          '.lp-node',
          { opacity: 0.2, y: 14 },
          { opacity: 1, y: 0, duration: 0.09, stagger: 0.062 },
          0.06,
        )
    },
  })

  return (
    <section
      ref={root}
      id="security"
      className="lp lp-security"
      data-sky="0.1 0.45 0.2 1.1"
      aria-labelledby="security-title"
    >
      <header>
        <h2 id="security-title">Every step can be traced.</h2>
        <p>
          A review tool reads your code, so it has to be strict about what it accepts, what it sends
          and what it is allowed to change.
        </p>
      </header>

      <div className="lp-circuit">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {NODES.slice(1).map((node, index) => {
            const from = NODES[index]
            const turn = from.y !== node.y
            const path = turn
              ? `M${from.x} ${from.y}C${from.x + 11} ${from.y} ${node.x + 11} ${node.y} ${node.x} ${node.y}`
              : `M${from.x} ${from.y}L${node.x} ${node.y}`
            return (
              <g className="lp-wire" key={node.title} data-planned={node.planned || undefined}>
                <path d={path} />
                {!node.planned && <path className="lp-wire-flow" d={path} />}
              </g>
            )
          })}
        </svg>
        <ol>
          {NODES.map((node) => (
            <li
              className="lp-node"
              key={node.title}
              data-planned={node.planned || undefined}
              style={{ '--x': `${node.x}%`, '--y': `${node.y}%` } as CSSProperties}
            >
              <span className="lp-node-point" aria-hidden="true" />
              <strong>{node.title}</strong>
              <span>{node.text}</span>
              {node.planned && <em>Planned</em>}
            </li>
          ))}
        </ol>
      </div>

      <p className="lp-circuit-legend">
        <span aria-hidden="true" /> Solid lines work today.
        <span aria-hidden="true" data-planned /> Dashed lines are the planned workflow.
      </p>
    </section>
  )
}
