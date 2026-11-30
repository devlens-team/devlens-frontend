import type { Overview } from '@/features/overview/useOverview'
import type { Changes } from '@/features/review-inspector/selection'

const SHOWN = 5

/** Son sonuclardaki bulgularin kategorileri; her satir inceleyiciyi o kategoriye suzer. */
export default function CategoryPanel({
  overview,
  active,
  onInspect,
}: {
  overview: Overview
  active: string | null
  onInspect: (changes: Changes) => void
}) {
  const { categories, details } = overview
  const most = Math.max(1, ...categories.map((item) => item.count))
  const rest = categories.slice(SHOWN).reduce((sum, item) => sum + item.count, 0)

  return (
    <section className="more-categories" aria-labelledby="more-categories">
      <h3 id="more-categories">Findings by category</h3>
      <p className="more-sub">Latest completed reviews</p>
      {categories.length === 0 ? (
        <p className="more-sub">
          {details.pending ? 'Reading findings…' : 'No findings in the latest reviews.'}
        </p>
      ) : (
        <ul>
          {categories.slice(0, SHOWN).map((item) => (
            <li key={item.code}>
              <button
                type="button"
                aria-pressed={active === item.code}
                onClick={() =>
                  onInspect({
                    scope: 'latest',
                    category: item.code,
                    severity: null,
                    finding: null,
                    tab: null,
                  })
                }
              >
                <span>{item.name}</span>
                <strong>{item.count}</strong>
                <i aria-hidden="true" style={{ width: `${(item.count / most) * 100}%` }} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {rest > 0 && <p className="more-sub">{rest} more in other categories.</p>}
    </section>
  )
}
