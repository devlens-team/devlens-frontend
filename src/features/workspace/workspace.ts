import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { listAnalyses } from '@/api/analysisApi'
import { ping } from '@/api/healthApi'
import { forgetUnsettled } from '@/features/analyses/detailStore'
import { useWhileRunning } from '@/hooks/useWhileRunning'
import type { ApiData } from '@/hooks/useApiData'
import type { AnalysisSummary } from '@/types/api'

export type ApiState = 'checking' | 'reachable' | 'unreachable'

export interface Workspace {
  analyses: ApiData<AnalysisSummary[]>
  /** Listeyi ve API durumunu yeniden ister; eski veri yenisi gelene kadar ekranda kalir. */
  refresh: () => void
  refreshing: boolean
  refreshFailed: boolean
  /** Her yenilemede artar; basarisiz ayrinti istekleri bununla yeniden denenir. */
  attempt: number
}

/** Uygulama kabugu analiz listesini bir kez yukler; menu ve sayfalar ayni veriyi kullanir. */
export function useWorkspaceData() {
  const [analyses, setAnalyses] = useState<ApiData<AnalysisSummary[]>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState(-1)
  const [refreshFailed, setRefreshFailed] = useState(false)
  // Kendiliginden yapilan yenileme ustteki "Refreshing" durumunu gostermez.
  const [quiet, setQuiet] = useState(-1)
  const [api, setApi] = useState<{ state: ApiState; checkedAt: Date | null }>({
    state: 'checking',
    checkedAt: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    listAnalyses(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return
        setAnalyses({ status: 'ok', data })
        setRefreshFailed(false)
        setSettled(attempt)
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setAnalyses((previous) =>
          previous.status === 'ok' ? previous : { status: 'error', error },
        )
        setRefreshFailed(true)
        setSettled(attempt)
      },
    )
    // API durumu yalnizca ping yanitini anlatir; diger servisler hakkinda bir sey soylemez.
    ping().then(
      () => !controller.signal.aborted && setApi({ state: 'reachable', checkedAt: new Date() }),
      () => !controller.signal.aborted && setApi({ state: 'unreachable', checkedAt: new Date() }),
    )
    return () => controller.abort()
  }, [attempt])

  const refresh = useCallback(() => {
    forgetUnsettled()
    setAttempt((value) => value + 1)
  }, [])

  // Suren bir analiz varken liste kendiliginden yenilenir; bitince durur.
  const running = analyses.status === 'ok' && settled === attempt && analyses.data.some(isLiveRun)
  useWhileRunning(running, () => {
    forgetUnsettled()
    setQuiet(attempt + 1)
    setAttempt(attempt + 1)
  })

  const workspace: Workspace = {
    analyses,
    refresh,
    refreshing: attempt > 0 && settled !== attempt && quiet !== attempt,
    refreshFailed,
    attempt,
  }
  return { workspace, api }
}

/**
 * Backend yarim kalan analizi yalnizca yeniden baslarken FAILED yapar. Cok eski bir RUNNING kaydi
 * takilmistir; onun icin surekli istek atilmaz.
 */
const LIVE_MS = 15 * 60 * 1000

export function isLiveRun(analysis: { status: string; createdAt: string }, now = Date.now()) {
  return analysis.status === 'RUNNING' && now - Date.parse(analysis.createdAt) < LIVE_MS
}

export function useWorkspace(): Workspace {
  return useOutletContext<Workspace>()
}

export function useAnalyses(): ApiData<AnalysisSummary[]> {
  return useWorkspace().analyses
}

export interface RepoStats {
  repo: string
  reviews: number
  failed: number
  running: number
  findings: number
  lastReviewAt: string
  latestStatus: AnalysisSummary['status']
}

/** Listedeki analizlerden repo basina ozet. En son analiz edilen repo once. */
export function groupByRepo(analyses: AnalysisSummary[]): RepoStats[] {
  const repos = new Map<string, RepoStats>()
  for (const analysis of analyses) {
    const stats = repos.get(analysis.repo) ?? {
      repo: analysis.repo,
      reviews: 0,
      failed: 0,
      running: 0,
      findings: 0,
      lastReviewAt: analysis.createdAt,
      latestStatus: analysis.status,
    }
    stats.reviews += 1
    if (analysis.status === 'FAILED') stats.failed += 1
    if (analysis.status === 'RUNNING') stats.running += 1
    stats.findings += analysis.findingCount
    if (analysis.createdAt > stats.lastReviewAt) {
      stats.lastReviewAt = analysis.createdAt
      stats.latestStatus = analysis.status
    }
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

/** Yalnizca "sahip/depo" bicimindeki adlar icin GitHub adresi uretilir. */
export function githubRepoUrl(repo: string): string | null {
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) ? `https://github.com/${repo}` : null
}
