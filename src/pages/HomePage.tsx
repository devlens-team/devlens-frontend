import { useEffect, useState } from 'react'
import { listAnalyses } from '@/api/analysisApi'
import { ping } from '@/api/healthApi'
import LandingHero, { type ServiceState } from '@/features/landing/LandingHero'
import { useApiData } from '@/hooks/useApiData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'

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
      <LandingHero service={service} />

      {/* Alttaki bolumler henuz yeni tasarima tasinmadi. */}
      <div className="app-main">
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
      </div>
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
