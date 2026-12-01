import { useCallback, useState } from 'react'
import { scrollToScene } from '../useScene'
import PatchAct from './PatchAct'
import ReviewAct from './ReviewAct'
import ValidateAct from './ValidateAct'
import './story.css'

/** Urunun hedeflenen akisi. section: adimin anlatildigi sahne, at: sahne icindeki konumu. */
const STAGES = [
  { label: 'Pull request', section: 'review', at: 0.14 },
  { label: 'AI review', section: 'review', at: 0.45 },
  { label: 'Findings', section: 'review', at: 0.96 },
  { label: 'Patch', section: 'patch', at: 0.55 },
  { label: 'Sandbox', section: 'validate', at: 0.55 },
  { label: 'Your approval', section: 'validate', at: 0.9 },
  { label: 'Commit', section: 'validate', at: 0.98 },
]
/** Bu sirada ve sonrasindaki adimlar henuz calismiyor. */
const FIRST_PLANNED = 3

export default function Story() {
  const [stage, setStage] = useState(0)
  const onStage = useCallback((next: number) => setStage(next), [])

  return (
    <div className="lp lp-story">
      <header
        id="how-it-works"
        className="lp-story-intro"
        data-sky="0.45 0.75 1 0"
        aria-labelledby="story-title"
      >
        <h2 id="story-title">One pull request, followed all the way to the fix.</h2>
        <p>
          DevLens reviews pull requests today. Patching, sandbox testing and committing are the next
          part of the plan.
        </p>
      </header>

      <ReviewAct onStage={onStage} />
      <PatchAct onStage={onStage} />
      <ValidateAct onStage={onStage} />

      <nav className="lp-rail lp-glass" aria-label="How it works, step by step">
        <ol style={{ '--done': stage / (STAGES.length - 1) } as React.CSSProperties}>
          {STAGES.map((item, index) => (
            <li key={item.label} data-state={index < stage ? 'done' : undefined}>
              <button
                type="button"
                aria-current={index === stage ? 'step' : undefined}
                data-planned={index >= FIRST_PLANNED || undefined}
                onClick={() => scrollToScene(item.section, item.at)}
              >
                <span className="lp-rail-dot" aria-hidden="true" />
                <span className="lp-rail-label">{item.label}</span>
                {index >= FIRST_PLANNED && <span className="visually-hidden">, planned</span>}
              </button>
            </li>
          ))}
        </ol>
        <p className="lp-rail-legend" aria-hidden="true">
          <span className="lp-rail-dot" /> Available
          <span className="lp-rail-dot" data-planned /> Planned
        </p>
      </nav>
    </div>
  )
}
