import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronIcon } from '@/components/icons'
import type { Overview } from '@/features/overview/useOverview'
import InspectorStage from '@/features/review-inspector/InspectorStage'
import RunList from '@/features/review-inspector/RunList'
import type { InspectorParams, Selection } from '@/features/review-inspector/selection'
import '@/styles/workbench.css'
import '@/styles/review-inspector.css'

interface Props {
  overview: Overview
  params: InspectorParams
  selection: Selection
}

/** Overview icindeki inceleme alani: analiz sec, bulgu sec, kaniti ve aciklamayi oku. */
export default function ReviewInspector({ overview, params, selection }: Props) {
  const { run, shown, position } = selection

  function step(by: 1 | -1) {
    const next = shown[position + by]
    if (next) params.update({ finding: next.finding.id, run: next.run.id })
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if ((event.target as HTMLElement).closest('input, textarea, select, dialog')) return
      if (event.key === 'j') step(1)
      if (event.key === 'k') step(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return (
    <section className="inspector" id="inspector" aria-labelledby="inspector-title">
      <header className="inspector-head">
        <h2 id="inspector-title" tabIndex={-1}>
          Review workspace
        </h2>
        <p className="inspector-keys">
          <kbd className="kbd">J</kbd> <kbd className="kbd">K</kbd> move between findings
        </p>
        {run && (
          <Link className="inspector-open" to={`/app/analyses/${run.id}`}>
            Open full review
            <ChevronIcon />
          </Link>
        )}
      </header>
      <div className="inspector-frame ds-panel">
        <RunList
          overview={overview}
          repo={params.repo}
          selectedId={run?.id}
          onSelect={(id) =>
            params.update({ run: id, finding: null, scope: null, severity: null, category: null })
          }
        />
        <InspectorStage
          params={params}
          selection={selection}
          pending={overview.details.pending}
          failed={run ? overview.details.failed(run.id) : false}
        />
      </div>
    </section>
  )
}
