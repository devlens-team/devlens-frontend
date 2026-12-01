import { Link } from 'react-router-dom'
import { ChevronIcon, DownIcon, ExternalIcon, PreviewIcon, UpIcon } from '@/components/icons'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { RunState, RunTrace, SeverityMark } from '@/features/analyses/marks'
import { countBySeverity } from '@/features/analyses/metrics'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural, type PullRequestRuns } from '@/features/overview/model'
import type { Group, SortKey } from '@/features/reviews/filters'
import { githubRepoUrl, repoName } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary, Severity } from '@/types/api'

/** Dar sutun basliklari; tam adlar ekran okuyucuya verilir. */
const SHORT: Record<Severity, string> = {
  critical: 'Crit',
  high: 'High',
  medium: 'Med',
  low: 'Low',
}

interface Shared {
  previewId: string | null
  onPreview: (id: string) => void
  detailOf: (id: string) => AnalysisDetail | undefined
}

interface Props extends Shared {
  /** Verilirse satirlar pull request basliklari altinda toplanir. */
  groups: Group[] | null
  /** Duz gorunumde sirali analizler. */
  runs: AnalysisSummary[]
  all: AnalysisSummary[]
  sort: SortKey
  onSort: (sort: SortKey) => void
}

const isRerun = (run: AnalysisSummary, all: AnalysisSummary[]) =>
  all.some(
    (other) =>
      other.repo === run.repo &&
      other.prNumber === run.prNumber &&
      other.headSha === run.headSha &&
      other.createdAt < run.createdAt,
  )

/** Butun analizler tek tabloda: sutunlar PR gruplari arasinda hizali kalir. */
export default function RunTable({ groups, runs, all, sort, onSort, ...shared }: Props) {
  const flat = groups === null
  const columns = flat ? 8 : 7

  return (
    <div className="rv-scroll">
      <table className="rv-table" data-flat={flat || undefined}>
        <caption className="visually-hidden">
          Analysis runs{flat ? '' : ', grouped by pull request'}
        </caption>
        <thead>
          <tr>
            {flat && <th scope="col">Pull request</th>}
            <th scope="col">Commit</th>
            <th scope="col">Status</th>
            <th
              scope="col"
              className="rv-count"
              aria-sort={sort === 'findings' ? 'descending' : undefined}
            >
              <button type="button" onClick={() => onSort('findings')}>
                Findings
                {sort === 'findings' && <DownIcon />}
              </button>
            </th>
            <th scope="col" className="rv-severity">
              <span className="visually-hidden">Findings by severity</span>
              <span className="rv-matrix" aria-hidden="true">
                {SEVERITIES.map((level) => (
                  <span key={level}>{SHORT[level]}</span>
                ))}
              </span>
            </th>
            <th scope="col" className="rv-duration">
              Duration
            </th>
            <th
              scope="col"
              className="rv-time"
              aria-sort={
                sort === 'newest' ? 'descending' : sort === 'oldest' ? 'ascending' : undefined
              }
            >
              <button type="button" onClick={() => onSort(sort === 'newest' ? 'oldest' : 'newest')}>
                Reviewed
                {sort === 'newest' && <DownIcon />}
                {sort === 'oldest' && <UpIcon />}
              </button>
            </th>
            <th scope="col" className="rv-actions">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>

        {groups ? (
          groups.map(({ pullRequest, runs: matched }) => (
            <tbody key={pullRequest.key}>
              <tr className="rv-group">
                <th scope="rowgroup" colSpan={columns}>
                  <GroupHead pullRequest={pullRequest} matched={matched} />
                </th>
              </tr>
              {matched.map((run) => (
                <Row
                  key={run.id}
                  run={run}
                  rerun={isRerun(run, all)}
                  latest={pullRequest.latestCompleted?.id === run.id}
                  {...shared}
                />
              ))}
            </tbody>
          ))
        ) : (
          <tbody>
            {runs.map((run) => (
              <Row key={run.id} run={run} rerun={isRerun(run, all)} flat {...shared} />
            ))}
          </tbody>
        )}
      </table>
    </div>
  )
}

