import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, shortSha } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { repoName } from '@/features/workspace/workspace'
import type { Finding, Severity } from '@/types/api'
import { buildScene, laneY, type Node } from './geometry'
import { plural, type PullRequestRuns, type Totals } from './model'
import StreamCanvas from './StreamCanvas'

export interface SeverityState {
  counts: Record<Severity, number>
  /** Severity bilgisi okunabilen bulgu sayisi. */
  known: number
  pending: boolean
}

/** Onem derecelerinin mercek yorungesindeki acilari, derece. */
const ORBIT = [-48, -17, 17, 48]

interface Props {
  pullRequests: PullRequestRuns[]
  totals: Totals
  severity: SeverityState
  multipleRepos: boolean
  /** Sol sutun: baslik, kapsam ve ana rakamlar. */
  children: ReactNode
  /** Veri yokken, yuklenirken ya da hatada mercekte yazan. */
  placeholder?: string
  activeId: string | null
  onActive: (id: string | null) => void
  /** Ayrintisi okunmus analizin bulgulari. */
  findingsOf: (id: string) => Finding[] | undefined
}

function describe(node: Node, multipleRepos: boolean) {
  const run = node.run
  const result =
    run.status === 'FAILED' ? 'failed' : `completed, ${plural(run.findingCount, 'finding')}`
  const where = multipleRepos ? `${run.repo} ` : ''
  return `${where}pull request ${run.prNumber}, commit ${shortSha(run.headSha)}, ${result}, ${formatDate(run.createdAt)}${node.counted ? '. Counted in the lens' : ''}`
}

function severityText(findings: Finding[]) {
  const counts = countBySeverity(findings)
  return SEVERITIES.filter((name) => counts[name] > 0)
    .map((name) => `${counts[name]} ${name}`)
    .join(', ')
}

