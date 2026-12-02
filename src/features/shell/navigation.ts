/* Uygulamanin gezinmesi tek listeden cizilir; yeni bir ekran buraya bir satir ekleyerek girer. */

import type { ComponentType } from 'react'
import {
  ExperimentMark,
  OverviewMark,
  PatchMark,
  ReposMark,
  ReviewsMark,
  ValidationMark,
} from '@/components/icons'
import type { ApiState } from '@/features/workspace/workspace'

/** Durum yalnizca ping yanitini anlatir. */
export const API_TEXT: Record<ApiState, string> = {
  checking: 'Checking the API',
  reachable: 'API reachable',
  unreachable: 'API unreachable',
}

export type View =
  'overview' | 'reviews' | 'detail' | 'repositories' | 'patches' | 'planned' | 'other'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType
  /** Ekran henuz calismaz; grup planliysa butun ogeleri oyledir. */
  planned?: boolean
}

export interface NavGroup {
  label: string
  /** Gruptaki ekranlar henuz calismaz: acilir, bos durumunu gosterir, veri uretmez. */
  planned?: boolean
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { to: '/app', label: 'Overview', icon: OverviewMark },
      { to: '/app/analyses', label: 'Reviews', icon: ReviewsMark },
      { to: '/app/repositories', label: 'Repositories', icon: ReposMark },
    ],
  },
  {
    label: 'Repair',
    items: [
      { to: '/app/patches', label: 'Patch history', icon: PatchMark },
      { to: '/app/validation', label: 'Validation', icon: ValidationMark },
    ],
  },
  {
    label: 'Research',
    items: [{ to: '/app/experiments', label: 'Model experiments', icon: ExperimentMark }],
  },
]

/** Yalnizca artik kullanilmayan WorkspacePanel icin; temizlikte onunla birlikte kaldirilacak. */
export const NAV = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, planned: isPlanned(group, item) })),
)

export function isPlanned(group: NavGroup, item: NavItem): boolean {
  return Boolean(group.planned || item.planned)
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.to === '/app'
    ? pathname === '/app' || pathname === '/app/'
    : pathname === item.to || pathname.startsWith(`${item.to}/`)
}

/** Adresin ait oldugu grup ve ekran. */
export function locate(pathname: string): { group: NavGroup; item: NavItem } | null {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((entry) => isActive(entry, pathname))
    if (item) return { group, item }
  }
  return null
}

export function viewOf(pathname: string): View {
  if (pathname.startsWith('/app/analyses/')) return 'detail'
  const found = locate(pathname)
  if (!found) return 'other'
  if (isPlanned(found.group, found.item)) return 'planned'
  if (found.item.to === '/app/analyses') return 'reviews'
  if (found.item.to === '/app/patches') return 'patches'
  if (found.item.to === '/app/repositories') return 'repositories'
  // Validation ve Model experiments gibi sayfalar varsayilan genislikte acilir.
  return found.item.to === '/app' ? 'overview' : 'other'
}
