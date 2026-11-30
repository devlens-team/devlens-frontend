import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatLines } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { CAPABILITIES } from '@/features/capabilities'
import CodeEvidence from '@/features/code/CodeEvidence'
import PlannedAction from '@/features/repair/PlannedAction'
import Hint from '@/features/shell/Hint'
import type { AnalysisDetail, Finding } from '@/types/api'

/** Bu uzunlugu asan aciklama once kisaltilmis gosterilir. */
const SHORT = 190

/** Secili bulgu: kategori, kanit, aciklama ve sonraki adim. */
export default function FindingDetail({ finding, run }: { finding: Finding; run: AnalysisDetail }) {
  const [open, setOpen] = useState(false)
  const long = finding.explanation.length > SHORT

  return (
    <div className="finding-detail">
      <div className="finding-heading">
        <h4>{categoryName(finding.category)}</h4>
        <p>
          <SeverityMark severity={finding.severity} />
          <b>{SEVERITY_LABEL[finding.severity]}</b>
          <span>
            PR #{run.prNumber}, {formatLines(finding.lineStart, finding.lineEnd)}
          </span>
        </p>
      </div>

      <CodeEvidence finding={finding} repo={run.repo} headSha={run.headSha} />

      <section className="finding-explain" aria-labelledby="explain-title">
        <h5 id="explain-title">DevLens explanation</h5>
        {/* Metinler modelden gelir; dili backend belirler. */}
        <p className="finding-lede" lang="tr">
          {finding.title}
        </p>
        <p className="finding-why" lang="tr" data-clamped={(long && !open) || undefined}>
          {finding.explanation}
        </p>
        {long && (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Show less' : 'Read the full explanation'}
          </button>
        )}
      </section>

      <div className="finding-foot">
        <Link className="ds-btn" data-primary to={`/app/analyses/${run.id}?finding=${finding.id}`}>
          Inspect full finding
        </Link>
        <PlannedAction label="Generate patch" available={CAPABILITIES.patch} />
        <p className="finding-confidence">
          Model confidence <b>{Math.round(finding.confidence * 100)}%</b>
          <Hint about="confidence">
            The model's own estimate of this finding. It is not a measured accuracy.
          </Hint>
          <small>Self-reported, not measured accuracy</small>
        </p>
      </div>
    </div>
  )
}