export default function ReviewStreams({
  pullRequests,
  totals,
  severity,
  multipleRepos,
  children,
  placeholder,
  activeId,
  onActive,
  findingsOf,
}: Props) {
  const field = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0, narrow: false })
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const element = field.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      // Dar yerlesimde alan akisin parcasidir (relative), genis yerlesimde kompozisyonu kaplar.
      const narrow = getComputedStyle(element).position === 'relative'
      setSize({ width: Math.round(width), height: Math.round(height), narrow })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const scene = useMemo(
    () => (size.width ? buildScene(pullRequests, size.width, size.height, size.narrow) : null),
    [pullRequests, size],
  )
  const active = scene?.nodes.find((node) => node.run.id === activeId) ?? null
  const activeFindings = active ? findingsOf(active.run.id) : undefined
  const ring = scene ? scene.lens.radius + 12 : 0
  // Tarih satiri en alttaki dugume degmez, alt aciklama satirina da inmez.
  const lowest = Math.max(0, ...(scene?.nodes.map((node) => node.y + node.size / 2) ?? []))
  const dateTop = scene
    ? scene.narrow
      ? scene.height - 30
      : Math.min(scene.height - 70, Math.max(scene.height - 78, lowest + 8))
    : 0
  const total = totals.latestFindings

  // Mercegin cevresindeki yaylar: bilinen severity dagilimi, bilinmeyen kisim kesikli.
  const circumference = 2 * Math.PI * ring
  const segments = [
    ...SEVERITIES.map((name) => ({ name: name as string, count: severity.counts[name] })),
    { name: 'unknown', count: Math.max(0, total - severity.known) },
  ].filter((segment) => segment.count > 0)
  const arcs = segments.map((segment, index) => {
    const before = segments.slice(0, index).reduce((sum, item) => sum + item.count, 0)
    const length = (segment.count / total) * circumference
    return {
      ...segment,
      length: Math.max(1, length - (segments.length > 1 ? 6 : 0)),
      offset: -(before / total) * circumference,
    }
  })

  return (
    <section className="streams" aria-labelledby="overview-title">
      <div className="streams-copy">{children}</div>

      <div ref={field} className="streams-field">
        {scene && (
          <>
            <StreamCanvas scene={scene} focus={active ? active.lane : -1} paused={paused} />
            <svg
              className="streams-lines"
              width={scene.width}
              height={scene.height}
              aria-hidden="true"
            >
              {scene.days.map(
                (day) =>
                  day.line !== null && (
                    <line
                      key={day.label}
                      className="streams-day"
                      x1={day.line}
                      x2={day.line}
                      y1={scene.height * 0.08}
                      y2={scene.height - 60}
                    />
                  ),
              )}
              {scene.nodes.map((node) => (
                <line
                  key={node.run.id}
                  className="streams-guide"
                  data-active={activeId === node.run.id || undefined}
                  x1={node.x}
                  x2={node.x}
                  y1={node.y + node.size / 2 + 9}
                  y2={scene.height - (scene.narrow ? 40 : 82)}
                />
              ))}
              {scene.lanes.map((lane, index) => (
                <path
                  key={lane.pullRequest.key}
                  data-active={active?.lane === index || undefined}
                  d={Array.from({ length: 49 }, (_, step) => {
                    const from = scene.start - 40
                    const x = from + ((scene.bendTo - from) * step) / 48
                    return `${step ? 'L' : 'M'}${x.toFixed(1)} ${laneY(scene, lane, x).toFixed(1)}`
                  }).join('')}
                />
              ))}
              <circle className="streams-ring" cx={scene.lens.x} cy={scene.lens.y} r={ring} />
              <circle
                className="streams-ticks"
                cx={scene.lens.x}
                cy={scene.lens.y}
                r={ring + 10}
                strokeDasharray={`1 ${(2 * Math.PI * (ring + 10)) / 120 - 1}`}
                style={{ transformOrigin: `${scene.lens.x}px ${scene.lens.y}px` }}
                data-paused={paused || undefined}
              />
              {total > 0 &&
                arcs.map((arc) => (
                  <circle
                    key={arc.name}
                    className="streams-arc"
                    data-severity={arc.name}
                    cx={scene.lens.x}
                    cy={scene.lens.y}
                    r={ring}
                    strokeDasharray={`${arc.length} ${circumference}`}
                    strokeDashoffset={arc.offset}
                    transform={`rotate(-90 ${scene.lens.x} ${scene.lens.y})`}
                  />
                ))}
              {/* yorungedeki derecelere giden ince kilavuzlar */}
              {!scene.narrow &&
                !placeholder &&
                ORBIT.map((angle) => {
                  const cos = Math.cos((angle * Math.PI) / 180)
                  const sin = Math.sin((angle * Math.PI) / 180)
                  return (
                    <line
                      key={angle}
                      className="streams-leader"
                      x1={scene.lens.x + cos * (ring + 16)}
                      y1={scene.lens.y + sin * (ring + 16)}
                      x2={scene.lens.x + cos * (ring + 32)}
                      y2={scene.lens.y + sin * (ring + 32)}
                    />
                  )
                })}
            </svg>

            {scene.lanes.map((lane, index) => {
              const x = scene.start - (scene.narrow ? 22 : 4)
              return (
                <p
                  key={lane.pullRequest.key}
                  className="streams-lane"
                  data-active={active?.lane === index || undefined}
                  style={{ left: x, top: laneY(scene, lane, x + 20) }}
                  aria-hidden="true"
                >
                  <b>#{lane.pullRequest.prNumber}</b>
                  {multipleRepos && !scene.narrow && <span>{repoName(lane.pullRequest.repo)}</span>}
                </p>
              )
            })}

            <ol className="streams-nodes" aria-label="Analysis runs, oldest first">
              {scene.nodes.map((node, index) => (
                <li key={node.run.id}>
                  <Link
                    className="streams-node"
                    to={`/app/analyses/${node.run.id}`}
                    data-status={node.run.status}
                    data-clean={
                      (node.run.status === 'COMPLETED' && node.run.findingCount === 0) || undefined
                    }
                    data-counted={node.counted || undefined}
                    data-active={activeId === node.run.id || undefined}
                    style={
                      {
                        left: node.x,
                        top: node.y,
                        '--size': `${node.size}px`,
                        '--order': index,
                      } as CSSProperties
                    }
                    aria-label={describe(node, multipleRepos)}
                    onPointerEnter={() => onActive(node.run.id)}
                    onPointerLeave={() => onActive(null)}
                    onFocus={() => onActive(node.run.id)}
                    onBlur={() => onActive(null)}
                  >
                    {node.run.status === 'FAILED' ? (
                      <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M3 3l6 6M9 3 3 9" />
                      </svg>
                    ) : (
                      node.size >= 20 &&
                      node.run.findingCount > 0 && (
                        <span aria-hidden="true">{node.run.findingCount}</span>
                      )
                    )}
                  </Link>
                </li>
              ))}
            </ol>

            {scene.days.map((day) => (
              <p
                key={day.label}
                className="streams-date"
                style={{ left: day.x, top: dateTop }}
                aria-hidden="true"
              >
                {day.label}
              </p>
            ))}

            {active && (
              <div
                className="streams-tip glass"
                data-below={active.y < scene.height * 0.44 || undefined}
                style={{
                  left: Math.min(Math.max(active.x, 116), scene.width - 116),
                  top: active.y,
                }}
                aria-hidden="true"
              >
                <strong>
                  #{active.run.prNumber} <code>{shortSha(active.run.headSha)}</code>
                </strong>
                <span>
                  {active.run.status === 'FAILED'
                    ? 'Run failed'
                    : plural(active.run.findingCount, 'finding')}
                </span>
                {activeFindings && activeFindings.length > 0 && (
                  <span>{severityText(activeFindings)}</span>
                )}
                <span>{formatDate(active.run.createdAt)}</span>
                {active.counted && <em>Counted in the lens</em>}
              </div>
            )}

            <div
              className="streams-lens"
              style={{
                left: scene.lens.x,
                top: scene.lens.y,
                width: scene.lens.radius * 1.7,
                fontSize: scene.lens.radius,
              }}
            >
              {placeholder ? (
                <p className="streams-placeholder">{placeholder}</p>
              ) : (
                <p>
                  <strong>{total}</strong>
                  <span>{total === 1 ? 'finding' : 'findings'} in latest completed runs</span>
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {!placeholder && scene && (
        <ul
          className="orbit"
          data-narrow={scene.narrow || undefined}
          aria-label="Findings in the lens by severity"
        >
          {SEVERITIES.map((name, index) => {
            const angle = (ORBIT[index] * Math.PI) / 180
            return (
              <li
                key={name}
                data-severity={name}
                data-zero={severity.counts[name] === 0}
                style={
                  scene.narrow
                    ? undefined
                    : {
                        left: scene.lens.x + Math.cos(angle) * (ring + 38),
                        top: scene.lens.y + Math.sin(angle) * (ring + 38),
                      }
                }
              >
                <b>{severity.known === 0 && severity.pending ? '…' : severity.counts[name]}</b>
                <span>
                  <SeverityMark severity={name} />
                  {SEVERITY_LABEL[name]}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <div className="streams-foot">
        {!placeholder && (
          <ul className="streams-key">
            <li data-key="completed">Completed, sized by findings</li>
            <li data-key="failed">Failed</li>
            <li data-key="counted">Counted in the lens</li>
            <li data-key="note">Left to right by time, not to scale</li>
            {scene && scene.hiddenRuns > 0 && (
              <li data-key="note">{plural(scene.hiddenRuns, 'older run')} not drawn</li>
            )}
            {scene && scene.hiddenLanes > 0 && (
              <li data-key="note">
                <Link to="/app/analyses">
                  {plural(scene.hiddenLanes, 'more pull request')} in Reviews
                </Link>
              </li>
            )}
          </ul>
        )}
        <button type="button" className="streams-pause" onClick={() => setPaused(!paused)}>
          {paused ? 'Play motion' : 'Pause motion'}
        </button>
      </div>
    </section>
  )
}
