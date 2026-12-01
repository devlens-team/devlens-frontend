import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { type RefObject, useLayoutEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)

/** Sahnelerin ekrana sabitlendigi kosul; story.css icindeki medya sorgusuyla ayni olmali. */
const PINNED = '(min-width: 961px) and (min-height: 620px)'

/** Sayfayi bir sahnenin verilen noktasina (0..1) goturur. */
export function scrollToScene(id: string, at: number) {
  const element = document.getElementById(id)
  if (!element) return
  const travel = Math.max(0, element.offsetHeight - window.innerHeight)
  const top = element.getBoundingClientRect().top + window.scrollY + travel * at
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
}

/** Klavyeyle odaklanilan bolge henuz belirmediyse sahne oraya ilerletilir. */
export function revealOnFocus(id: string, at: number) {
  return (event: { currentTarget: Element }) => {
    const hidden = Number(getComputedStyle(event.currentTarget).opacity) < 0.9
    if (hidden && window.matchMedia(PINNED).matches) scrollToScene(id, at)
  }
}

interface Scene {
  /** Toplam suresi 1 olan zaman cizelgesini kurar; kaydirma bunu ileri geri surer. */
  build?: (timeline: gsap.core.Timeline) => void
  onProgress?: (progress: number) => void
  /** false: bolum sabitlenmez, ekrandan gecerken oynar. */
  pin?: boolean
}

/**
 * Genis ekranda sahne sabitlenir ve kaydirma hikayeyi ilerletir. Dar ekranda sayfa normal akar.
 * Azaltilmis harekette sahne son haliyle durur.
 */
export function useScene(ref: RefObject<HTMLElement | null>, scene: Scene) {
  const latest = useRef(scene)

  useLayoutEffect(() => {
    latest.current = scene
  })

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const media = gsap.matchMedia(root)

    media.add(
      {
        wide: PINNED,
        motion: '(prefers-reduced-motion: no-preference)',
        always: '(min-width: 0px)',
      },
      (context) => {
        const { wide, motion } = context.conditions!
        const pinned = wide && motion && latest.current.pin !== false
        const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } })
        latest.current.build?.(timeline)
        timeline.set({}, {}, 1)
        if (!motion) timeline.progress(1)

        ScrollTrigger.create({
          trigger: root,
          start: pinned ? 'top top' : 'top 72%',
          end: pinned ? 'bottom bottom' : 'bottom 88%',
          scrub: motion ? 0.6 : false,
          animation: motion ? timeline : undefined,
          onUpdate: (self) => latest.current.onProgress?.(self.progress),
        })
      },
    )

    return () => media.revert()
  }, [ref])
}
