/* Prototiplerin ortak kucuk parcalari. Gorunum her prototipin kendi stilinden gelir. */

import type { ReactNode } from 'react'
import { highlight } from '@/features/inspect/highlight'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { runLabel } from '@/features/analyses/metrics'
import { reviewHref } from '@/prototypes/shared/data'
import type { WorkspaceState, Workspace } from '@/prototypes/shared/data'
import type { AnalysisSummary, Finding, Severity } from '@/types/api'

export function Loaded({
  state,
  children,
}: {
  state: WorkspaceState
  children: (data: Workspace) => ReactNode
}) {
  if (state.status === 'loading') return <p className="state">Loading reviews…</p>
  if (state.status === 'error') {
    return <p className="state">The API could not be reached. Start the backend and reload.</p>
  }
  if (state.data.runs.length === 0) {
    return <p className="state">No reviews yet. Open a pull request to start the first one.</p>
  }
  return children(state.data)
}

const ICONS = {
  overview: 'M4 5.5h7v6H4zM13 5.5h7v3.5h-7zM13 12h7v6.5h-7zM4 14.5h7v4H4z',
  reviews: 'M5 6h14M5 12h14M5 18h9',
  repos: 'M12 3.5 20 8l-8 4.5L4 8zM4.5 12 12 16.2 19.5 12M4.5 16 12 20.2 19.5 16',
  patches: 'M9 4v16M15 4v16M4 9h16M4 15h16',
  validations: 'M12 3.5 19 6v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6zM8.8 12l2.3 2.3 4.3-4.6',
  commits: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M3 12h5.5M15.5 12H21',
  experiments:
    'M9.5 3.5h5M10.5 3.5v6L5 18.2A1.6 1.6 0 0 0 6.4 20.5h11.2a1.6 1.6 0 0 0 1.4-2.3L13.5 9.5v-6M8 14.5h8',
  policies: 'M5 7h9M18 7h1M5 17h3M12 17h7M16 5v4M10 15v4',
  audit: 'M12 7.5v5l3 2M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9',
  search: 'm20 20-4.3-4.3M10.8 17a6.2 6.2 0 1 0 0-12.4 6.2 6.2 0 0 0 0 12.4Z',
  external: 'M14 5h5v5M19 5l-8.5 8.5M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  file: 'M7 3.5h7l4 4v13H7zM14 3.5V8h4',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  cross: 'm7 7 10 10M17 7 7 17',
} as const

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

export function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span className="severity" data-severity={severity}>
      {SEVERITY_LABEL[severity]}
    </span>
  )
}

/** Kanit alintisi. Tam dosya ya da diff degildir; satir numarasi yalnizca aralik ortusurse yazilir. */
export function Evidence({ finding, limit }: { finding: Finding; limit?: number }) {
  const lines = finding.evidence.replace(/\n+$/, '').split('\n')
  const numbered = lines.length === finding.lineEnd - finding.lineStart + 1
  const shown = lines.slice(0, limit)
  return (
    <pre className="code" aria-label="Evidence quoted by the model">
      {shown.map((line, index) => (
        <code key={index} data-numbered={numbered || undefined}>
          {numbered && <i>{finding.lineStart + index}</i>}
          <span>
            {highlight(line, finding.file).map((token, at) => (
              <b key={at} data-token={token.kind}>
                {token.text}
              </b>
            ))}
          </span>
        </code>
      ))}
      {shown.length < lines.length && <small>{lines.length - shown.length} more lines</small>}
    </pre>
  )
}

/** Bir PR'in analizleri, eskiden yeniye: yuvarlak tamamlanan, kare basarisiz. */
export function Trace({ runs }: { runs: AnalysisSummary[] }) {
  return (
    <span className="trace">
      {runs.map((run) => (
        <a key={run.id} href={reviewHref(run.id)} data-status={run.status} title={runLabel(run)}>
          <span className="hidden">{runLabel(run)}</span>
        </a>
      ))}
    </span>
  )
}
