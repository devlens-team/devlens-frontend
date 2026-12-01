import { CrossIcon } from '@/components/icons'
import { categoryName } from '@/features/analyses/metrics'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import type { InspectorParams, Selection } from '@/features/review-inspector/selection'

/** Once bu kadar bulgu secenegi yazilir. */
const FIRST = 6

/** Secili kapsamdaki bulgular arasinda gecis; suzgec varsa ne oldugu yazar. */
export default function FindingList({
  params,
  selection,
}: {
  params: InspectorParams
  selection: Selection
}) {
  const { shown, current, position } = selection
  const filter = params.severity
    ? SEVERITY_LABEL[params.severity].toLowerCase()
    : params.category
      ? categoryName(params.category)
      : null
  const filtered = params.across || filter !== null
  // secili bulgu ilk altinin disindaysa son secenegin yerine gecer
  const options =
    position >= FIRST ? [...shown.slice(0, FIRST - 1), shown[position]] : shown.slice(0, FIRST)

  if (!filtered && shown.length < 2) return null

  return (
    <div className="switcher">
      {filtered && (
        <p>
          Showing {filter ?? 'all'} findings{params.across && ' from every latest review'}
          <button
            type="button"
            onClick={() =>
              params.update({ scope: null, severity: null, category: null, finding: null })
            }
          >
            Clear
            <CrossIcon />
          </button>
        </p>
      )}
      {options.length > 0 && (
        <ul aria-label="Findings">
          {options.map(({ finding, run }) => (
            <li key={finding.id}>
              <button
                type="button"
                data-severity={finding.severity}
                aria-pressed={finding.id === current?.finding.id}
                title={`${SEVERITY_LABEL[finding.severity]}, line ${finding.lineStart}`}
                onClick={() => params.update({ finding: finding.id, run: run.id })}
              >
                <i aria-hidden="true" />
                <span className="visually-hidden">{SEVERITY_LABEL[finding.severity]}: </span>
                {categoryName(finding.category)}
                {params.across && <em>PR #{run.prNumber}</em>}
              </button>
            </li>
          ))}
          {shown.length > options.length && <li>+{shown.length - options.length} more</li>}
        </ul>
      )}
    </div>
  )
}
