import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getSession, logout } from '@/api/authApi'
import { SessionContext } from '@/features/auth/session'
import { UNAUTHORIZED_EVENT } from '@/lib/apiClient'
import type { Session } from '@/types/api'
import '@/styles/auth.css'

// Giris ekrani karsilama sahnesini kullanir; yalnizca gerektiginde indirilir.
const SignIn = lazy(() => import('@/features/auth/SignIn'))

/** undefined: henuz soruluyor. null: durum okunamadi. */
type State = Session | null | undefined

/**
 * Uygulama, giris gerekiyorsa ancak oturum varken cizilir; oturumsuz hicbir veri istenmez.
 * Durum okunamazsa uygulama acilir ve ekranlar kendi hata durumunu gosterir; veriyi zaten backend
 * korur.
 */
export default function SessionGate({ children }: { children: ReactNode }) {
  const [params] = useSearchParams()
  const [session, setSession] = useState<State>(undefined)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getSession(controller.signal).then(
      (data) => !controller.signal.aborted && setSession(data),
      () => !controller.signal.aborted && setSession(null),
    )
    return () => controller.abort()
  }, [attempt])

  // Oturum sure dolunca ya da backend yeniden baslayinca biter; durum yeniden sorulur.
  useEffect(() => {
    const recheck = () => setAttempt((value) => value + 1)
    window.addEventListener(UNAUTHORIZED_EVENT, recheck)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, recheck)
  }, [])

  function signOut() {
    // Basarisiz olsa da tam yukleme guncel durumu gosterir.
    logout().finally(() => window.location.assign('/app'))
  }

  if (session === undefined) {
    return (
      <div className="shell gate" role="status">
        <span className="visually-hidden">Checking sign-in</span>
      </div>
    )
  }
  if (session?.enabled && !session.authenticated) {
    return (
      <Suspense fallback={<div className="shell gate" />}>
        <SignIn reason={params.get('login')} />
      </Suspense>
    )
  }
  return (
    <SessionContext value={{ user: session?.enabled ? session : null, signOut }}>
      {children}
    </SessionContext>
  )
}
