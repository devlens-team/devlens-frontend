import { useOutletContext } from 'react-router-dom'
import type { ApiData } from '@/hooks/useApiData'
import type { AnalysisSummary } from '@/types/api'

/** Uygulama kabugu analiz listesini bir kez yukler; menu ve sayfalar ayni veriyi kullanir. */
export function useAnalyses(): ApiData<AnalysisSummary[]> {
  return useOutletContext<ApiData<AnalysisSummary[]>>()
}

export interface RepoStats {
  repo: string
  reviews: number
  failed: number
  findings: number
  lastReviewAt: string
}

/** Listedeki analizlerden repo basina ozet. En son analiz edilen repo once. */
export function groupByRepo(analyses: AnalysisSummary[]): RepoStats[] {
  const repos = new Map<string, RepoStats>()
  for (const analysis of analyses) {
    const stats = repos.get(analysis.repo) ?? {
      repo: analysis.repo,
      reviews: 0,
      failed: 0,
      findings: 0,
      lastReviewAt: analysis.createdAt,
    }
    stats.reviews += 1
    if (analysis.status === 'FAILED') stats.failed += 1
    stats.findings += analysis.findingCount
    if (analysis.createdAt > stats.lastReviewAt) stats.lastReviewAt = analysis.createdAt
    repos.set(analysis.repo, stats)
  }
  return [...repos.values()].sort((a, b) => b.lastReviewAt.localeCompare(a.lastReviewAt))
}

/** "devlens-team/demo-vuln-app" -> "demo-vuln-app" */
export function repoName(fullName: string): string {
  return fullName.slice(fullName.indexOf('/') + 1)
}

export function analysesHref(repo: string): string {
  return `/app/analyses?repo=${encodeURIComponent(repo)}`
}
