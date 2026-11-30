import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import type { Changes } from '@/features/review-inspector/selection'

/** Birim cubugu en fazla bu kadar parca cizer; sayi her zaman yaninda yazilir. */
const UNITS = 14

/** Son sonuclardaki bulgular ve onem derecesi. Her satir inceleyiciyi o dereceye suzer. */
export default function SeverityPanel({
  overview,
  onInspect,
}: {
  overview: Overview
  onInspect: (changes: Changes) => void
}) {
  const { totals, severity, findings, details } = overview
  const reviewed = totals.pullRequests - totals.withoutResult
  const largest = Math.max(1, ...Object.values(severity))
  const scale = largest > UNITS ? UNITS / largest : 1

  return (
    <section className="tile tile-severity" aria-labelledby="tile-severity">
      <h2 id="tile-severity">Findings in latest reviews</h2>
      <p className="figure">
        {totals.latestFindings}
        <span>from {plural(reviewed, 'pull request')}</span>
      </p>

      <ul>
        {SEVERITIES.map((level) => (
          <li key={level}>
            <button
              type="button"
              data-severity={level}
              disabled={severity[level] === 0}
              onClick={() =>
                onInspect({
                  scope: 'latest',
                  severity: level,
                  category: null,
                  finding: null,
                  tab: null,
                })
              }
            >
              <span>{SEVERITY_LABEL[level]}</span>
              <i aria-hidden="true">
                {Array.from({ length: Math.ceil(severity[level] * scale) }, (_, index) => (
                  <b key={index} />
                ))}
              </i>
              <strong>{severity[level]}</strong>
            </button>
          </li>
        ))}
      </ul>

      <p className="tile-note">
        {findings.length < totals.latestFindings && !details.pending
          ? `Severity read for ${findings.length} of ${totals.latestFindings}. `
          : ''}
        {plural(totals.allFindings, 'finding')} across all completed runs, reruns included.
      </p>
    </section>
  )
}