/** Grup basligi: hangi PR, analiz gecmisi ve son sonuc. */
function GroupHead({
  pullRequest,
  matched,
}: {
  pullRequest: PullRequestRuns
  matched: AnalysisSummary[]
}) {
  const repoUrl = githubRepoUrl(pullRequest.repo)
  const latest = pullRequest.latestCompleted

  return (
    <div className="rv-pr">
      <h2>
        <b>#{pullRequest.prNumber}</b>
        <span title={pullRequest.repo}>{repoName(pullRequest.repo)}</span>
      </h2>
      <div className="rv-history">
        <RunTrace
          runs={pullRequest.runs}
          linked
          matches={(run) => matched.some((item) => item.id === run.id)}
        />
        <span>{plural(pullRequest.runs.length, 'run')}</span>
      </div>
      <p>
        {latest === null ? (
          'No completed run'
        ) : (
          <>
            Latest result{' '}
            <strong data-clean={latest.findingCount === 0 || undefined}>
              {latest.findingCount === 0 ? 'clean' : plural(latest.findingCount, 'finding')}
            </strong>
          </>
        )}
        {pullRequest.newerRunFailed && <em>A newer run failed</em>}
      </p>
      {repoUrl && (
        <a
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
    </div>
  )
}

function Row({
  run,
  rerun,
  latest = false,
  flat = false,
  previewId,
  onPreview,
  detailOf,
}: Shared & { run: AnalysisSummary; rerun: boolean; latest?: boolean; flat?: boolean }) {
  const open = previewId === run.id
  const detail = detailOf(run.id)
  const counts = detail ? countBySeverity(detail.findings) : null
  // Suren ve basarisiz analizin gosterilecek bulgusu yoktur.
  const noResult = run.status !== 'COMPLETED'

  return (
    <tr data-status={run.status} data-selected={open || undefined}>
      {flat && (
        <td className="rv-pull">
          <b>#{run.prNumber}</b>
          <span title={run.repo}>{repoName(run.repo)}</span>
        </td>
      )}
      <td className="rv-commit">
        {/* Baglanti satirin tamamini kaplar (CSS); onizleme dugmesi ustunde kalir. */}
        <Link to={`/app/analyses/${run.id}`}>
          <code>{shortSha(run.headSha)}</code>
          <span className="visually-hidden">
            , open this run of {run.repo} pull request {run.prNumber}
          </span>
        </Link>
        {latest && <small data-latest>Latest result</small>}
        {rerun && <small>Rerun</small>}
      </td>
      <td className="rv-state">
        <RunState status={run.status} />
        {run.status === 'FAILED' && detail?.errorCode && <code>{detail.errorCode}</code>}
      </td>
      <td className="rv-count">
        {noResult ? (
          <span className="rv-none">
            –<span className="visually-hidden">no result</span>
          </span>
        ) : run.findingCount === 0 ? (
          <span className="rv-clean">Clean</span>
        ) : (
          <>
            <b>{run.findingCount}</b>
            <span className="visually-hidden">
              {run.findingCount === 1 ? ' finding' : ' findings'}
            </span>
          </>
        )}
      </td>
      <td className="rv-severity">
        {noResult || run.findingCount === 0 ? (
          <span className="rv-none">–</span>
        ) : !counts ? (
          <span className="rv-none" title="Open the preview to read severity">
            Not read
          </span>
        ) : (
          <span className="rv-matrix">
            {SEVERITIES.map((level) => (
              <span key={level} data-severity={level} data-zero={counts[level] === 0 || undefined}>
                <SeverityMark severity={level} />
                {counts[level]}
                <span className="visually-hidden"> {SEVERITY_LABEL[level]}</span>
              </span>
            ))}
          </span>
        )}
      </td>
      <td className="rv-duration">
        {detail?.latencyMs === null || detail?.latencyMs === undefined ? (
          <span className="rv-none">–</span>
        ) : (
          formatSeconds(detail.latencyMs / 1000)
        )}
      </td>
      <td className="rv-time">
        <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
      </td>
      <td className="rv-actions">
        <button
          type="button"
          data-preview={run.id}
          aria-pressed={open}
          aria-label={`Preview commit ${shortSha(run.headSha)}`}
          title={open ? 'Close preview' : 'Preview'}
          onClick={() => onPreview(run.id)}
        >
          <PreviewIcon />
        </button>
        <span aria-hidden="true">
          <ChevronIcon />
        </span>
      </td>
    </tr>
  )
}
