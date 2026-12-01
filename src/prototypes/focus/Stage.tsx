import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { formatLines } from '@/features/analyses/format'
import CodeLine from '@/features/code/CodeLine'
import { evidenceLines } from '@/features/code/evidence'
import { codeLocationUrl, languageOf } from '@/features/code/language'
import { useCopy } from '@/features/inspect/useCopy'
import type { AnalysisDetail, Finding } from '@/types/api'
import { createLight, WARM, type Frame } from './light'
import { Icon } from './ui'

/** Odagin yeni satira tasinma suresi. */
const MOVE_MS = 650

/** Saklanmayan cevre kodun yerini tutan cizgilerin genislikleri (yuzde). Veri degildir. */
const ABOVE = [34, 58]
const BELOW = [52, 28]

interface Props {
  finding: Finding
  run: AnalysisDetail
  /** Sahnenin ustu (baslik) ve kodun altina gelen icerik. */
  head?: ReactNode
  children?: ReactNode
}

/*
 * Odak sahnesi: arkada isik, onde kod. Isik isaretli satirin girisinde toplanir. Backend yalnizca
 * kanit satirlarini sakladigi icin cevresi uydurulmaz; soluk cizgiler olarak gosterilir.
 */
export default function Stage({ finding, run, head, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const target = useRef<HTMLDivElement>(null)
  const draw = useRef<((frame: Frame) => void) | null>(null)
  const current = useRef<Frame | null>(null)
  const [flat, setFlat] = useState(false)
  const { copy, label, message } = useCopy()
  const lines = evidenceLines(finding.evidence)
  const numbered = lines.length === finding.lineEnd - finding.lineStart + 1
  const slash = finding.file.lastIndexOf('/') + 1
  const url = codeLocationUrl(
    run.repo,
    run.headSha,
    finding.file,
    finding.lineStart,
    finding.lineEnd,
  )

  useEffect(() => {
    draw.current = createLight(canvas.current!)
    if (!draw.current) setFlat(true)
  }, [])

  // Isik, isaretli satirin sol ucuna yumusakca tasinir; boyut degisince yeniden cizilir.
  useLayoutEffect(() => {
    const box = stage.current!
    let request = 0
    const wanted = (): Frame => {
      const outer = box.getBoundingClientRect()
      const line = target.current!.getBoundingClientRect()
      return {
        x: line.left - outer.left + 8,
        y: line.top - outer.top + line.height / 2,
        warm: WARM[finding.severity],
        strength: 1,
      }
    }
    const paint = (frame: Frame) => {
      current.current = frame
      draw.current?.(frame)
    }
    function move() {
      cancelAnimationFrame(request)
      const to = wanted()
      const from = current.current ?? { ...to, strength: 0.25 }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(to)
      const start = performance.now()
      const step = (now: number) => {
        const raw = Math.min((now - start) / MOVE_MS, 1)
        const t = 1 - (1 - raw) ** 3
        const mix = (a: number, b: number) => a + (b - a) * t
        paint({
          x: mix(from.x, to.x),
          y: mix(from.y, to.y),
          warm: [
            mix(from.warm[0], to.warm[0]),
            mix(from.warm[1], to.warm[1]),
            mix(from.warm[2], to.warm[2]),
          ],
          strength: mix(from.strength, to.strength),
        })
        if (raw < 1) request = requestAnimationFrame(step)
      }
      paint(from)
      request = requestAnimationFrame(step)
    }
    move()
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(request)
      paint(wanted())
    })
    observer.observe(box)
    return () => {
      cancelAnimationFrame(request)
      observer.disconnect()
    }
  }, [finding.id, finding.severity])

  return (
    <div
      className="stage"
      ref={stage}
      data-severity={finding.severity}
      data-flat={flat || undefined}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {head}

      <figure className="quote" key={finding.id}>
        <figcaption>
          <span className="code-path">
            <Icon name="file" />
            <span>
              {finding.file.slice(0, slash)}
              <b>{finding.file.slice(slash)}</b>
            </span>
          </span>
          <span className="code-tools">
            <span>{languageOf(finding.file) ?? 'Text'}</span>
            <button type="button" onClick={() => copy('code', finding.evidence)}>
              <Icon name={label('code', '') === 'Copied' ? 'check' : 'copy'} />
              {label('code', 'Copy')}
            </button>
            {url && (
              <a href={url} target="_blank" rel="noreferrer">
                <Icon name="external" />
                GitHub
              </a>
            )}
          </span>
        </figcaption>

        <pre tabIndex={0} role="group" aria-label={`Code evidence, ${finding.file}`}>
          {ABOVE.map((width, index) => (
            <span className="ghost" aria-hidden="true" key={`a-${width}`} data-far={index === 0}>
              <i style={{ width: `${width}%` }} />
            </span>
          ))}
          <div ref={target}>
            {lines.map((line, index) => (
              <span className="line" key={index}>
                <span aria-hidden="true">{numbered ? finding.lineStart + index : '›'}</span>
                <CodeLine text={line.trim()} file={finding.file} />
              </span>
            ))}
          </div>
          {BELOW.map((width, index) => (
            <span className="ghost" aria-hidden="true" key={`b-${width}`} data-far={index === 1}>
              <i style={{ width: `${width}%` }} />
            </span>
          ))}
        </pre>
        <p>
          The model quoted {formatLines(finding.lineStart, finding.lineEnd)}. Surrounding code is
          not stored, so it is not shown.
        </p>
        <span className="sr" role="status">
          {message}
        </span>
      </figure>

      {children}
    </div>
  )
}
