import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Baloncuk ekran kenarina bu kadar yaklasabilir. */
const MARGIN = 8

/** Kisa aciklama baloncugu: uzerine gelince, odaklaninca ya da dokununca acilir; Esc kapatir. */
export default function Hint({ about, children }: { about: string; children: ReactNode }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const tip = useRef<HTMLSpanElement>(null)

  // Acilan baloncuk ekranin disina tasarsa iceri kaydirilir.
  useLayoutEffect(() => {
    const element = tip.current
    if (!open || !element) return
    element.style.marginLeft = '0px'
    const { left, right } = element.getBoundingClientRect()
    const width = document.documentElement.clientWidth
    const shift = right > width - MARGIN ? width - MARGIN - right : Math.max(0, MARGIN - left)
    element.style.marginLeft = `${shift}px`
  }, [open])

  return (
    <span
      className="hint"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setOpen(false)}
    >
      <button
        type="button"
        aria-label={`About ${about}`}
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
      >
        i
      </button>
      <span ref={tip} id={id} role="tooltip" hidden={!open}>
        {children}
      </span>
    </span>
  )
}
