import { isAxiosError } from 'axios'
import { useCallback, useEffect, useState } from 'react'
import { getLatestValidation, startValidation } from '@/api/validationApi'
import { useWhileRunning } from '@/hooks/useWhileRunning'
import type { Validation } from '@/types/repair'

export type ValidationState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; validation: Validation | null }
  | { status: 'error' }

/** Baslatma reddedilirse nedeni (backend ProblemDetail.reason). */
const REJECTED: Record<string, string> = {
  NOT_READY: 'Only a ready patch can be validated.',
  BUSY: 'Too many validations are waiting. Try again in a few minutes.',
  SANDBOX_UNAVAILABLE:
    'Docker is not running or the sandbox image is missing. Start Docker and build the image (see the backend README).',
}

/** Dogrulama tamamlanamadiysa nedeni. */
const ERRORS: Record<string, string> = {
  patch_mismatch: 'The patch no longer matches the code at its commit.',
  timeout: 'The tests did not finish in time.',
  github_error: 'The repository could not be downloaded from GitHub.',
  docker_unavailable: 'Docker could not be started.',
  container_failed: 'The sandbox container could not be prepared.',
  too_large: 'The repository is too large for the sandbox.',
  bad_archive: 'The repository archive could not be read.',
  interrupted: 'The backend stopped while the tests were running. Run them again.',
  busy: 'Too many validations were waiting. Run it again.',
}

export function describeValidationError(validation: Validation): string {
  return (
    (validation.errorCode && ERRORS[validation.errorCode]) ||
    validation.errorMessage ||
    'The validation could not be completed. Try again.'
  )
}

/** Duzeltmenin en yeni dogrulamasi; testler calisirken kendiliginden yenilenir. patchId yoksa bos. */
export function useValidation(patchId: string | null) {
  // Sonuc hangi duzeltmeye aitse onunla saklanir; duzeltme degisince eski sonuc gosterilmez.
  const [stored, setStored] = useState<{ patchId: string; value: ValidationState } | null>(null)
  const [starting, setStarting] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const state: ValidationState = !patchId
    ? { status: 'idle' }
    : stored?.patchId === patchId
      ? stored.value
      : { status: 'loading' }

  const load = useCallback(
    (signal?: AbortSignal) => {
      if (!patchId) return
      getLatestValidation(patchId, signal).then(
        (validation) => {
          if (!signal?.aborted) setStored({ patchId, value: { status: 'ok', validation } })
        },
        () => {
          if (!signal?.aborted)
            setStored((prev) =>
              prev?.patchId === patchId && prev.value.status === 'ok'
                ? prev
                : { patchId, value: { status: 'error' } },
            )
        },
      )
    },
    [patchId],
  )

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const validation = state.status === 'ok' ? state.validation : null
  useWhileRunning(validation?.status === 'RUNNING', () => load())

  function run() {
    if (!patchId) return
    setStarting(true)
    setProblem(null)
    startValidation(patchId).then(
      (started) => {
        setStarting(false)
        setStored({ patchId, value: { status: 'ok', validation: started } })
      },
      (error: unknown) => {
        setStarting(false)
        const data: unknown = isAxiosError(error) ? error.response?.data : undefined
        const reason =
          data && typeof data === 'object' && 'reason' in data ? String(data.reason) : undefined
        // Baska bir sekmeden baslatilmis; onu izle.
        if (reason === 'ALREADY_RUNNING') load()
        else setProblem((reason && REJECTED[reason]) || 'The validation did not start. Try again.')
      },
    )
  }

  return { state, validation, starting, problem, run }
}
