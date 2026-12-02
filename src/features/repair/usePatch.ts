import { isAxiosError } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { generatePatch, getLatestPatch } from '@/api/patchApi'
import { useWhileRunning } from '@/hooks/useWhileRunning'
import type { Patch } from '@/types/repair'

export type PatchState =
  { status: 'loading' } | { status: 'ok'; patch: Patch | null } | { status: 'error' }

/** Baslatma istegini backend reddederse kullanicinin yapabilecegi. */
const REJECTED: Record<number, string> = {
  422: 'This review is not finished, so no patch can be generated yet.',
  503: 'Too many jobs are waiting. Try again in a few minutes.',
}

/** Duzeltme uretimi sirasinda olusan hata kodlarinin arayuzdeki karsiligi. */
const FAILURES: Record<string, string> = {
  github_error:
    'The file could not be read from GitHub. Check that the DevLens app can read this repository.',
  too_large: 'The file is too large to send to the model.',
  unreachable: 'The AI service could not be reached. Start it, then try again.',
  timeout: 'The model did not answer in time. Try again in a few minutes.',
  rate_limited: 'The model request limit was reached. Wait, then try again.',
  interrupted: 'The backend stopped while the patch was being generated. Try again.',
  busy: 'Too many jobs were waiting. Try again in a few minutes.',
}

export function describePatchFailure(code: string | null): string {
  return (code && FAILURES[code]) || 'The patch could not be generated. Try again.'
}

/** Bulgunun en yeni duzeltmesi; uretim surerken kendiliginden yenilenir. */
export function usePatch(findingId: string) {
  const [state, setState] = useState<PatchState>({ status: 'loading' })
  const [starting, setStarting] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const load = useCallback(
    (signal?: AbortSignal) =>
      getLatestPatch(findingId, signal).then(
        (patch) => {
          if (!signal?.aborted) setState({ status: 'ok', patch })
        },
        () => {
          // Yenileme sirasindaki gecici hata eldeki sonucu silmez.
          if (!signal?.aborted)
            setState((prev) => (prev.status === 'ok' ? prev : { status: 'error' }))
        },
      ),
    [findingId],
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  const patch = state.status === 'ok' ? state.patch : null
  useWhileRunning(patch?.status === 'RUNNING', () => void load())

  function generate() {
    setStarting(true)
    setProblem(null)
    generatePatch(findingId).then(
      (started) => {
        setStarting(false)
        setState({ status: 'ok', patch: started })
      },
      (error: unknown) => {
        setStarting(false)
        const status = isAxiosError(error) ? error.response?.status : undefined
        // 409: baska bir sekmeden baslatilmis; onu izle.
        if (status === 409) void load()
        else setProblem((status && REJECTED[status]) || 'The patch did not start. Try again.')
      },
    )
  }

  return { state, patch, starting, problem, generate }
}
