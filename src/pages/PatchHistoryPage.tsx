import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listPatches } from '@/api/patchApi'
import { ChevronIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { diffLines } from '@/features/repair/diff'
import { describePatchFailure } from '@/features/repair/usePatch'
import { repoName, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useWhileRunning } from '@/hooks/useWhileRunning'
import type { Patch, PatchStatus } from '@/types/repair'
import '@/styles/patches.css'

type Loaded = { status: 'loading' } | { status: 'ok'; data: Patch[] } | { status: 'error' }

const STATUS_TEXT: Record<PatchStatus, string> = {
  RUNNING: 'Generating',
  READY: 'Ready',
  NO_PATCH: 'No patch',
  FAILED: 'Failed',
}

/** Uretilen duzeltmeler, en yeni once. Uretim surerken liste kendiliginden yenilenir. */
export default function PatchHistoryPage() {
  const { attempt } = useWorkspace()
  const [state, setState] = useState<Loaded>({ status: 'loading' })
  useDocumentTitle('Patch history')

  const load = useCallback((signal?: AbortSignal) => {
    listPatches(signal).then(
      (data) => {
        if (!signal?.aborted) setState({ status: 'ok', data })
      },
      () => {
        if (!signal?.aborted)
          setState((prev) => (prev.status === 'ok' ? prev : { status: 'error' }))
      },
    )
  }, [])

  // Ustteki Refresh dugmesi listeyi de yeniler.
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load, attempt])

  const patches = state.status === 'ok' ? state.data : []
  useWhileRunning(
    patches.some((patch) => patch.status === 'RUNNING'),
    () => load(),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">Repair</p>
          <h1>Patch history</h1>
          <p>Suggested fixes for findings, newest first. Patches are never applied by DevLens.</p>
        </div>
      </div>

      {state.status === 'loading' && (
        <div className="patch-list" role="status">
          <span className="visually-hidden">Loading patches</span>
          {[0, 1, 2].map((row) => (
            <div key={row} className="skeleton" style={{ height: 88 }} />
          ))}
        </div>
      )}
      {state.status === 'error' && (
        <div className="message message-error" role="alert">
          <h2>Patches did not load</h2>
          <p>Check that the backend is running, then reload the page.</p>
        </div>
      )}
      {state.status === 'ok' && patches.length === 0 && (
        <div className="message patch-empty">
          <h2>No patches yet</h2>
          <p>
            Open a finding in a review and choose <b>Suggest a patch</b>. Every patch you generate
            is listed here.
          </p>
          <Link to="/app/analyses">Go to reviews</Link>
        </div>
      )}
      {state.status === 'ok' && patches.length > 0 && (
        <>
          <Summary patches={patches} />
          <ul className="patch-list">
            {patches.map((patch) => (
              <li key={patch.id}>
                <PatchRow patch={patch} />
              </li>
            ))}
          </ul>
          <p className="footnote">
            {patches.length === 1
              ? 'One patch so far.'
              : `Showing the latest ${patches.length} patches.`}
          </p>
        </>
      )}
    </>
  )
}

function Summary({ patches }: { patches: Patch[] }) {
  const count = (status: PatchStatus) => patches.filter((patch) => patch.status === status).length
  const outdated = patches.filter((patch) => patch.status === 'READY' && patch.stale).length
  return (
    <dl className="patch-summary">
      <div>
        <dt>Ready</dt>
        <dd>{count('READY')}</dd>
      </div>
      <div>
        <dt>No patch</dt>
        <dd>{count('NO_PATCH')}</dd>
      </div>
      <div>
        <dt>Failed</dt>
        <dd>{count('FAILED')}</dd>
      </div>
      <div>
        <dt>Outdated</dt>
        <dd>{outdated}</dd>
      </div>
      <div>
        <dt>Posted to PR</dt>
        <dd>{patches.filter((patch) => patch.approvedAt).length}</dd>
      </div>
    </dl>
  )
}

function changeCount(patch: Patch): { added: number; removed: number } {
  let added = 0
  let removed = 0
  for (const edit of patch.edits) {
    for (const row of diffLines(edit.search, edit.replace)) {
      if (row.kind === 'added') added += 1
      if (row.kind === 'removed') removed += 1
    }
  }
  for (const file of patch.newFiles) added += diffLines('', file.content).length
  return { added, removed }
}

function PatchRow({ patch }: { patch: Patch }) {
  const href = `/app/analyses/${patch.analysisId}?finding=${patch.findingId}&tab=patch`
  const { added, removed } = changeCount(patch)
  let note: string | null = null
  if (patch.status === 'NO_PATCH') note = patch.reason
  else if (patch.status === 'FAILED') note = describePatchFailure(patch.errorCode)
  else if (patch.status === 'READY') note = patch.explanation

  return (
    <Link className="patch-row" to={href}>
      <span className="patch-state" data-status={patch.status}>
        {STATUS_TEXT[patch.status]}
      </span>
      <div className="patch-main">
        <p className="patch-title">
          <span className="patch-severity">
            <SeverityMark severity={patch.severity} />
            {SEVERITY_LABEL[patch.severity]}
          </span>
          <b>{patch.findingTitle}</b>
        </p>
        <p className="patch-where">
          {repoName(patch.repo)} #{patch.prNumber} · <code>{patch.file}</code> · commit{' '}
          <code>{shortSha(patch.sourceSha)}</code>
          {patch.stale && patch.status === 'READY' && <span className="patch-stale">Outdated</span>}
          {patch.approvedAt && <span className="patch-posted">Posted to PR</span>}
        </p>
        {note && <p className="patch-note">{note}</p>}
      </div>
      <div className="patch-side">
        {patch.status === 'READY' && (
          <span className="patch-lines">
            <b data-kind="added">+{added}</b> <b data-kind="removed">−{removed}</b>
          </span>
        )}
        <time dateTime={patch.createdAt}>{formatDate(patch.createdAt)}</time>
        <ChevronIcon />
      </div>
    </Link>
  )
}
