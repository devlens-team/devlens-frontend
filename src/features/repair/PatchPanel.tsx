import { useState } from 'react'
import { formatLines } from '@/features/analyses/format'
import { CAPABILITIES } from '@/features/capabilities'
import CodeLine from '@/features/code/CodeLine'
import { evidenceLines } from '@/features/code/evidence'
import DiffView, { type DiffMode } from '@/features/repair/DiffView'
import PlannedAction from '@/features/repair/PlannedAction'
import type { Finding } from '@/types/api'
import type { Patch } from '@/types/repair'
import '@/styles/repair.css'

interface Props {
  finding: Finding
  /** Uc nokta hazir olunca verilir; simdilik hicbir ekran vermez. */
  patch?: Patch
  onGenerate?: () => void
}

/*
 * Onerilen yama: once/sonra karsilastirmasi. Yama yokken "once" tarafinda yalnizca gercek kanit
 * satirlari durur; "sonra" tarafi bos kalir. Ornek duzeltme gosterilmez.
 */
export default function PatchPanel({ finding, patch, onGenerate }: Props) {
  const [mode, setMode] = useState<DiffMode>('split')
  const ready = patch?.status === 'ok'

  return (
    <div className="repair-panel">
      <header>
        <div>
          <h3>Suggested patch</h3>
          <p>
            {patch
              ? patch.explanation
              : 'A search-and-replace edit for this finding, shown against the current code. A new test file may be added; files are never deleted or renamed.'}
          </p>
        </div>
        <PlannedAction label="Generate patch" available={CAPABILITIES.patch} onClick={onGenerate} />
      </header>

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
        patch.edits.map((edit, index) => (
          <DiffView key={`${edit.path}-${index}`} edit={edit} mode={mode} />
        ))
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
            <div className="repair-empty">
              <b>{patch ? 'No patch was proposed' : 'No patch has been generated'}</b>
              <span>
                {patch
                  ? (patch.reason ?? 'The model gave no reason.')
                  : 'Patch generation is planned. The corrected lines will appear here.'}
              </span>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
