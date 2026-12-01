/* Overview'in butun rakamlari buradan cikar. Kaynak yalnizca analiz listesidir. */

import type { AnalysisSummary } from '@/types/api'

export interface PullRequestRuns {
  key: string
  repo: string
  prNumber: number
  /** Bilinen en yeni PR basligi. */
  title: string | null
  /** Eskiden yeniye. */
  runs: AnalysisSummary[]
  latest: AnalysisSummary
  latestCompleted: AnalysisSummary | null
  /** Son tamamlanan analizden sonra basarisiz bir analiz var. */
  newerRunFailed: boolean
}

/** Ayni PR birden cok kez analiz edilebilir; analizler PR'a gore toplanir. En son hareket once. */
export function groupByPullRequest(analyses: AnalysisSummary[]): PullRequestRuns[] {
  const groups = new Map<string, AnalysisSummary[]>()
  for (const analysis of analyses) {
    const key = `${analysis.repo}#${analysis.prNumber}`
    groups.set(key, [...(groups.get(key) ?? []), analysis])
  }
  return [...groups]
    .map(([key, items]) => {
      const runs = items.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      const latest = runs[runs.length - 1]
      const latestCompleted = runs.findLast((run) => run.status === 'COMPLETED') ?? null
      return {
        key,
        repo: latest.repo,
        prNumber: latest.prNumber,
        title: runs.findLast((run) => run.prTitle)?.prTitle ?? null,
        runs,
        latest,
        latestCompleted,
        newerRunFailed: latestCompleted !== null && latest.status === 'FAILED',
      }
    })
    .sort((a, b) => b.latest.createdAt.localeCompare(a.latest.createdAt))
}

export interface Totals {
  pullRequests: number
  runs: number
  completed: number
  failed: number
  /** Sonucu belli olan analizler; surenler sayilmaz. */
  finished: number
  /** Her PR'in yalnizca son tamamlanan analizindeki bulgular. Guncel guvenlik durumu degildir. */
  latestFindings: number
  /** Butun tamamlanan analizlerin toplami; tekrar analizler ayni sorunu yeniden sayar. */
  allFindings: number
  newerFailed: number
  withoutResult: number
}

export function summarize(pullRequests: PullRequestRuns[]): Totals {
  const runs = pullRequests.flatMap((item) => item.runs)
  const completed = runs.filter((run) => run.status === 'COMPLETED')
  const failed = runs.filter((run) => run.status === 'FAILED').length
  return {
    pullRequests: pullRequests.length,
    runs: runs.length,
    completed: completed.length,
    failed,
    finished: completed.length + failed,
    latestFindings: pullRequests.reduce(
      (sum, item) => sum + (item.latestCompleted?.findingCount ?? 0),
      0,
    ),
    allFindings: completed.reduce((sum, run) => sum + run.findingCount, 0),
    newerFailed: pullRequests.filter((item) => item.newerRunFailed).length,
    withoutResult: pullRequests.filter((item) => item.latestCompleted === null).length,
  }
}

export function plural(count: number, word: string, many = `${word}s`): string {
  return `${count} ${count === 1 ? word : many}`
}
