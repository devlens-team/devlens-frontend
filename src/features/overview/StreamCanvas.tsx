import { useEffect, useRef } from 'react'
import type { Scene } from './geometry'
import { createStreamRenderer } from './streamShader'

interface Props {
  scene: Scene
  /** Vurgulanan akis; -1 yok. */
  focus: number
  paused: boolean
}

/** Isik yavastir; saniyede 30 kare yeter ve pili korur. */
const FRAME = 1 / 31
const MAX_RATIO = 1.25

export default function StreamCanvas({ scene, focus, paused }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ scene, focus, paused })

  useEffect(() => {
    latest.current = { scene, focus, paused }
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = createStreamRenderer(canvas)
    if (!renderer) {
      canvas.hidden = true
      return
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let request = 0
    let visible = true
    let last = performance.now()
    let waited = 0
    let time = 14
    let drawnScene: Scene | null = null
    let drawnFocus = -2

    function draw(now: number) {
      request = requestAnimationFrame(draw)
      const delta = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!visible) return
      const { scene, focus, paused } = latest.current
      const still = paused || reduced.matches
      const changed = scene !== drawnScene || focus !== drawnFocus
      waited += delta
      if (!changed && (still || waited < FRAME)) return
      if (!still) time += waited
      waited = 0
      drawnScene = scene
      drawnFocus = focus
      renderer!.render(scene, time, focus, Math.min(window.devicePixelRatio || 1, MAX_RATIO))
    }

    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    view.observe(canvas)
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      view.disconnect()
      renderer.dispose()
    }
  }, [])

  return <canvas ref={canvasRef} className="streams-light" aria-hidden="true" />
}
