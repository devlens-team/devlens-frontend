import { Link } from 'react-router-dom'
import { DownIcon } from '@/components/icons'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { compareModels, NO_MODEL, sameCommitRuns } from '@/features/experiments/compare'
import { useModelSetting } from '@/features/experiments/useModelSetting'
import { repoName, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AnalysisSummary } from '@/types/api'
import '@/styles/experiments.css'

const NONE: AnalysisSummary[] = []

/** Yeni incelemelerde kullanilacak model ve gecmis incelemelerin modele gore karsilastirmasi. */
export default function ExperimentsPage() {
  const { analyses } = useWorkspace()
  useDocumentTitle('Model experiments')
  const runs = analyses.status === 'ok' ? analyses.data : NONE

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">Research</p>
          <h1>Model experiments</h1>
          <p>
            Choose the model for new reviews, then compare how each model did on the changes DevLens
            has reviewed.
          </p>
        </div>
      </div>

      <ModelChoice />

      {analyses.status === 'loading' && (
        <div className="skeleton" role="status" style={{ height: 160 }}>
          <span className="visually-hidden">Loading reviews</span>
        </div>
      )}
      {analyses.status === 'error' && (
        <div className="message message-error" role="alert">
          <h2>Reviews did not load</h2>
          <p>Check that the backend is running, then reload the page.</p>
        </div>
      )}
      {analyses.status === 'ok' && runs.length === 0 && (
        <div className="message">
          <h2>No reviews yet</h2>
          <p>Results appear here once a pull request has been reviewed.</p>
        </div>
      )}
      {runs.length > 0 && (
        <>
          <ModelTable runs={runs} />
          <SameCommit runs={runs} />
          <p className="footnote">Based on the latest {runs.length} reviews.</p>
        </>
      )}
    </>
  )
}

function ModelChoice() {
  const { setting, saving, problem, choose } = useModelSetting()
  const unavailable = setting !== null && setting.error !== null
  const disabled = !setting || saving || unavailable || setting.options.length === 0

  let note = 'Applies to new reviews and patches. Earlier results keep the model they ran with.'
  if (!setting && !problem) note = 'Reading the model setting…'
  else if (unavailable)
    note = 'The AI service could not be reached, so the models cannot be listed.'
  else if (setting?.fake) note = 'The AI service runs in fake mode, so the choice has no effect.'

  return (
    <section className="xp-choice" aria-labelledby="xp-choice">
      <div>
        <h2 id="xp-choice">Model for new reviews</h2>
        <p>{note}</p>
        {setting?.updatedAt && (
          <p className="xp-changed">
            Changed by {setting.updatedBy ?? 'unknown'} on {formatDate(setting.updatedAt)}
          </p>
        )}
      </div>
      <div className="xp-select">
        <label htmlFor="xp-model">Model</label>
        <span className="xp-field">
          <select
            id="xp-model"
            value={setting?.selected ?? ''}
            disabled={disabled}
            aria-busy={saving || undefined}
            onChange={(event) => choose(event.target.value || null)}
          >
            <option value="">
              Default{setting?.defaultModel ? ` (${setting.defaultModel})` : ''}
            </option>
            {setting?.options.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
            {/* Secili model artik listede yoksa da gorunur kalir. */}
            {setting?.selected && !setting.options.includes(setting.selected) && (
              <option value={setting.selected}>{setting.selected}</option>
            )}
          </select>
          <DownIcon />
        </span>
        {saving && <span className="xp-status">Saving…</span>}
        {problem && (
          <p className="xp-problem" role="alert">
            {problem}
          </p>
        )}
      </div>
    </section>
  )
}

function ModelTable({ runs }: { runs: AnalysisSummary[] }) {
  const rows = compareModels(runs)
  return (
    <section className="xp-block" aria-labelledby="xp-models">
      <h2 id="xp-models">By model</h2>
      <div className="xp-scroll">
        <table className="xp-table">
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Reviews</th>
              <th scope="col">Failed</th>
              <th scope="col">Median time</th>
              <th scope="col">Median findings</th>
              <th scope="col">High or critical</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.model}>
                <th scope="row">
                  {row.model === NO_MODEL ? (
                    <span className="xp-none">Failed before a model answered</span>
                  ) : (
                    <code>{row.model}</code>
                  )}
                </th>
                <td>{row.runs}</td>
                <td>{row.failed}</td>
                <td>{row.medianSeconds === null ? '–' : formatSeconds(row.medianSeconds)}</td>
                <td>{row.medianFindings === null ? '–' : row.medianFindings}</td>
                <td>{row.serious}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function SameCommit({ runs }: { runs: AnalysisSummary[] }) {
  const groups = sameCommitRuns(runs)
  return (
    <section className="xp-block" aria-labelledby="xp-same">
      <h2 id="xp-same">Same commit, different models</h2>
      {groups.length === 0 ? (
        <p className="xp-empty">
          No commit has been reviewed by more than one model yet. Choose another model above, then
          run the review again from the pull request.
        </p>
      ) : (
        <ul className="xp-commits">
          {groups.map((group) => (
            <li key={group.key}>
              <p className="xp-commit">
                <b>
                  {repoName(group.repo)} #{group.prNumber}
                </b>
                <code>{shortSha(group.headSha)}</code>
              </p>
              <ul className="xp-results">
                {group.results.map((result) => (
                  <li key={result.id}>
                    <Link to={`/app/analyses/${result.id}`}>
                      <code>{result.model}</code>
                      <span>
                        {result.findings} {result.findings === 1 ? 'finding' : 'findings'}
                        {result.seconds !== null && ` · ${formatSeconds(result.seconds)}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
