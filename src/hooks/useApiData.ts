import { useEffect, useState } from 'react'

export type ApiData<T> =
  { status: 'loading' } | { status: 'ok'; data: T } | { status: 'error'; error: unknown }

type Loader<T> = (signal: AbortSignal) => Promise<T>

/**
 * load degisince veriyi yeniden ceker ve eski istegi iptal eder.
 * load sabit olmali: modul seviyesinde tanimlayin ya da useCallback kullanin.
 */
export function useApiData<T>(load: Loader<T>): ApiData<T> {
  const [result, setResult] = useState<{ load: Loader<T>; value: ApiData<T> } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const finish = (value: ApiData<T>) => {
      if (!controller.signal.aborted) setResult({ load, value })
    }
    load(controller.signal).then(
      (data) => finish({ status: 'ok', data }),
      (error: unknown) => finish({ status: 'error', error }),
    )
    return () => controller.abort()
  }, [load])

  // Onceki load'a ait sonuc gosterilmez.
  return result?.load === load ? result.value : { status: 'loading' }
}
