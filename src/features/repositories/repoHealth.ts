import { SEVERITIES } from '@/features/analyses/severity'
import type { AnalysisSummary, Severity } from '@/types/api'

export interface RepoHealth {
  /** Her PR'in en son biten analizindeki bulgular; yeniden analizler iki kez sayilmaz. */
  open: Record<Severity, number>
  openTotal: number
  /** En cok bulgu cikan kategoriler, coktan aza. */
  categories: { code: string; count: number }[]
  /** Analiz edilmis farkli PR sayisi. */
  pullRequests: number
  /** Repodaki en son analiz. */
  latest: AnalysisSummary
}

/** Bir reponun analizlerinden kartta gosterilecek ozet. Liste bos olmamali. */
export function repoHealth(runs: AnalysisSummary[]): RepoHealth {
  const newestFirst = [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const settledByPr = new Map<number, AnalysisSummary>()
  const prs = new Set<number>()

  for (const run of newestFirst) {
    prs.add(run.prNumber)
    if (run.status === 'COMPLETED' && !settledByPr.has(run.prNumber)) {
      settledByPr.set(run.prNumber, run)
    }
  }

  const open = Object.fromEntries(SEVERITIES.map((level) => [level, 0])) as Record<Severity, number>
  const categories = new Map<string, number>()
  for (const run of settledByPr.values()) {
    for (const level of SEVERITIES) open[level] += run.severityCounts[level] ?? 0
    for (const [code, count] of Object.entries(run.categoryCounts)) {
      categories.set(code, (categories.get(code) ?? 0) + count)
    }
  }

  return {
    open,
    openTotal: SEVERITIES.reduce((sum, level) => sum + open[level], 0),
    categories: [...categories]
      .filter(([, count]) => count > 0)
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code)),
    pullRequests: prs.size,
    latest: newestFirst[0],
  }
}

/** Analizleri repo adina gore boler. */
export function runsByRepo(runs: AnalysisSummary[]): Map<string, AnalysisSummary[]> {
  const byRepo = new Map<string, AnalysisSummary[]>()
  for (const run of runs) {
    const list = byRepo.get(run.repo)
    if (list) list.push(run)
    else byRepo.set(run.repo, [run])
  }
  return byRepo
}
