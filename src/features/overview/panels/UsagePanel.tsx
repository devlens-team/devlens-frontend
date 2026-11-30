import { describeFailure } from '@/features/analyses/failure'
import { formatDate, shortSha } from '@/features/analyses/format'
import { CAPABILITIES } from '@/features/capabilities'
import type { Overview } from '@/features/overview/useOverview'

const count = (value: number) => Math.round(value).toLocaleString('en-GB')

/** Son analizin modeli ve token kullanimi. */
export default function UsagePanel({ overview }: { overview: Overview }) {
  const { latest, tokens } = overview

  return (
    <section className="data-block data-usage" aria-labelledby="data-usage">
      <h2 id="data-usage">Model and usage</h2>
      <dl>
        <div>
          <dt>Model</dt>
          <dd>{latest?.model ?? latest?.provider ?? '–'}</dd>
        </div>
        <div>
          <dt>Prompt version</dt>
          <dd>{latest?.promptVersion ?? '–'}</dd>
        </div>
        <div>
          <dt>Median tokens in</dt>
          <dd>{tokens ? count(tokens.input) : '–'}</dd>
        </div>
        <div>
          <dt>Median tokens out</dt>
          <dd>{tokens ? count(tokens.output) : '–'}</dd>
        </div>
        {!CAPABILITIES.modelSelection && (
          <div>
            <dt>Model selection</dt>
            <dd className="ds-tag">Planned</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

/** Son basarisiz analiz: ne oldu ve ne yapilmali. */
export function FailurePanel({
  overview,
  onSelect,
}: {
  overview: Overview
  onSelect: (id: string) => void
}) {
  const { lastFailed, details } = overview
  const failure = lastFailed ? details.get(lastFailed.id) : undefined

  return (
    <section className="data-block data-failure" aria-labelledby="data-failure">
      <h2 id="data-failure">Last failed run</h2>
      {lastFailed ? (
        <>
          <p className="data-run">
            <b>PR #{lastFailed.prNumber}</b>
            <code>{shortSha(lastFailed.headSha)}</code>
            <time dateTime={lastFailed.createdAt}>{formatDate(lastFailed.createdAt)}</time>
          </p>
          <p className="data-note">
            {failure ? describeFailure(failure.errorCode) : 'Reading the reason…'}
          </p>
          <button type="button" className="ds-btn" onClick={() => onSelect(lastFailed.id)}>
            Inspect run
          </button>
        </>
      ) : (
        <p className="data-note">No run in this list has failed.</p>
      )}
    </section>
  )
}
