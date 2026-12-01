import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import { plural } from '@/features/overview/model'
import type { Overview } from '@/features/overview/useOverview'
import Hint from '@/features/shell/Hint'
import { analysesHref } from '@/features/workspace/workspace'

/** Dort temel olcu tek kartta; her biri altinda sade bir cumleyle aciklanir. */
export default function MetricStrip({ overview }: { overview: Overview }) {
  const { totals, severity, timing, details, runs } = overview
  const rate = totals.finished ? Math.round((totals.completed / totals.finished) * 100) : null
  const present = SEVERITIES.filter((level) => severity[level] > 0)
  const repos = [...new Set(runs.map((run) => run.repo))]
  const failedHref = `${repos.length === 1 ? analysesHref(repos[0]) : '/app/analyses?'}&filter=failed`

  return (
    <section className="figures" aria-label="Key figures">
      <Figure
        label="Latest findings"
        about="latest findings"
        hint="Problems reported in the newest finished review of each pull request. It is not a live security status."
        value={totals.latestFindings}
        note={
          present.length > 0
            ? present
                .map((level) => `${severity[level]} ${SEVERITY_LABEL[level].toLowerCase()}`)
                .join(' · ')
            : totals.latestFindings > 0 && details.pending
              ? 'Reading severity…'
              : 'No problems reported'
        }
      />
      <Figure
        label="Pull requests / runs"
        about="pull requests and runs"
        hint="A run is one analysis. The same pull request can be analysed several times."
        value={
          <>
            {totals.pullRequests}
            <small> / {totals.runs}</small>
          </>
        }
        note={
          totals.failed > 0 ? (
            <Link to={failedHref}>{plural(totals.failed, 'failed run')}</Link>
          ) : (
            'No failed runs'
          )
        }
      />
      <Figure
        label="Completion rate"
        about="completion rate"
        hint="The share of runs that finished. It says nothing about whether the code is safe."
        value={
          rate === null ? (
            '–'
          ) : (
            <>
              {rate}
              <small>%</small>
            </>
          )
        }
        note={`${totals.completed} of ${totals.finished} completed`}
      />
      <Figure
        label="Median duration"
        about="duration"
        hint="Half of the finished runs were faster than this."
        value={
          timing ? (
            <>
              {timing.median < 1 ? '<1' : Math.round(timing.median)}
              <small>s</small>
            </>
          ) : (
            '–'
          )
        }
        note={timing ? 'Per completed run' : details.pending ? 'Reading…' : 'Not available'}
      />
    </section>
  )
}

function Figure({
  label,
  about,
  hint,
  value,
  note,
}: {
  label: string
  about: string
  hint: string
  value: ReactNode
  note: ReactNode
}) {
  return (
    <div className="figure">
      <h2>
        {label}
        <Hint about={about}>{hint}</Hint>
      </h2>
      <p className="figure-value">{value}</p>
      <p className="figure-note">{note}</p>
    </div>
  )
}
