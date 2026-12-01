/*
 * Prototipin verisi: once canli API, ulasilamazsa kayitli gercek veri. Buradaki hicbir sayi,
 * bulgu ya da kod ornek veri degildir.
 */

import { useEffect, useState } from 'react'
import { getAnalysis, listAnalyses } from '@/api/analysisApi'
import { bySeverity } from '@/features/analyses/metrics'
import { groupByPullRequest, summarize } from '@/features/overview/model'
import type { AnalysisDetail, AnalysisSummary, Finding } from '@/types/api'
import { SNAPSHOT } from './snapshot'

/** Prototip en yeni bu kadar analizin ayrintisini okur. */
const DETAIL_LIMIT = 24

export interface Data {
  source: 'live' | 'snapshot'
  list: AnalysisSummary[]
  details: Map<string, AnalysisDetail>
}

async function read(signal: AbortSignal): Promise<Data> {
  const list = await listAnalyses(signal)
  const details = await Promise.all(
    list
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, DETAIL_LIMIT)
      .map((run) => getAnalysis(run.id, signal)),
  )
  return { source: 'live', list, details: new Map(details.map((item) => [item.id, item])) }
}

export function useData(): Data | null {
  const [data, setData] = useState<Data | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    read(controller.signal).then(
      (result) => !controller.signal.aborted && setData(result),
      () =>
        !controller.signal.aborted &&
        setData({
          source: 'snapshot',
          list: SNAPSHOT.list,
          details: new Map(SNAPSHOT.details.map((item) => [item.id, item])),
        }),
    )
    return () => controller.abort()
  }, [])

  return data
}

export interface Ranked {
  finding: Finding
  run: AnalysisDetail
}

/** Secili depoya gore Overview'un butun turetilmis verisi. */
export function derive(data: Data, repo: string) {
  const runs = data.list
    .filter((run) => !repo || run.repo === repo)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
  const pullRequests = groupByPullRequest(runs)
  const totals = summarize(pullRequests)
  /** Her PR'in son tamamlanan analizindeki bulgular, en ciddiden hafife. */
  const latest = pullRequests.flatMap((item) => {
    const detail = item.latestCompleted ? data.details.get(item.latestCompleted.id) : undefined
    return detail ? [detail] : []
  })
  const all: Ranked[] = latest.flatMap((run) => run.findings.map((finding) => ({ finding, run })))
  const order = bySeverity(all.map((item) => item.finding))
  const findings = all.toSorted((a, b) => order.indexOf(a.finding) - order.indexOf(b.finding))
  return { runs, pullRequests, totals, findings }
}

/** Ayni PR'in butun analizleri, yeniden eskiye. */
export function siblingsOf(data: Data, run: { repo: string; prNumber: number }) {
  return data.list
    .filter((item) => item.repo === run.repo && item.prNumber === run.prNumber)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** AI sozlesmesindeki kategoriden bulgunun turu. */
export function kindOf(category: string): string {
  if (category === 'logic_error') return 'Logic'
  return category === 'other' ? 'Other' : 'Security'
}

/** Hata kodunun kisa basligi; yapilacak is `describeFailure` metnindedir. */
export const FAILURE_TITLE: Record<string, string> = {
  github_error: 'GitHub could not be read',
  timeout: 'The model timed out',
  unreachable: 'AI service unreachable',
  rate_limited: 'Model request limit reached',
  model_error: 'The model failed',
  invalid_response: 'Unreadable model answer',
  invalid_request: 'Request rejected',
}

export const runResult = (run: AnalysisSummary) =>
  run.status === 'FAILED'
    ? 'Failed'
    : run.findingCount === 0
      ? 'Clean'
      : `${run.findingCount} ${run.findingCount === 1 ? 'finding' : 'findings'}`

/** Bulgudan GitHub'a cozum yolunun adimlari. */
export const STEPS = [
  { key: 'understand', label: 'Understand', question: 'What is wrong' },
  { key: 'fix', label: 'Fix', question: 'What would change' },
  { key: 'verify', label: 'Verify', question: 'Does it hold' },
  { key: 'apply', label: 'Apply', question: 'Send it to GitHub' },
] as const

export type Step = (typeof STEPS)[number]['key']
