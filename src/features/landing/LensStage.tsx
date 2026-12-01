import { type RefObject, useEffect, useRef, useState } from 'react'
import { createLensRenderer, type LensRenderer } from './lensRenderer'

/** GSAP'in surdurdugu degerler. Her karede okunur; React yeniden cizilmez. */
export interface LensMotion {
  intro: number
  assemble: number
  scan: number
  found: number
  emit: number
  /** Dar ekranda kaydirma: mercek geride kalir. */
  scroll: number
  /** Genis ekranda kaydirma: mercegin icine dalis. */
  dive: number
}

interface Props {
  motion: RefObject<LensMotion>
  /** Mercegin yerini ve boyutunu CSS belirler; sahne bu kutuyu izler. */
  slot: RefObject<HTMLDivElement | null>
  /** Isik telinin vardigi bulgu karti. */
  card?: RefObject<HTMLDivElement | null>
  paused: boolean
  /** Kapanis bolumundeki kodsuz, sade sahne. */
  quiet?: boolean
}

const MAX_RATIO = 1.25
const MIN_RATIO = 0.6
/** Duragan karede isiklarin durdugu an. */
const REST_TIME = 6
/** Surekli dongu acilis sahnesi bittikten sonra baslar; saniye. */
const CYCLE_DELAY = 6.5
const CYCLE_LENGTH = 9
/** Kart katmaninin kaydirmada yukari ciktigi mesafe; LandingHero ile ayni. */
export const CARD_LIFT = 90

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

export default function LensStage({ motion, slot, card, paused, quiet = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const target = slot.current
    const finding = card?.current ?? null
    if (!canvas || !target) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let renderer: LensRenderer | null = null
    let disposed = false
    let request = 0
    let visible = true
    let last = performance.now()
    let time = REST_TIME
    let age = 0
    let lastKey = ''
    let slow = 0
    let frames = 0
    let ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO)
    const box = { width: 0, height: 0, x: 0, y: 0, radius: 1, anchorX: 0, anchorY: 0 }
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 }

    function measure() {
      const stage = canvas!.getBoundingClientRect()
      const lens = target!.getBoundingClientRect()
      box.width = stage.width
      box.height = stage.height
      box.x = lens.left - stage.left + lens.width / 2
      box.y = lens.top - stage.top + lens.height / 2
      box.radius = lens.width / 2
      // offset degerleri giris ve kaydirma donusumlerinden etkilenmez
      box.anchorX = finding ? finding.offsetLeft + 2 : box.x
      box.anchorY = finding
        ? finding.offsetTop + Math.min(34, finding.offsetHeight / 2)
        : box.y + box.radius
      renderer?.resize(box.width, box.height, ratio)
      lastKey = ''
    }

    function draw(now: number) {
      request = requestAnimationFrame(draw)
      const delta = Math.min((now - last) / 1000, 0.1)
      const elapsed = now - last
      last = now
      if (!renderer || !visible) return

      const still = pausedRef.current || reduced.matches
      if (!still) {
        time += delta
        age += delta
        const ease = 1 - Math.exp(-delta * 3.2)
        pointer.x += (pointer.targetX - pointer.x) * ease
        pointer.y += (pointer.targetY - pointer.y) * ease
      }

      const { intro, assemble, scan, found, emit, scroll, dive } = motion.current
      const looping = !quiet && !reduced.matches && age >= CYCLE_DELAY && dive < 0.05
      const cycle = looping ? ((age - CYCLE_DELAY) / CYCLE_LENGTH) % 1 : -1
      const key = [
        time,
        intro,
        assemble,
        scan,
        found,
        emit,
        scroll,
        dive,
        pointer.x,
        pointer.y,
      ].join()
      if (key === lastKey) return
      lastKey = key

      // Dalis: mercek ekranin ortasina gelir ve icindeki kod butun gorusu kaplayana dek buyur.
      const deep = dive * dive * (3 - 2 * dive)
      renderer.render({
        centerX: mix(box.x, box.width * 0.5, deep),
        centerY: mix(box.y + scroll * box.height * 0.2, box.height * 0.5, deep),
        radius: box.radius * (1 + scroll * 0.3 + deep * deep * 2.7) * (0.92 + 0.08 * assemble),
        time,
        intro,
        assemble,
        scan,
        found,
        emit: emit * Math.max(0, 1 - dive * 4),
        cycle,
        anchorX: box.anchorX,
        anchorY: box.anchorY - scroll * CARD_LIFT,
        pointerX: pointer.x * (1 - deep),
        pointerY: pointer.y * (1 - deep),
        quiet: quiet ? 1 : 0,
      })

      // Isik karta vardiginda cam kenari ayni anda aydinlanir.
      const glow = cycle < 0 ? 0 : Math.exp(-(((cycle - 0.88) / 0.07) ** 2))
      finding?.style.setProperty('--lp-pulse', glow.toFixed(3))

      // Yavas cihazlarda cozunurlugu kademeli dusur.
      if (!still) {
        frames += 1
        if (elapsed > 26) slow += 1
        if (frames === 90) {
          if (slow > 45 && ratio > MIN_RATIO) {
            ratio = Math.max(MIN_RATIO, ratio * 0.8)
            measure()
          }
          frames = 0
          slow = 0
        }
      }
    }

    function follow(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      pointer.targetX = (event.clientX / window.innerWidth) * 2 - 1
      pointer.targetY = 1 - (event.clientY / window.innerHeight) * 2
    }

    function lost(event: Event) {
      event.preventDefault()
      renderer = null
      setFallback(true)
    }

    function build() {
      if (disposed) return
      renderer = createLensRenderer(canvas!)
      setFallback(!renderer)
      measure()
    }

    const resize = new ResizeObserver(measure)
    resize.observe(canvas)
    resize.observe(target)
    if (finding) resize.observe(finding)
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    view.observe(canvas)
    window.addEventListener('pointermove', follow, { passive: true })
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', build)

    // Kod dokusu cizilmeden once es aralikli yazi tipi yuklenmis olmali.
    // Kapanis sahnesi ancak yaklasildiginda hazirlanir; acilis tek basina derlenir.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        document.fonts.load('400 48px "JetBrains Mono"').then(build, build)
      },
      { rootMargin: quiet ? '80% 0px' : '0px' },
    )
    near.observe(canvas)
    request = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(request)
      resize.disconnect()
      view.disconnect()
      near.disconnect()
      window.removeEventListener('pointermove', follow)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', build)
      renderer?.dispose()
    }
  }, [motion, slot, card, quiet])

  return (
    <canvas
      ref={canvasRef}
      className="lp-stage"
      data-fallback={fallback || undefined}
      aria-hidden="true"
    />
  )
}
