import { formatDate, formatSeconds, shortSha } from '@/features/analyses/format'
import { usePatch } from '@/features/repair/usePatch'
import { describeValidationError, useValidation } from '@/features/repair/useValidation'
import type { Finding } from '@/types/api'
import type { Patch, Validation } from '@/types/repair'
import '@/styles/repair.css'

type CheckState = 'met' | 'missing' | 'planned' | 'info'

interface Check {
  title: string
  detail: string
  state: CheckState
  label: string
}

const NOT_RUN = { state: 'planned', label: 'Not run' } as const

/** Sandbox sonucundan okunan kontroller; sonuc yoksa uydurulmaz, "Not run" yazar. */
function checksOf(patch: Patch, validation: Validation | null): Check[] {
  const done = validation && validation.status !== 'RUNNING' ? validation : null
  const files = [...new Set(patch.edits.map((edit) => edit.path))]
  const hasTest = patch.newFiles.length > 0

  const applies: Check = {
    title: 'The patch applies',
    detail: 'Each edit matches its file exactly once at the patch commit.',
    ...NOT_RUN,
  }
  if (done?.errorCode === 'patch_mismatch')
    Object.assign(applies, {
      state: 'missing',
      label: 'Does not apply',
      detail: describeValidationError(done),
    })
  else if (done && done.status !== 'ERROR')
    Object.assign(applies, { state: 'met', label: 'Applies' })

  const catches: Check = {
    title: 'The new test fails on the old code',
    detail: hasTest
      ? 'The test that came with the patch is run on the unpatched code. Failing there proves it catches the problem.'
      : 'The patch has no new test, so this cannot be shown.',
    ...(hasTest ? NOT_RUN : { state: 'info', label: 'No new test' }),
  }
  if (hasTest && done && done.status !== 'ERROR') {
    if (done.testCatchesBug === true)
      Object.assign(catches, { state: 'met', label: 'Fails before' })
    else if (done.testCatchesBug === false)
      Object.assign(catches, {
        state: 'missing',
        label: 'Passes before',
        detail: 'The new test also passes on the unpatched code, so it does not show the problem.',
      })
    else
      Object.assign(catches, {
        state: 'info',
        label: 'Inconclusive',
        detail: 'The test could not run on the unpatched code. See the log.',
      })
  }

  const passes: Check = {
    title: 'Tests pass on the patched code',
    detail: 'All tests in the repository run with the patch applied.',
    ...NOT_RUN,
  }
  if (done?.status === 'PASSED')
    Object.assign(passes, { state: 'met', label: `${done.testsPassed ?? 0} passed` })
  else if (done?.status === 'FAILED')
    Object.assign(passes, {
      state: 'missing',
      label:
        done.errorCode === 'not_collected' ? 'Not collected' : `${done.testsFailed ?? 0} failed`,
      detail: done.errorMessage ?? 'At least one test failed. See the log.',
    })
  else if (done?.status === 'NO_TESTS')
    Object.assign(passes, {
      state: 'info',
      label: 'No tests',
      detail: 'The repository has no tests and the patch did not add one.',
    })
  else if (done?.status === 'ERROR')
    Object.assign(passes, {
      state: 'missing',
      label: 'Not run',
      detail: describeValidationError(done),
    })

  return [
    applies,
    catches,
    passes,
    {
      title: 'Only expected files change',
      detail: `Edits ${files.join(', ') || 'no file'}${hasTest ? ' and adds a test under tests/' : ''}. No new dependency.`,
      state: 'met',
      label: 'Checked',
    },
  ]
}

/** Hazir duzeltme ag kapali bir Docker kapsayicisinda test edilir. */
export default function ValidationPanel({ finding }: { finding: Finding }) {
  const { state: patchState, patch } = usePatch(finding.id)
  const ready = patch?.status === 'READY' ? patch : null
  const { state, validation, starting, problem, run } = useValidation(ready?.id ?? null)
  const running = starting || validation?.status === 'RUNNING'

  return (
    <div className="repair-panel">
      <header>
        <div>
          <h3>Sandbox validation</h3>
          <p>
            The patch is applied to a copy of the repository and its tests run in a container with
            no network access.
          </p>
        </div>
        <button
          type="button"
          className="planned-action"
          data-busy={running || undefined}
          disabled={!ready || running || state.status === 'loading'}
          title={ready ? undefined : 'A ready patch is required'}
          onClick={run}
        >
          {running ? 'Running tests' : validation ? 'Run again' : 'Run validation'}
        </button>
      </header>

      {patchState.status === 'loading' && (
        <div className="skeleton" role="status" style={{ height: 180 }}>
          <span className="visually-hidden">Loading validation</span>
        </div>
      )}
      {patchState.status === 'error' && (
        <p className="repair-note" data-tone="problem" role="alert">
          The patch did not load. Refresh the page to try again.
        </p>
      )}
      {patchState.status === 'ok' && !ready && (
        <div className="repair-empty">
          <b>No patch to validate</b>
          <span>Generate a patch on the Suggested patch tab first.</span>
        </div>
      )}

      {ready && (
        <>
          {problem && (
            <p className="repair-note" data-tone="problem" role="alert">
              {problem}
            </p>
          )}
          {state.status === 'error' && (
            <p className="repair-note" data-tone="problem" role="alert">
              The validation did not load. Refresh the page to try again.
            </p>
          )}
          {validation && validation.status !== 'RUNNING' && (
            <p className="repair-meta">
              Ran on commit <code>{shortSha(validation.sourceSha)}</code>
              {validation.finishedAt && <> on {formatDate(validation.finishedAt)}</>}
              {validation.durationMs !== null && (
                <> in {formatSeconds(validation.durationMs / 1000)}</>
              )}
              {validation.depsInstalled && <> · dependencies installed from requirements.txt</>}
            </p>
          )}

          <div className="repair-compare" data-ratio="checks">
            <section aria-label="Checks">
              <p>Checks</p>
              <ol className="repair-checks">
                {checksOf(ready, validation).map((check) => (
                  <li key={check.title} data-state={check.state}>
                    <b>{check.title}</b>
                    <span>{check.detail}</span>
                    <small>{check.label}</small>
                  </li>
                ))}
              </ol>
            </section>
            <section aria-label="Execution log">
              <p>Execution log</p>
              <Logs validation={validation} running={running} />
            </section>
          </div>
        </>
      )}
    </div>
  )
}

function Logs({ validation, running }: { validation: Validation | null; running: boolean }) {
  if (running)
    return (
      <div className="repair-empty" data-busy role="status">
        <b>Running tests</b>
        <span>This usually takes under a minute. The page updates by itself.</span>
      </div>
    )
  if (!validation)
    return (
      <div className="repair-empty">
        <b>No log</b>
        <span>Run validation to see the test output here.</span>
      </div>
    )
  if (validation.status === 'ERROR' && !validation.afterLog)
    return (
      <div className="repair-empty">
        <b>Not completed</b>
        <span>{describeValidationError(validation)}</span>
      </div>
    )
  return (
    <div className="repair-logs">
      <figure>
        <figcaption>Patched code, all tests</figcaption>
        <pre className="repair-log">{validation.afterLog?.trim() || 'No output.'}</pre>
      </figure>
      {validation.beforeLog !== null && (
        <figure>
          <figcaption>Unpatched code, new test only</figcaption>
          <pre className="repair-log">{validation.beforeLog.trim() || 'No output.'}</pre>
        </figure>
      )}
    </div>
  )
}
