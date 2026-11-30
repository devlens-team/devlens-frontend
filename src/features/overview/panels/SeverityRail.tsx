import { useState, type CSSProperties } from 'react'
import { SeverityMark } from '@/features/analyses/marks'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import type { Changes } from '@/features/review-inspector/selection'
import Hint from '@/features/shell/Hint'
import type { Severity } from '@/types/api'

/** Yayi olusturan cizgi sayisi ve acisi. */
const TICKS = 54
const START = 135
const SWEEP = 270
const CENTER = 110
const INNER = 76
const OUTER = 100

/**
 * Cizgileri derecelere oranli dagitir (en buyuk kalan yontemi). Bulunan her derece en az bir
 * cizgi alir; gruplarin arasinda bir cizgilik bosluk kalir.
 */
function allot(counts: Record<Severity, number>): (Severity | 'gap' | null)[] {
  const present = SEVERITIES.filter((level) => counts[level] > 0)
  const total = present.reduce((sum, level) => sum + counts[level], 0)
  if (total === 0) return Array(TICKS).fill(null)

  const room = TICKS - (present.length - 1)
  const shares = present.map((level) => {
    const exact = (counts[level] / total) * room
    return { level, size: Math.max(1, Math.floor(exact)), rest: exact % 1 }
  })
  let spare = room - shares.reduce((sum, share) => sum + share.size, 0)
  for (const share of shares.toSorted((a, b) => b.rest - a.rest)) {
    if (spare <= 0) break
    share.size += 1
    spare -= 1
  }
  // En az bir cizgi kurali tasma yaratirsa en buyuk gruptan alinir.
  while (spare < 0) {
    shares.reduce((a, b) => (b.size > a.size ? b : a)).size -= 1
    spare += 1
  }
  return shares.flatMap((share, index) => [
    ...(index > 0 ? ['gap' as const] : []),
    ...Array<Severity>(share.size).fill(share.level),
  ])
}

function point(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180
  return [CENTER + Math.cos(radians) * radius, CENTER + Math.sin(radians) * radius] as const
}

/** Gostergenin acisini izleyen yay. */
function arc(radius: number) {
  const [x1, y1] = point(START, radius)
  const [x2, y2] = point(START + SWEEP, radius)
  return `M ${x1} ${y1} A ${radius} ${radius} 0 1 1 ${x2} ${y2}`
}

/** Her PR'in son tamamlanan analizindeki bulgular: parcali yay ve derece listesi. */
export default function SeverityRail({
  overview,
  active,
  onInspect,
}: {
  overview: Overview
  /** Calisma alaninda su an suzulen derece. */
  active: Severity | null
  onInspect: (changes: Changes) => void
}) {
  const { totals, severity, findings, details } = overview
  const [hover, setHover] = useState<Severity | null>(null)
  const focus = hover ?? active
  const reviewed = totals.pullRequests - totals.withoutResult
  const ticks = allot(severity)
  const unread = totals.latestFindings - findings.length

  const inspect = (level: Severity) =>
    onInspect({ scope: 'latest', severity: level, category: null, finding: null, tab: null })

  return (
    <section className="rail" aria-labelledby="rail-title">
      <h2 id="rail-title">
        Findings by severity
        <Hint about="latest findings">
          Counts the findings of the newest completed run of each pull request. It is not a live
          security status.
        </Hint>
      </h2>

      <div className="rail-body">
        <div className="gauge" data-focus={focus ?? undefined}>
          <svg viewBox="0 0 220 188" aria-hidden="true">
            {/* Ic olcek: yalnizca okuma kolayligi, veri tasimaz. */}
            <path className="gauge-scale" d={arc(INNER - 9)} pathLength={180} />
            {ticks.map((level, index) => {
              if (level === 'gap') return null
              const angle = START + (index * SWEEP) / (TICKS - 1)
              const [x1, y1] = point(angle, INNER)
              const [x2, y2] = point(angle, OUTER)
              return (
                <line
                  key={index}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  data-severity={level ?? undefined}
                  data-lit={(level && level === focus) || undefined}
                  style={{ '--order': index } as CSSProperties}
                  onPointerEnter={level ? () => setHover(level) : undefined}
                  onPointerLeave={() => setHover(null)}
                  onClick={level ? () => inspect(level) : undefined}
                />
              )
            })}
          </svg>
          <p>
            <strong>{focus ? severity[focus] : totals.latestFindings}</strong>
            <span>{focus ? SEVERITY_LABEL[focus].toLowerCase() : 'latest findings'}</span>
          </p>
        </div>

        <ul className="rail-levels" aria-label="Inspect findings by severity">
          {SEVERITIES.map((level) => (
            <li key={level}>
              <button
                type="button"
                data-severity={level}
                disabled={severity[level] === 0}
                aria-pressed={active === level}
                onClick={() => inspect(level)}
                onPointerEnter={() => severity[level] > 0 && setHover(level)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(level)}
                onBlur={() => setHover(null)}
              >
                <SeverityMark severity={level} />
                <span>{SEVERITY_LABEL[level]}</span>
                <b>{severity[level]}</b>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className="rail-foot">
        {details.pending && unread > 0
          ? 'Reading severity…'
          : unread > 0
            ? `Severity read for ${findings.length} of ${totals.latestFindings}.`
            : `From ${plural(reviewed, 'pull request')}. ${totals.allFindings} in all runs, reruns included.`}
      </p>
    </section>
  )
}
