import { Link } from 'react-router-dom'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <section className="message">
      <h1>Page not found</h1>
      <p>This address does not match any page.</p>
      <p style={{ marginTop: 16 }}>
        <Link className="button button-quiet" to="/app">
          Go to the overview
        </Link>
      </p>
    </section>
  )
}
