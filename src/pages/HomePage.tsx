import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAnalyses } from '@/api/analysisApi'
import { ping } from '@/api/healthApi'
import { ChevronIcon } from '@/components/icons'
import LensDemo from '@/features/home/LensDemo'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'

type ServiceState = 'loading' | 'ok' | 'error'

const SERVICE_TEXT: Record<ServiceState, string> = {
  loading: 'Checking the service',
  ok: 'Service online',
  error: 'Service unreachable',
}

const STEPS = [
  ['You open a pull request', 'GitHub tells DevLens as soon as it is opened or updated.'],
  ['DevLens reads the diff', 'Only the changed files are sent for review.'],
  ['A language model reviews it', 'Findings without proof in the diff are thrown away.'],
  ['Comments land on the lines', 'Each finding appears on the pull request and here.'],
]

export default function HomePage() {
  const [service, setService] = useState<ServiceState>('loading')
  const analyses = useApiData(listAnalyses)
  useDocumentTitle('Code review')

  useEffect(() => {
    ping().then(
      () => setService('ok'),
      () => setService('error'),
    )
  }, [])

  return (
    <>
      <section className="hero">
        <div>
          <h1>See the bug before it ships</h1>
          <p className="hero-text">
            DevLens reviews every pull request for security holes and logic errors, then comments on
            the exact lines that cause them.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/analyses">
              View analyses
              <ChevronIcon />
            </Link>
            <span className="service-state" data-state={service} role="status">
              {SERVICE_TEXT[service]}
            </span>
          </div>
        </div>
        <LensDemo />
      </section>

      {analyses.status === 'ok' && analyses.data.length > 0 && <Stats analyses={analyses.data} />}

      <section className="section" aria-labelledby="flow-title">
        <h2 id="flow-title">From pull request to comment</h2>
        <ol className="flow">
          {STEPS.map(([title, text]) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

/** Liste ucu en fazla 50 kayit dondurur; rakamlar yalnizca onlari kapsar. */
function Stats({ analyses }: { analyses: AnalysisSummary[] }) {
  const completed = analyses.filter((analysis) => analysis.status === 'COMPLETED')
  const stats = [
    ['Findings reported', completed.reduce((sum, analysis) => sum + analysis.findingCount, 0)],
    ['Reviews completed', completed.length],
    ['Reviews failed', analyses.length - completed.length],
  ]

  return (
    <section className="section" aria-labelledby="stats-title">
      <h2 id="stats-title">Recent activity</h2>
      <p className="section-note">Based on the latest {analyses.length} analyses.</p>
      <dl className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
