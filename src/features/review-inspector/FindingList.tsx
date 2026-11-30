import { useState } from 'react'
import { CrossIcon } from '@/components/icons'
import { SeverityMark } from '@/features/analyses/marks'
import { categoryName, countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import FindingRow from '@/features/review-inspector/FindingRow'
import type { InspectorParams, Selection } from '@/features/review-inspector/selection'

/** Once bu kadar bulgu listelenir. */
const FIRST = 5

interface Props {
  params: InspectorParams
  selection: Selection
  pending: boolean
  failed: boolean
}

/** Secili kapsamin bulgulari: kapsam, onem derecesi ve kategori suzgeci, bulgu secimi. */
export default function FindingList({ params, selection, pending, failed }: Props) {
  const { run, detail, pool, shown, current, position } = selection
  const counts = countBySeverity(pool.map((item) => item.finding))
  const reading = !params.across && run && !detail
  const [all, setAll] = useState(false)
  const visible = all ? shown : shown.slice(0, Math.max(FIRST, position + 1))

  return (
    <div className="findings">
      <header className="rw-bar">
        <h3>
          Findings <span>{reading ? '' : pool.length}</span>
        </h3>
        <select
          className="findings-scope"
          aria-label="Which findings to list"
          value={params.across ? 'latest' : 'run'}
          onChange={(event) =>
            params.update(
              event.target.value === 'latest'
                ? { scope: 'latest', finding: current?.finding.id }
                : { scope: null, run: run?.id, finding: null },
            )
          }
        >
          <option value="run">This review</option>
          <option value="latest">All latest reviews</option>
        </select>
      </header>

      {pool.length > 1 && (
        <div className="findings-filter" role="group" aria-label="Filter by severity">
          <button
            type="button"
            aria-pressed={params.severity === null}
            onClick={() => params.update({ severity: null })}
          >
            All
          </button>
          {SEVERITIES.filter((level) => counts[level] > 0 || params.severity === level).map(
            (level) => (
              <button
                key={level}
                type="button"
                data-severity={level}
                title={SEVERITY_LABEL[level]}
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
        <>
          <ul key={`${run?.id}-${params.across}-${params.severity}-${params.category}`}>
            {visible.map(({ finding, run: owner }) => (
              <li key={finding.id}>
                <FindingRow
                  finding={finding}
                  current={finding.id === current?.finding.id}
                  prNumber={params.across ? owner.prNumber : undefined}
                  onSelect={() => params.update({ finding: finding.id, run: owner.id })}
                />
              </li>
            ))}
          </ul>
          {shown.length > visible.length && (
            <button type="button" className="runs-more" onClick={() => setAll(true)}>
              Show all {shown.length} findings
            </button>
          )}
        </>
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
                : 'No findings were reported.'}
        </p>
      )}
    </div>
  )
}
