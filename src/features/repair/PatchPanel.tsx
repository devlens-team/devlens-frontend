import { useState } from 'react'
import { formatLines, formatSeconds, shortSha } from '@/features/analyses/format'
import CodeLine from '@/features/code/CodeLine'
import { evidenceLines } from '@/features/code/evidence'
import DiffView, { type DiffMode } from '@/features/repair/DiffView'
import { describePatchFailure, usePatch, type PatchState } from '@/features/repair/usePatch'
import type { Finding } from '@/types/api'
import type { Patch } from '@/types/repair'
import '@/styles/repair.css'

/** Sag tarafin bos durumu: neden duzeltme gosterilmedigi. */
function emptyText(state: PatchState, patch: Patch | null, starting: boolean): [string, string] {
  if (state.status === 'loading') return ['Loading', 'Checking for an earlier patch.']
  if (state.status === 'error') return ['The patch did not load', 'Refresh the page to try again.']
  if (starting || patch?.status === 'RUNNING') {
    return ['Generating a patch', 'This can take a couple of minutes. The page updates by itself.']
  }
  if (!patch)
    return ['No patch has been generated', 'Generate one to see the corrected lines here.']
  if (patch.status === 'NO_PATCH') {
    return ['No patch was proposed', patch.reason ?? 'The model gave no reason.']
  }
  return ['The patch could not be generated', describePatchFailure(patch.errorCode)]
}

/*
 * Onerilen yama: once/sonra karsilastirmasi. Yama yokken "once" tarafinda yalnizca gercek kanit
 * satirlari durur; "sonra" tarafi bos kalir. Ornek duzeltme gosterilmez.
 */
export default function PatchPanel({ finding }: { finding: Finding }) {
  const [mode, setMode] = useState<DiffMode>('split')
  const { state, patch, starting, problem, generate } = usePatch(finding.id)
  const ready = patch?.status === 'READY'
  const running = starting || patch?.status === 'RUNNING'
  const [emptyTitle, emptyDetail] = emptyText(state, patch, starting)

  return (
    <div className="repair-panel">
      <header>
        <div>
          <h3>Suggested patch</h3>
          <p>
            {ready && patch.explanation
              ? patch.explanation
              : 'A search-and-replace edit for this finding, checked against the reviewed code. A new test file may be added; files are never deleted or renamed.'}
          </p>
        </div>
        <button
          type="button"
          className="planned-action"
          data-busy={running || undefined}
          disabled={running || state.status !== 'ok'}
          onClick={generate}
        >
          {running ? 'Generating' : patch ? 'Generate again' : 'Generate patch'}
        </button>
      </header>

      {problem && (
        <p className="repair-note" data-tone="problem" role="alert">
          {problem}
        </p>
      )}
      {patch?.stale && patch.status === 'READY' && (
        <p className="repair-note" data-tone="warning">
          Written for commit <code>{shortSha(patch.sourceSha)}</code>. A newer commit of this pull
          request has been reviewed since, so the code may have changed. Generate it again before
          using it.
        </p>
      )}

      <div className="repair-switch" role="group" aria-label="Comparison layout">
        {(['split', 'unified'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            disabled={!ready}
            onClick={() => setMode(option)}
          >
            {option === 'split' ? 'Split' : 'Unified'}
          </button>
        ))}
      </div>

      {ready ? (
        <>
          {patch.edits.map((edit, index) => (
            <DiffView key={`${edit.path}-${index}`} edit={edit} mode={mode} />
          ))}
          {patch.newFiles.map((file) => (
            <DiffView
              key={file.path}
              edit={{ path: file.path, search: '', replace: file.content }}
              mode="unified"
            />
          ))}
          <p className="repair-meta">
            Commit <code>{shortSha(patch.sourceSha)}</code>
            {patch.model && <> · {patch.model}</>}
            {patch.latencyMs !== null && <> · {formatSeconds(patch.latencyMs / 1000)}</>}
            {' · '}Not applied to the pull request.
          </p>
        </>
      ) : (
        <div className="repair-compare">
          <section aria-label="Before">
            <p>
              Before <span>quoted evidence, {formatLines(finding.lineStart, finding.lineEnd)}</span>
            </p>
            <pre tabIndex={0} className="diff">
              {evidenceLines(finding.evidence).map((line, index) => (
                <span className="diff-row" data-kind="same" key={index}>
                  <CodeLine text={line} file={finding.file} />
                </span>
              ))}
            </pre>
          </section>
          <section aria-label="After">
            <p>After</p>
            <div className="repair-empty" role="status" data-busy={running || undefined}>
              <b>{emptyTitle}</b>
              <span>{emptyDetail}</span>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
