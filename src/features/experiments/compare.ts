import type { AnalysisSummary } from '@/types/api'

/** Model cevap vermeden basarisiz olan incelemeler bu satirda toplanir. */
export const NO_MODEL = 'no-model'

export interface ModelRow {
  model: string
  runs: number
  failed: number
  medianSeconds: number | null
  medianFindings: number | null
  /** Tamamlanan incelemelerdeki yuksek ve kritik bulgularin toplami. */
  serious: number
}

export interface CommitGroup {
  key: string
  repo: string
  prNumber: number
  headSha: string
  results: { id: string; model: string; findings: number; seconds: number | null }[]
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const modelOf = (run: AnalysisSummary) => run.model ?? NO_MODEL

/** Modele gore ozet; en cok kullanilan model once. Calisan incelemeler sayilmaz. */
export function compareModels(runs: AnalysisSummary[]): ModelRow[] {
  const byModel = new Map<string, AnalysisSummary[]>()
  for (const run of runs) {
    if (run.status === 'RUNNING') continue
    const list = byModel.get(modelOf(run)) ?? []
    list.push(run)
    byModel.set(modelOf(run), list)
  }
  return [...byModel.entries()]
    .map(([model, list]) => {
      const done = list.filter((run) => run.status === 'COMPLETED')
      return {
        model,
        runs: list.length,
        failed: list.length - done.length,
        medianSeconds: median(
          done.flatMap((run) => (run.latencyMs === null ? [] : [run.latencyMs / 1000])),
        ),
        medianFindings: median(done.map((run) => run.findingCount)),
        serious: done.reduce(
          (sum, run) => sum + run.severityCounts.high + run.severityCounts.critical,
          0,
        ),
      }
    })
    .sort((a, b) => b.runs - a.runs || a.model.localeCompare(b.model))
}

/** Ayni commit'i birden fazla modelle inceleyen tamamlanmis calismalar; her model icin en yenisi. */
export function sameCommitRuns(runs: AnalysisSummary[]): CommitGroup[] {
  const groups = new Map<string, CommitGroup>()
  for (const run of runs) {
    if (run.status !== 'COMPLETED' || run.model === null) continue
    const key = `${run.repo}#${run.prNumber}@${run.headSha}`
    const group = groups.get(key) ?? {
      key,
      repo: run.repo,
      prNumber: run.prNumber,
      headSha: run.headSha,
      results: [],
    }
    // Liste en yeni once geldigi icin modelin ilk kaydi en yenisidir.
    if (!group.results.some((result) => result.model === run.model)) {
      group.results.push({
        id: run.id,
        model: run.model,
        findings: run.findingCount,
        seconds: run.latencyMs === null ? null : run.latencyMs / 1000,
      })
    }
    groups.set(key, group)
  }
  return [...groups.values()].filter((group) => group.results.length > 1)
}
