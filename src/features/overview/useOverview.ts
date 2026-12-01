/* Overview'un butun rakamlari ve inceleyicinin verisi buradan gelir; kaynak yalnizca API'dir. */

import { useMemo } from 'react'
import { bySeverity, categoryName, countBySeverity } from '@/features/analyses/metrics'
import { groupByPullRequest, summarize } from '@/features/overview/model'
import { useRunDetails } from '@/features/overview/useRunDetails'
import type { AnalysisDetail, AnalysisSummary, Finding } from '@/types/api'

/** Ayrinti istegi sayisi sinirlidir: PR basina son sonuclar ve en yeni tamamlanan analizler. */
export const RECENT_LIMIT = 12

export interface RankedFinding {
  finding: Finding
  run: AnalysisDetail
}

export function useOverview(
  analyses: AnalysisSummary[],
  repo: string | null,
  selectedRunId: string | null,
  attempt: number,
) {
  const base = useMemo(() => {
    // En yeni once.
    const runs = analyses
      .filter((run) => !repo || run.repo === repo)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    const pullRequests = groupByPullRequest(runs)
    const latestRuns = pullRequests
      .flatMap((item) => (item.latestCompleted ? [item.latestCompleted] : []))
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    return {
      runs,
      pullRequests,
      totals: summarize(pullRequests),
      latestRuns,
      recent: runs.filter((run) => run.status === 'COMPLETED').slice(0, RECENT_LIMIT),
      lastFailed: runs.find((run) => run.status === 'FAILED') ?? null,
    }
  }, [analyses, repo])

  const selected = base.runs.find((run) => run.id === selectedRunId)
  const ids = [
    ...new Set(
      [
        ...base.latestRuns.slice(0, RECENT_LIMIT),
        ...base.recent,
        base.lastFailed,
        selected,
      ].flatMap((run) => (run ? [run.id] : [])),
    ),
  ]
  const details = useRunDetails(ids, attempt)

  const latestDetails = base.latestRuns
    .slice(0, RECENT_LIMIT)
    .flatMap((run) => details.get(run.id) ?? [])
  const findings: RankedFinding[] = latestDetails.flatMap((run) =>
    run.findings.map((finding) => ({ finding, run })),
  )
  const order = bySeverity(findings.map((item) => item.finding))
  findings.sort((a, b) => order.indexOf(a.finding) - order.indexOf(b.finding))

  const categories = new Map<string, number>()
  for (const { finding } of findings) {
    categories.set(finding.category, (categories.get(finding.category) ?? 0) + 1)
  }

  const recentDetails = base.recent.flatMap((run) => details.get(run.id) ?? [])
  const seconds = recentDetails
    .flatMap((run) => (run.latencyMs === null ? [] : [run.latencyMs / 1000]))
    .toSorted((a, b) => a - b)
  const tokens = recentDetails.filter(
    (run) => run.inputTokens !== null && run.outputTokens !== null,
  )

  return {
    ...base,
    details,
    /** Her PR'in son tamamlanan analizindeki bulgular, en ciddiden hafife. */
    findings,
    severity: countBySeverity(findings.map((item) => item.finding)),
    categories: [...categories]
      .map(([code, count]) => ({ code, name: categoryName(code), count }))
      .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    latest: base.latestRuns[0] ? details.get(base.latestRuns[0].id) : undefined,
    timing: seconds.length
      ? {
          median: median(seconds),
          fastest: seconds[0],
          slowest: seconds[seconds.length - 1],
          runs: seconds.length,
        }
      : null,
    tokens: tokens.length
      ? {
          input: median(tokens.map((run) => run.inputTokens!).toSorted((a, b) => a - b)),
          output: median(tokens.map((run) => run.outputTokens!).toSorted((a, b) => a - b)),
        }
      : null,
  }
}

export type Overview = ReturnType<typeof useOverview>

function median(sorted: number[]): number {
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}
