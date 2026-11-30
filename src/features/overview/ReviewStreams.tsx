import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, shortSha } from '@/features/analyses/format'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { repoName } from '@/features/workspace/workspace'
import type { Severity } from '@/types/api'
import { buildScene, laneY, type Node } from './geometry'
import { plural, type PullRequestRuns, type Totals } from './model'
import StreamCanvas from './StreamCanvas'

export interface SeverityState {
  counts: Record<Severity, number>
  /** Severity bilgisi okunabilen bulgu sayisi. */
  known: number
  pending: boolean
}

interface Props {
  pullRequests: PullRequestRuns[]
  totals: Totals
  severity: SeverityState
  multipleRepos: boolean
  /** Sol sutun: baslik, kapsam ve ana rakamlar. */
  children: ReactNode
  /** Veri yokken, yuklenirken ya da hatada mercekte yazan. */
  placeholder?: string
}

function describe(node: Node, multipleRepos: boolean) {
  const run = node.run
  const result =
    run.status === 'FAILED' ? 'failed' : `completed, ${plural(run.findingCount, 'finding')}`
  const where = multipleRepos ? `${run.repo} ` : ''
  return `${where}pull request ${run.prNumber}, commit ${shortSha(run.headSha)}, ${result}, ${formatDate(run.createdAt)}${node.counted ? '. Counted in the lens' : ''}`
}

export default function ReviewStreams({
  pullRequests,
  totals,
  severity,
  multipleRepos,
  children,
  placeholder,
}: Props) {
  const field = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0, narrow: false })
  const [active, setActive] = useState<Node | null>(null)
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
  const ring = scene ? scene.lens.radius + 11 : 0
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
      length: Math.max(1, length - (segments.length > 1 ? 5 : 0)),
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
                      y2={scene.height - 48}
                    />
                  ),
              )}
              {scene.nodes.map((node) => (
                <line
                  key={node.run.id}
                  className="streams-guide"
                  data-active={active?.run.id === node.run.id || undefined}
                  x1={node.x}
                  x2={node.x}
                  y1={node.y + node.size / 2 + 8}
                  y2={scene.height - 70}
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
                r={ring + 9}
                strokeDasharray={`1 ${(2 * Math.PI * (ring + 9)) / 96 - 1}`}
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
              {scene.nodes.map((node) => (
                <li key={node.run.id}>
                  <Link
                    className="streams-node"
                    to={`/app/analyses/${node.run.id}`}
                    data-status={node.run.status}
                    data-clean={
                      (node.run.status === 'COMPLETED' && node.run.findingCount === 0) || undefined
                    }
                    data-counted={node.counted || undefined}
                    style={
                      {
                        left: node.x,
                        top: node.y,
                        '--size': `${node.size}px`,
                      } as CSSProperties
                    }
                    aria-label={describe(node, multipleRepos)}
                    onPointerEnter={() => setActive(node)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(node)}
                    onBlur={() => setActive(null)}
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
                style={{ left: day.x, top: scene.height - (scene.narrow ? 30 : 60) }}
                aria-hidden="true"
              >
                {day.label}
              </p>
            ))}

            {active && (
              <div
                className="streams-tip glass"
                data-below={active.y < scene.height * 0.42 || undefined}
                style={{
                  left: Math.min(Math.max(active.x, 108), scene.width - 108),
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

      {!placeholder && (
        <aside className="streams-side glass" aria-labelledby="severity-title">
          <h2 id="severity-title">Severity in the lens</h2>
          {total > 0 ? (
            <ul>
              {SEVERITIES.map((name) => (
                <li key={name} data-severity={name} data-zero={severity.counts[name] === 0}>
                  <span className="severity-bars" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  {SEVERITY_LABEL[name]}
                  <b>{severity.known === 0 && severity.pending ? '…' : severity.counts[name]}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="streams-clean">No findings in the latest completed runs.</p>
          )}
          {total > 0 && severity.known < total && (
            <p className="streams-partial">
              {severity.pending
                ? 'Reading severity'
                : `Severity read for ${severity.known} of ${total} findings`}
            </p>
          )}
          <p className="streams-history">
            {plural(totals.allFindings, 'finding')} across all completed runs, reruns included
          </p>
          {totals.newerFailed > 0 && (
            <p className="streams-warning">
              <Link to="/app/analyses?filter=failed">
                {plural(totals.newerFailed, 'pull request has', 'pull requests have')} a newer run
                that failed
              </Link>
            </p>
          )}
          {totals.withoutResult > 0 && (
            <p className="streams-warning">
              {plural(totals.withoutResult, 'pull request has', 'pull requests have')} no completed
              run
            </p>
          )}
        </aside>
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
