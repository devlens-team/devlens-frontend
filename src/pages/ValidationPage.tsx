import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listValidations } from '@/api/validationApi'
import { ChevronIcon } from '@/components/icons'
import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import { describeValidationError } from '@/features/repair/useValidation'
import { repoName, useWorkspace } from '@/features/workspace/workspace'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useWhileRunning } from '@/hooks/useWhileRunning'
import type { Validation, ValidationStatus } from '@/types/repair'
import '@/styles/patches.css'

type Loaded = { status: 'loading' } | { status: 'ok'; data: Validation[] } | { status: 'error' }

const STATUS_TEXT: Record<ValidationStatus, string> = {
  RUNNING: 'Running',
  PASSED: 'Passed',
  FAILED: 'Failed',
  NO_TESTS: 'No tests',
  ERROR: 'Not completed',
}

/** Sandbox dogrulamalari, en yeni once. Testler calisirken liste kendiliginden yenilenir. */
export default function ValidationPage() {
  const { attempt } = useWorkspace()
  const [state, setState] = useState<Loaded>({ status: 'loading' })
  useDocumentTitle('Validation')

  const load = useCallback((signal?: AbortSignal) => {
    listValidations(signal).then(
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

  const runs = state.status === 'ok' ? state.data : []
  useWhileRunning(
    runs.some((run) => run.status === 'RUNNING'),
    () => load(),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">Repair</p>
          <h1>Validation</h1>
          <p>
            Suggested patches tested in a sandbox with no network access, newest first. A passing
            run does not apply anything; approval still decides.
          </p>
        </div>
      </div>

      {state.status === 'loading' && (
        <div className="patch-list" role="status">
          <span className="visually-hidden">Loading validations</span>
          {[0, 1, 2].map((row) => (
            <div key={row} className="skeleton" style={{ height: 88 }} />
          ))}
        </div>
      )}
      {state.status === 'error' && (
        <div className="message message-error" role="alert">
          <h2>Validations did not load</h2>
          <p>Check that the backend is running, then reload the page.</p>
        </div>
      )}
      {state.status === 'ok' && runs.length === 0 && (
        <div className="message patch-empty">
          <h2>No validation runs yet</h2>
          <p>
            Open a finding with a ready patch, go to the <b>Validation</b> tab and choose{' '}
            <b>Run validation</b>. Every run is listed here.
          </p>
          <Link to="/app/patches">Go to patches</Link>
        </div>
      )}
      {state.status === 'ok' && runs.length > 0 && (
        <>
          <Summary runs={runs} />
          <ul className="patch-list">
            {runs.map((run) => (
              <li key={run.id}>
                <ValidationRow run={run} />
              </li>
            ))}
          </ul>
          <p className="footnote">
            {runs.length === 1 ? 'One run so far.' : `Showing the latest ${runs.length} runs.`}
          </p>
        </>
      )}
    </>
  )
}

function Summary({ runs }: { runs: Validation[] }) {
  const count = (status: ValidationStatus) => runs.filter((run) => run.status === status).length
  return (
    <dl className="patch-summary">
      <div>
        <dt>Passed</dt>
        <dd>{count('PASSED')}</dd>
      </div>
      <div>
        <dt>Failed</dt>
        <dd>{count('FAILED')}</dd>
      </div>
      <div>
        <dt>No tests</dt>
        <dd>{count('NO_TESTS')}</dd>
      </div>
      <div>
        <dt>Not completed</dt>
        <dd>{count('ERROR')}</dd>
      </div>
      <div>
        <dt>Test catches the bug</dt>
        <dd>{runs.filter((run) => run.testCatchesBug === true).length}</dd>
      </div>
    </dl>
  )
}

function note(run: Validation): string | null {
  if (run.status === 'ERROR') return describeValidationError(run)
  if (run.status === 'FAILED') return run.errorMessage ?? 'At least one test failed with the patch.'
  if (run.status === 'NO_TESTS') return 'The repository has no tests and the patch did not add one.'
  if (run.status === 'PASSED')
    return run.testCatchesBug === true
      ? 'All tests pass, and the new test fails on the unpatched code.'
      : run.testCatchesBug === false
        ? 'All tests pass, but the new test also passes on the unpatched code.'
        : 'All tests pass with the patch.'
  return null
}

function ValidationRow({ run }: { run: Validation }) {
  const href = `/app/analyses/${run.analysisId}?finding=${run.findingId}&tab=validation`
  const text = note(run)
  const counted = run.testsPassed !== null && (run.status === 'PASSED' || run.status === 'FAILED')

  return (
    <Link className="patch-row" to={href}>
      <span className="patch-state" data-status={run.status}>
        {STATUS_TEXT[run.status]}
      </span>
      <div className="patch-main">
        <p className="patch-title">
          <span className="patch-severity">
            <SeverityMark severity={run.severity} />
            {SEVERITY_LABEL[run.severity]}
          </span>
          <b>{run.findingTitle}</b>
        </p>
        <p className="patch-where">
          {repoName(run.repo)} #{run.prNumber} · <code>{run.file}</code> · commit{' '}
          <code>{shortSha(run.sourceSha)}</code>
        </p>
        {text && <p className="patch-note">{text}</p>}
      </div>
      <div className="patch-side">
        {counted && (
          <span className="patch-lines">
            <b data-kind="added">{run.testsPassed} passed</b>{' '}
            <b data-kind="removed">{run.testsFailed ?? 0} failed</b>
          </span>
        )}
        {run.durationMs !== null && <span>{formatSeconds(run.durationMs / 1000)}</span>}
        <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
        <ChevronIcon />
      </div>
    </Link>
  )
}
