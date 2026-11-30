import { CrossIcon } from '@/components/icons'
import { formatLines } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { categoryName, countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import type { InspectorParams, Selection } from '@/features/review-inspector/selection'

interface Props {
  params: InspectorParams
  selection: Selection
  pending: boolean
  failed: boolean
}

/** Secili kapsamin bulgulari: onem derecesi ve kategori suzgeci, bulgu secimi. */
export default function FindingList({ params, selection, pending, failed }: Props) {
  const { run, detail, pool, shown, current } = selection
  const counts = countBySeverity(pool.map((item) => item.finding))
  const reading = !params.across && run && !detail

  return (
    <div className="findings">
      <div className="inspector-switch" role="group" aria-label="Which findings to list">
        <button
          type="button"
          aria-pressed={!params.across}
          onClick={() => params.update({ scope: null, run: run?.id, finding: null })}
        >
          This run
        </button>
        <button
          type="button"
          aria-pressed={params.across}
          onClick={() => params.update({ scope: 'latest', finding: current?.finding.id })}
        >
          All latest
        </button>
      </div>

      {pool.length > 0 && (
        <div className="findings-filter" role="group" aria-label="Filter by severity">
          <button
            type="button"
            aria-pressed={params.severity === null}
            onClick={() => params.update({ severity: null })}
          >
            All {pool.length}
          </button>
          {SEVERITIES.filter((level) => counts[level] > 0 || params.severity === level).map(
            (level) => (
              <button
                key={level}
                type="button"
                data-severity={level}
                aria-pressed={params.severity === level}
                onClick={() =>
                  params.update({ severity: params.severity === level ? null : level })
                }
              >
                <SeverityMark severity={level} />
                {counts[level]}
                <span className="visually-hidden"> {SEVERITY_LABEL[level]}</span>
              </button>
            ),
          )}
        </div>
      )}
      {params.category && (
        <button
          type="button"
          className="findings-chip"
          onClick={() => params.update({ category: null })}
        >
          {categoryName(params.category)}
          <CrossIcon />
          <span className="visually-hidden">: remove category filter</span>
        </button>
      )}

      {shown.length > 0 ? (
        <ul key={`${run?.id}-${params.across}-${params.severity}-${params.category}`}>
          {shown.map(({ finding, run: owner }) => (
            <li key={finding.id}>
              <button
                type="button"
                className="finding-row"
                data-severity={finding.severity}
                aria-current={finding.id === current?.finding.id || undefined}
                onClick={() => params.update({ finding: finding.id, run: owner.id })}
              >
                <span className="finding-row-rank">
                  <SeverityMark severity={finding.severity} />
                  <b>{SEVERITY_LABEL[finding.severity]}</b>
                  <span>{categoryName(finding.category)}</span>
                  {params.across && <em>#{owner.prNumber}</em>}
                </span>
                <span className="finding-row-title">{finding.title}</span>
                <code>
                  {finding.file}, {formatLines(finding.lineStart, finding.lineEnd)}
                </code>
              </button>
            </li>
          ))}
        </ul>
      ) : reading && pending ? (
        <div className="findings-loading" role="status">
          <span className="visually-hidden">Loading findings</span>
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : (
        <p className="findings-empty">
          {reading && failed
            ? 'The findings of this run did not load. Refresh to try again.'
            : pool.length > 0 || params.category || params.severity
              ? 'No finding matches this filter.'
              : run?.status === 'FAILED'
                ? 'This run failed, so it has no findings.'
                : 'No findings were reported. This is not proof that the code is safe.'}
        </p>
      )}
    </div>
  )
}
