import { Link } from 'react-router-dom'
import { PLANNED, type PlannedKey } from '@/features/shell/planned'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import '@/styles/planned.css'

/** Henuz calismayan ekran: sade bir bos durum. Veri ve calisan gibi gorunen oge yoktur. */
export default function PlannedPage({ screen }: { screen: PlannedKey }) {
  const { title, summary, empty, detail } = PLANNED[screen]
  useDocumentTitle(title)

  return (
    <div className="planned">
      <header>
        <h1>{title}</h1>
        <span>Planned</span>
        <p>{summary}</p>
      </header>
      <section aria-labelledby="planned-empty">
        <h2 id="planned-empty">{empty}</h2>
        <p>{detail}</p>
        <Link to="/app">Review findings in Overview</Link>
      </section>
    </div>
  )
}
