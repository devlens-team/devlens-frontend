import { useEffect, useRef, useState } from 'react'

/** Panoya kopyalar ve sonucu kisa sure bildirir. */
export function useCopy() {
  const [result, setResult] = useState<{ key: string; ok: boolean } | null>(null)
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function copy(key: string, text: string) {
    const done = (ok: boolean) => {
      setResult({ key, ok })
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setResult(null), 1600)
    }
    // Guvenli olmayan baglamda pano erisimi yoktur.
    if (!navigator.clipboard) return done(false)
    navigator.clipboard.writeText(text).then(
      () => done(true),
      () => done(false),
    )
  }

  const label = (key: string, idle: string) =>
    result?.key === key ? (result.ok ? 'Copied' : 'Copy failed') : idle

  return { copy, label, message: result ? (result.ok ? 'Copied' : 'Copy failed') : '' }
}
