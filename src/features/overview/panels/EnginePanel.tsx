import { formatSeconds } from '@/features/analyses/format'
import { CAPABILITIES } from '@/features/capabilities'
import type { Overview } from '@/features/overview/useOverview'

/** Analiz suresi ve model: olculen degerler; model secimi hazir olana kadar kapali. */
export default function EnginePanel({ overview }: { overview: Overview }) {
  const { timing, tokens, latest, details } = overview

  return (
    <section className="tile tile-engine" aria-labelledby="tile-engine">
      <h2 id="tile-engine">Analysis time and model</h2>

      {timing ? (
        <>
          <p className="figure">
            {formatSeconds(timing.median)}
            <span>
              median of {timing.runs} completed {timing.runs === 1 ? 'run' : 'runs'}
            </span>
          </p>
          {/* En hizli ile en yavas arasinda ortancanin yeri. */}
          <div className="range" aria-hidden="true">
            <i
              style={{
                left: `${((timing.median - timing.fastest) / (timing.slowest - timing.fastest || 1)) * 100}%`,
              }}
            />
          </div>
          <p className="range-ends">
            <span>fastest {formatSeconds(timing.fastest)}</span>
            <span>slowest {formatSeconds(timing.slowest)}</span>
          </p>
        </>
      ) : (
        <p className="tile-note">
          {details.pending ? 'Reading run details…' : 'No completed run to measure.'}
        </p>
      )}

      <label className="engine-model">
        <span>
          Model
          {!CAPABILITIES.modelSelection && <small>Selection planned</small>}
        </span>
        <select disabled={!CAPABILITIES.modelSelection} value="current" onChange={() => {}}>
          <option value="current">{latest?.model ?? latest?.provider ?? 'Not read yet'}</option>
        </select>
      </label>
      <dl>
        <div>
          <dt>Prompt</dt>
          <dd>{latest?.promptVersion ?? '–'}</dd>
        </div>
        <div>
          <dt>Median tokens in / out</dt>
          <dd>
            {tokens
              ? `${Math.round(tokens.input).toLocaleString('en-GB')} / ${Math.round(tokens.output).toLocaleString('en-GB')}`
              : '–'}
          </dd>
        </div>
      </dl>
    </section>
  )
}
