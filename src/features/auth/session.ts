import { createContext, useContext } from 'react'
import type { Session } from '@/types/api'

export interface SessionValue {
  /** Giris gerekmiyorsa ya da durum okunamadiysa null. */
  user: Session | null
  signOut: () => void
}

export const SessionContext = createContext<SessionValue>({ user: null, signOut: () => {} })

export function useSession(): SessionValue {
  return useContext(SessionContext)
}
