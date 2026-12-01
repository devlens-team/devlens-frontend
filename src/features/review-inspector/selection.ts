/*
 * Inceleyicinin secimi adreste tutulur (run, finding, tab, scope, severity, category): yenilenince
 * ya da baglanti paylasilinca ayni inceleme acilir.
 */

import { useSearchParams } from 'react-router-dom'
import { bySeverity } from '@/features/analyses/metrics'
import { SEVERITIES } from '@/features/analyses/severity'
import type { Overview, RankedFinding } from '@/features/overview/useOverview'
import type { Severity } from '@/types/api'

export const TABS = ['finding', 'patch', 'validation', 'approval'] as const
export type Tab = (typeof TABS)[number]

export type Changes = Partial<
  Record<'run' | 'finding' | 'tab' | 'scope' | 'severity' | 'category', string | null>
>

export function useInspectorParams() {
  const [params, setParams] = useSearchParams()
  const severity: Severity | null =
    SEVERITIES.find((level) => level === params.get('severity')) ?? null

  function update(changes: Changes) {
    const next = new URLSearchParams(window.location.search)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    // Secim sayfayi basa kaydirmaz ve gecmisi doldurmaz.
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return {
    repo: params.get('repo'),
    run: params.get('run'),
    finding: params.get('finding'),
    tab: TABS.find((tab) => tab === params.get('tab')) ?? ('finding' as Tab),
    /** true: bulgular tek analizden degil, butun PR'larin son sonuclarindan listelenir. */
    across: params.get('scope') === 'latest',
    severity,
    category: params.get('category'),
    update,
  }
}

export type InspectorParams = ReturnType<typeof useInspectorParams>

export function resolveSelection(overview: Overview, params: InspectorParams) {
  const requested = overview.runs.find((run) => run.id === params.run)
  const base = requested ?? overview.latestRuns[0] ?? overview.runs[0] ?? null
  const detail = base ? overview.details.get(base.id) : undefined

  const pool: RankedFinding[] = params.across
    ? overview.findings
    : detail
      ? bySeverity(detail.findings).map((finding) => ({ finding, run: detail }))
      : []
  const inCategory = pool.filter(
    (item) => !params.category || item.finding.category === params.category,
  )
  const shown = inCategory.filter(
    (item) => !params.severity || item.finding.severity === params.severity,
  )
  const current = shown.find((item) => item.finding.id === params.finding) ?? shown[0] ?? null
  // Butun sonuclar listelenirken gosterilen analiz, secili bulgununkidir.
  const run = params.across
    ? (overview.runs.find((entry) => entry.id === current?.run.id) ?? base)
    : base

  return {
    run,
    detail: run ? overview.details.get(run.id) : undefined,
    pool: inCategory,
    shown,
    current,
    position: current ? shown.indexOf(current) : -1,
  }
}

export type Selection = ReturnType<typeof resolveSelection>
