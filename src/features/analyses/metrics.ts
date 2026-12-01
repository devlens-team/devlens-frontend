import { formatDate, shortSha } from '@/features/analyses/format'
import { SEVERITIES } from '@/features/analyses/severity'
import type { AnalysisSummary, Finding, Severity } from '@/types/api'

export function countBySeverity(findings: Finding[]): Record<Severity, number> {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 }
  for (const finding of findings) counts[finding.severity] += 1
  return counts
}

/** En ciddiden en hafife. */
export function bySeverity(findings: Finding[]): Finding[] {
  return findings.toSorted(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
  )
}

export function runLabel(run: AnalysisSummary): string {
  const result =
    run.status === 'RUNNING'
      ? 'running'
      : run.status === 'FAILED'
        ? 'failed'
        : run.findingCount === 0
          ? 'completed, no findings'
          : `completed, ${run.findingCount} ${run.findingCount === 1 ? 'finding' : 'findings'}`
  return `Commit ${shortSha(run.headSha)}, ${result}, ${formatDate(run.createdAt)}`
}

const CATEGORY_NAMES: Record<string, string> = {
  sql_injection: 'SQL injection',
  authz: 'Authorization',
}

/** AI sozlesmesindeki kategori kodunun okunur adi. */
export function categoryName(code: string): string {
  const name = CATEGORY_NAMES[code] ?? code.replaceAll('_', ' ')
  return name.charAt(0).toUpperCase() + name.slice(1)
}
