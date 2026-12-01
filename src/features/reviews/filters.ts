/* Reviews ekraninin filtreleri ve siralamasi. Hepsi adres cubugunda tutulur. */

import type { PullRequestRuns } from '@/features/overview/model'
import type { AnalysisSummary } from '@/types/api'

export const FILTERS = {
  all: { label: 'All runs', test: () => true },
  findings: {
    label: 'With findings',
    test: (a: AnalysisSummary) => a.status === 'COMPLETED' && a.findingCount > 0,
  },
  clean: {
    label: 'Clean',
    test: (a: AnalysisSummary) => a.status === 'COMPLETED' && a.findingCount === 0,
  },
  failed: { label: 'Failed', test: (a: AnalysisSummary) => a.status === 'FAILED' },
} as const

export type FilterKey = keyof typeof FILTERS

export function asFilter(value: string | null): FilterKey {
  return value !== null && value in FILTERS ? (value as FilterKey) : 'all'
}

export const SORTS = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  findings: 'Most findings',
}

export type SortKey = keyof typeof SORTS

export function asSort(value: string | null): SortKey {
  return value !== null && value in SORTS ? (value as SortKey) : 'newest'
}

export function sortRuns(runs: AnalysisSummary[], sort: SortKey): AnalysisSummary[] {
  const newest = (a: AnalysisSummary, b: AnalysisSummary) => b.createdAt.localeCompare(a.createdAt)
  if (sort === 'oldest') return runs.toSorted((a, b) => -newest(a, b))
  if (sort === 'findings') {
    return runs.toSorted((a, b) => b.findingCount - a.findingCount || newest(a, b))
  }
  return runs.toSorted(newest)
}

/** Depo, PR numarasi, commit, baslik, yazar ve dalda arar. */
export function matchesQuery(run: AnalysisSummary, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [run.repo, `#${run.prNumber}`, run.headSha, run.prTitle, run.prAuthor, run.headBranch]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(needle)
}

export interface Group {
  pullRequest: PullRequestRuns
  /** Filtre, arama ve depoya uyan analizler, secilen sirada. */
  runs: AnalysisSummary[]
}

/** PR gruplari, eslesen analizlerinin sirasindaki ilk yere gore dizilir. */
export function groupVisible(pullRequests: PullRequestRuns[], visible: AnalysisSummary[]): Group[] {
  const order = new Map(visible.map((run, index) => [run.id, index]))
  return pullRequests
    .map((pullRequest) => ({
      pullRequest,
      runs: pullRequest.runs
        .filter((run) => order.has(run.id))
        .toSorted((a, b) => order.get(a.id)! - order.get(b.id)!),
    }))
    .filter((group) => group.runs.length > 0)
    .sort((a, b) => order.get(a.runs[0].id)! - order.get(b.runs[0].id)!)
}
