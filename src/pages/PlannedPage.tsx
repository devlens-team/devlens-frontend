import { Link } from 'react-router-dom'
import { PLANNED, type PlannedKey } from '@/features/shell/planned'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import '@/styles/planned.css'

/** Henuz calismayan ekran: ne gosterecegini ve ne beklendigini anlatir; veri uydurmaz. */
export default function PlannedPage({ screen }: { screen: PlannedKey }) {
  const { title, summary, shows, needs } = PLANNED[screen]
  useDocumentTitle(title)

  return (
    <div className="planned">
      <header>
        <h1>{title}</h1>
        <p>{summary}</p>
        <p className="planned-state">Not available yet. Nothing on this page is live.</p>
      </header>
      <div className="planned-columns">
        <section aria-labelledby="planned-shows">
          <h2 id="planned-shows">This screen will show</h2>
          <ul>
            {shows.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="planned-needs">
          <h2 id="planned-needs">It is waiting for</h2>
          <ul>
            {needs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="planned-back">
        Findings, code evidence and explanations work today in the{' '}
        <Link to="/app">review inspector</Link>.
      </p>
    </div>
  )
}
