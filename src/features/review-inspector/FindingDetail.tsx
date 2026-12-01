import { formatLines } from '@/features/analyses/format'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import CodeEvidence from '@/features/code/CodeEvidence'
import type { AnalysisDetail, Finding } from '@/types/api'

/** Secili bulgunun kisa hali: ne, nerede, kanit ve tek cumlelik neden. */
export default function FindingDetail({ finding, run }: { finding: Finding; run: AnalysisDetail }) {
  const lines = formatLines(finding.lineStart, finding.lineEnd)

  return (
    <div className="finding-detail">
      <div className="finding-heading" data-severity={finding.severity}>
        <h4>{categoryName(finding.category)}</h4>
        <p>
          {SEVERITY_LABEL[finding.severity]} · {lines.charAt(0).toUpperCase() + lines.slice(1)}
        </p>
      </div>

      <CodeEvidence finding={finding} repo={run.repo} headSha={run.headSha} />

      {/* Metin modelden gelir; dili backend belirler. */}
      <p className="finding-why" lang="tr">
        {finding.title}
      </p>
    </div>
  )
}
