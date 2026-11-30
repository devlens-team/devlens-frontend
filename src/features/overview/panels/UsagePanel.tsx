import { describeFailure } from '@/features/analyses/failure'
import { shortSha } from '@/features/analyses/format'
import { CAPABILITIES } from '@/features/capabilities'
import type { Overview } from '@/features/overview/useOverview'

/** Model, kullanim ve son basarisizlik: ikincil bilgiler tek sutunda. */
export default function UsagePanel({
  overview,
  onSelect,
}: {
  overview: Overview
  onSelect: (id: string) => void
}) {
  const { latest, tokens, lastFailed, details } = overview
  const failure = lastFailed ? details.get(lastFailed.id) : undefined

  return (
    <section className="more-usage" aria-labelledby="more-usage">
      <h3 id="more-usage">Model and usage</h3>
      <dl>
        <div>
          <dt>Model</dt>
          <dd>{latest?.model ?? latest?.provider ?? '–'}</dd>
        </div>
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
      {!CAPABILITIES.modelSelection && (
        <p className="more-planned">
          Choosing a model <span className="ds-tag">Planned</span>
        </p>
      )}

      {lastFailed && (
        <div className="more-failure">
          <h4>
            Last failed run: #{lastFailed.prNumber} <code>{shortSha(lastFailed.headSha)}</code>
          </h4>
          <p>{failure ? describeFailure(failure.errorCode) : 'Reading the reason…'}</p>
          <button type="button" className="ds-btn" onClick={() => onSelect(lastFailed.id)}>
            Inspect run
          </button>
        </div>
      )}
    </section>
  )
}
