/* Uygulamanin gezinmesi tek listeden cizilir; yeni bir ekran buraya bir satir ekleyerek girer. */

import type { ApiState } from '@/features/workspace/workspace'

/** Durum yalnizca ping yanitini anlatir. */
export const API_TEXT: Record<ApiState, string> = {
  checking: 'Checking the API',
  reachable: 'API reachable',
  unreachable: 'API unreachable',
}

export type View = 'overview' | 'reviews' | 'detail' | 'repositories' | 'planned' | 'other'

export interface NavItem {
  to: string
  label: string
  /** Henuz calismayan ekran: acilir, ne olacagini anlatir, veri uretmez. */
  planned?: boolean
}

export const NAV: NavItem[] = [
  { to: '/app', label: 'Overview' },
  { to: '/app/analyses', label: 'Reviews' },
  { to: '/app/repositories', label: 'Repositories' },
  { to: '/app/patches', label: 'Patches', planned: true },
  { to: '/app/validation', label: 'Validation', planned: true },
  { to: '/app/experiments', label: 'Experiments', planned: true },
]

export function isActive(item: NavItem, pathname: string): boolean {
  return item.to === '/app'
    ? pathname === '/app' || pathname === '/app/'
    : pathname === item.to || pathname.startsWith(`${item.to}/`)
}

export function viewOf(pathname: string): View {
  if (pathname.startsWith('/app/analyses/')) return 'detail'
  const item = NAV.find((entry) => isActive(entry, pathname))
  if (!item) return 'other'
  if (item.planned) return 'planned'
  if (item.to === '/app/analyses') return 'reviews'
  return item.to === '/app/repositories' ? 'repositories' : 'overview'
}
