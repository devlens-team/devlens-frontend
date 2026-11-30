/* Uc prototip de ayni gercek veriyi okur. Buradaki hicbir sayi ornek veri degildir. */

import { useCallback, useMemo } from 'react'
import { listAnalyses } from '@/api/analysisApi'
import { ping } from '@/api/healthApi'
import { bySeverity, countBySeverity } from '@/features/analyses/metrics'
import { groupByPullRequest, summarize } from '@/features/overview/model'
import type { PullRequestRuns } from '@/features/overview/model'
import { useRunDetails } from '@/features/overview/useRunDetails'
import { useApiData } from '@/hooks/useApiData'
import type { AnalysisDetail, AnalysisSummary, Finding, Severity } from '@/types/api'

/** Prototip en fazla bu kadar PR'in son analizini ve bu kadar basarisiz analizi ayrinti olarak okur. */
const COMPLETED_LIMIT = 6
const FAILED_LIMIT = 3

export interface RankedFinding {
  finding: Finding
  run: AnalysisDetail
}

export interface Workspace {
  pullRequests: PullRequestRuns[]
  /** Eskiden yeniye butun analizler. */
  runs: AnalysisSummary[]
  repos: string[]
  totals: ReturnType<typeof summarize>
  /** Son tamamlanan analizlerdeki bulgular, en ciddiden hafife. */
  findings: RankedFinding[]
  severity: Record<Severity, number>
  categories: { name: string; count: number }[]
  /** En yeni tamamlanan analizin ayrintisi. */
  latest: AnalysisDetail | null
  /** Okunan son tamamlanan analizlerin ortanca suresi, saniye. */
  medianSeconds: number | null
  detail: (id: string) => AnalysisDetail | undefined
  /** Bulgu sayilarinin tamami okunamadiysa false. */
  complete: boolean
  pending: boolean
}

export type WorkspaceState =
  { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: Workspace }

export function useWorkspace(): WorkspaceState {
  const list = useApiData(listAnalyses)
  const analyses = list.status === 'ok' ? list.data : undefined

  const base = useMemo(() => {
    const pullRequests = groupByPullRequest(analyses ?? [])
    const runs = (analyses ?? []).toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
    const completed = pullRequests
      .flatMap((item) => (item.latestCompleted ? [item.latestCompleted] : []))
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    const failed = runs.filter((run) => run.status === 'FAILED').reverse()
    return {
      pullRequests,
      runs,
      completed: completed.slice(0, COMPLETED_LIMIT),
      ids: [...completed.slice(0, COMPLETED_LIMIT), ...failed.slice(0, FAILED_LIMIT)].map(
        (run) => run.id,
      ),
    }
  }, [analyses])

  const details = useRunDetails(base.ids, 0)

  if (list.status !== 'ok') return { status: list.status }

  const read = base.completed.flatMap((run) => details.get(run.id) ?? [])
  const totals = summarize(base.pullRequests)
  const findings = bySeverity(read.flatMap((run) => run.findings)).map((finding) => ({
    finding,
    run: read.find((run) => run.findings.includes(finding))!,
  }))
  const categories = new Map<string, number>()
  for (const { finding } of findings) {
    categories.set(finding.category, (categories.get(finding.category) ?? 0) + 1)
  }
  const durations = read
    .flatMap((run) => (run.latencyMs === null ? [] : [run.latencyMs / 1000]))
    .toSorted((a, b) => a - b)
  const middle = Math.floor(durations.length / 2)

  return {
    status: 'ok',
    data: {
      pullRequests: base.pullRequests,
      runs: base.runs,
      repos: [...new Set(base.runs.map((run) => run.repo))].sort(),
      totals,
      findings,
      severity: countBySeverity(findings.map((item) => item.finding)),
      categories: [...categories]
        .map(([name, count]) => ({ name: categoryLabel(name), count }))
        .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      latest: read[0] ?? null,
      medianSeconds:
        durations.length === 0
          ? null
          : durations.length % 2
            ? durations[middle]
            : (durations[middle - 1] + durations[middle]) / 2,
      detail: details.get,
      complete: findings.length === totals.latestFindings,
      pending: details.pending,
    },
  }
}

export function useApiReachable(): 'checking' | 'up' | 'down' {
  const load = useCallback(() => ping(), [])
  const result = useApiData(load)
  if (result.status === 'loading') return 'checking'
  return result.status === 'ok' && result.data.status === 'UP' ? 'up' : 'down'
}

export const reviewHref = (id: string, finding?: string) =>
  `/app/analyses/${id}${finding ? `?finding=${finding}` : ''}`

export const repoName = (repo: string) => repo.slice(repo.indexOf('/') + 1)

const CATEGORY_NAMES: Record<string, string> = {
  sql_injection: 'SQL injection',
  authz: 'Authorization',
}

/** AI sozlesmesindeki kategori kodunun okunur adi. */
export function categoryLabel(code: string): string {
  const name = CATEGORY_NAMES[code] ?? code.replaceAll('_', ' ')
  return name.charAt(0).toUpperCase() + name.slice(1)
}
