import { DownIcon, UpIcon } from '@/components/icons'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { CAPABILITIES } from '@/features/capabilities'
import CodeEvidence from '@/features/code/CodeEvidence'
import PlannedAction from '@/features/repair/PlannedAction'
import type { Finding } from '@/types/api'

interface Props {
  finding: Finding
  repo: string
  headSha: string
  position: number
  total: number
  onStep: (step: 1 | -1) => void
  /** Suggested patch sekmesini acar. */
  onPatch?: () => void
}

/** AI sozlesmesindeki kategoriden bulgunun turu. */
function kindOf(category: string): string {
  if (category === 'logic_error') return 'Logic'
  return category === 'other' ? 'Other' : 'Security'
}

/*
 * Secili bulgu: ne, nerede, neden. Metinler modelden gelir ve duz metin olarak basilir.
 * Backend yalnizca kanit satirlarini verir; tam dosya ya da diff gibi gosterilmez.
 */
export default function FindingStage({
  finding,
  repo,
  headSha,
  position,
  total,
  onStep,
  onPatch,
}: Props) {
  return (
    <article className="detail-finding" aria-labelledby="finding-title">
      <header className="detail-heading" data-severity={finding.severity}>
        <div>
          <p>
            {SEVERITY_LABEL[finding.severity]} · {kindOf(finding.category)}
          </p>
          <h2 id="finding-title">{categoryName(finding.category)}</h2>
        </div>
        {total > 1 && (
          <div className="detail-step">
            <span>
              {position + 1} of {total}
            </span>
            <button
              type="button"
              className="ds-btn"
              data-icon
              aria-label="Previous finding"
              disabled={position === 0}
              onClick={() => onStep(-1)}
            >
              <UpIcon />
            </button>
            <button
              type="button"
              className="ds-btn"
              data-icon
              aria-label="Next finding"
              disabled={position === total - 1}
              onClick={() => onStep(1)}
            >
              <DownIcon />
            </button>
          </div>
        )}
        {/* Metinler modelden gelir; dili backend belirler. */}
        <p className="detail-lede" lang="tr">
          {finding.title}
        </p>
      </header>

      <section className="detail-where" aria-labelledby="where-title">
        <h3 id="where-title">Where it is</h3>
        <CodeEvidence finding={finding} repo={repo} headSha={headSha} />
      </section>

      <section className="detail-explain" aria-labelledby="explain-title">
        <h3 id="explain-title">DevLens explanation</h3>
        <p lang="tr">{finding.explanation}</p>
      </section>

      <div className="detail-next repair-lead">
        <PlannedAction label="Suggest a patch" available={CAPABILITIES.patch} onClick={onPatch} />
        <p>Next step: a suggested fix for this finding, checked against the reviewed code.</p>
      </div>
    </article>
  )
}
