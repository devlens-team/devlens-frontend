import { useEffect, useRef } from 'react'

/** Suren is icin kontrol araligi. */
export const CHECK_EVERY_MS = 5000

/**
 * active dogru oldugu surece her CHECK_EVERY_MS'de check cagrilir. Sekme arka plandayken istek
 * atilmaz; sekmeye donulunce hemen kontrol edilir.
 */
export function useWhileRunning(active: boolean, check: () => void) {
  const latest = useRef(check)
  useEffect(() => {
    latest.current = check
  })

  useEffect(() => {
    if (!active) return
    const tick = () => {
      if (!document.hidden) latest.current()
    }
    const timer = window.setInterval(tick, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [active])
}
