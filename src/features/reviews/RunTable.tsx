import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronIcon, ExternalIcon, PreviewIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState, RunTrace, SeverityMark } from '@/features/analyses/marks'
import { countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary } from '@/types/api'
import type { Group } from './filters'

interface Shared {
  previewId: string | null
  onPreview: (id: string) => void
  detailOf: (id: string) => AnalysisDetail | undefined
}

/** Onem derecesi yalnizca ayrintisi okunmus analizlerde bilinir. */
function Severity({ run, detail }: { run: AnalysisSummary; detail?: AnalysisDetail }) {
  if (run.status === 'FAILED' || run.findingCount === 0) {
    return <span className="cell-none">–</span>
  }
  if (!detail) {
    return (
      <span className="cell-none" title="Open the preview to read severity">
        Not read
      </span>
    )
  }
  const counts = countBySeverity(detail.findings)
  return (
    <span className="cell-severity">
      {SEVERITIES.filter((severity) => counts[severity] > 0).map((severity) => (
        <span key={severity} data-severity={severity} title={`${counts[severity]} ${severity}`}>
          <SeverityMark severity={severity} />
          {counts[severity]}
          <span className="visually-hidden"> {severity}</span>
        </span>
      ))}
    </span>
  )
}

function Cells({
  run,
  rerun,
  previewId,
  onPreview,
  detailOf,
  lead,
}: Shared & { run: AnalysisSummary; rerun: boolean; lead?: ReactNode }) {
  const open = previewId === run.id

  return (
    <>
      {lead}
      <td className="cell-commit">
        {/* Baglanti satirin tamamini kaplar (CSS); onizleme dugmesi ustunde kalir. */}
        <Link className="row-link" to={`/app/analyses/${run.id}`}>
          <code>{shortSha(run.headSha)}</code>
          <span className="visually-hidden">
            , open this run of {run.repo} pull request {run.prNumber}
          </span>
        </Link>
        {rerun && <small>rerun</small>}
      </td>
      <td className="cell-state">
        <RunState status={run.status} />
      </td>
      <td className="cell-count">
        {run.status === 'FAILED' ? (
          <span className="cell-none">
            –<span className="visually-hidden">no result</span>
          </span>
        ) : run.findingCount === 0 ? (
          <span className="cell-clean">Clean</span>
        ) : (
          <>
            <b>{run.findingCount}</b>
            <span className="visually-hidden">
              {run.findingCount === 1 ? ' finding' : ' findings'}
            </span>
          </>
        )}
      </td>
      <td className="cell-severities">
        <Severity run={run} detail={detailOf(run.id)} />
      </td>
      <td className="cell-time">
        <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
      </td>
      <td className="cell-actions">
        <button
          type="button"
          className="row-preview"
          data-preview={run.id}
          aria-pressed={open}
          aria-label={`${open ? 'Close' : 'Open'} preview of commit ${shortSha(run.headSha)}`}
          onClick={() => onPreview(run.id)}
        >
          <PreviewIcon />
        </button>
        <span className="row-chevron" aria-hidden="true">
          <ChevronIcon />
        </span>
      </td>
    </>
  )
}

const isRerun = (run: AnalysisSummary, all: AnalysisSummary[]) =>
  all.some((other) => other.headSha === run.headSha && other.createdAt < run.createdAt)

const HEADINGS = ['Run', 'Findings', 'Severity', 'Reviewed']

/** PR'a gore: her pull request bir akis basligi, altinda analizleri. */
export function GroupedRuns({ groups, ...shared }: Shared & { groups: Group[] }) {
  return (
    <div className="ledger">
      {groups.map(({ pullRequest, runs }, index) => {
        const repoUrl = githubRepoUrl(pullRequest.repo)
        const counted = pullRequest.latestCompleted
        const detail = counted ? shared.detailOf(counted.id) : undefined
        const headingId = `pr-${index}`
        return (
          <section
            className="pr surface"
            key={pullRequest.key}
            aria-labelledby={headingId}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <header className="pr-head">
              <h2 id={headingId}>
                <span className="pr-number">#{pullRequest.prNumber}</span>
                <span className="pr-repo">{pullRequest.repo}</span>
              </h2>
              <div className="pr-trace">
                <RunTrace
                  runs={pullRequest.runs}
                  linked
                  matches={(run) => runs.some((item) => item.id === run.id)}
                />
                <span>{plural(pullRequest.runs.length, 'analysis run')}</span>
              </div>
              <div className="pr-result">
                {counted === null ? (
                  <span className="cell-none">No completed run</span>
                ) : (
                  <>
                    <b data-clean={counted.findingCount === 0 || undefined}>
                      {counted.findingCount}
                    </b>
                    <span>
                      {counted.findingCount === 1 ? 'finding' : 'findings'} in latest completed run
                      {pullRequest.newerRunFailed && <em>A newer run failed</em>}
                    </span>
                    {detail && <Severity run={counted} detail={detail} />}
                  </>
                )}
              </div>
              {repoUrl && (
                <a
                  className="action"
                  data-quiet
                  data-icon
                  href={`${repoUrl}/pull/${pullRequest.prNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Open pull request on GitHub"
                >
                  <ExternalIcon />
                  <span className="visually-hidden">
                    Open pull request {pullRequest.prNumber} on GitHub in a new tab
                  </span>
                </a>
              )}
            </header>
            <table className="runs">
              <thead className="visually-hidden">
                <tr>
                  <th scope="col">Commit</th>
                  {HEADINGS.map((heading) => (
                    <th scope="col" key={heading}>
                      {heading}
                    </th>
                  ))}
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr
                    key={run.id}
                    data-status={run.status}
                    data-selected={shared.previewId === run.id || undefined}
                    data-counted={counted?.id === run.id || undefined}
                  >
                    <Cells run={run} rerun={isRerun(run, pullRequest.runs)} {...shared} />
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      })}
    </div>
  )
}

/** Butun analizler tek zaman sirasinda. */
export function FlatRuns({
  runs,
  all,
  ...shared
}: Shared & { runs: AnalysisSummary[]; all: AnalysisSummary[] }) {
  return (
    <div className="surface flat">
      <table className="runs">
        <thead>
          <tr>
            <th scope="col">Pull request</th>
            <th scope="col">Commit</th>
            {HEADINGS.map((heading) => (
              <th scope="col" key={heading}>
                {heading}
              </th>
            ))}
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr
              key={run.id}
              data-status={run.status}
              data-selected={shared.previewId === run.id || undefined}
            >
              <Cells
                run={run}
                rerun={isRerun(
                  run,
                  all.filter((other) => other.repo === run.repo && other.prNumber === run.prNumber),
                )}
                {...shared}
                lead={
                  <td className="cell-pr">
                    <b>#{run.prNumber}</b>
                    <span>{run.repo}</span>
                  </td>
                }
              />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
