import CodeLine from '@/features/code/CodeLine'
import { diffLines, pairRows, type DiffRow } from '@/features/repair/diff'
import type { PatchEdit } from '@/types/repair'

export type DiffMode = 'split' | 'unified'

const SIGN = { same: ' ', removed: '−', added: '+' }
const SPOKEN = { same: '', removed: 'removed: ', added: 'added: ' }

function Row({ row, file }: { row: DiffRow | null; file: string }) {
  if (!row) return <span className="diff-row" data-kind="empty" aria-hidden="true" />
  return (
    <span className="diff-row" data-kind={row.kind}>
      <span className="diff-sign" aria-hidden="true">
        {SIGN[row.kind]}
      </span>
      <span className="visually-hidden">{SPOKEN[row.kind]}</span>
      <CodeLine text={row.text} file={file} />
    </span>
  )
}

/** Bir yama duzenlemesinin yan yana ya da birlesik gorunumu. */
export default function DiffView({ edit, mode }: { edit: PatchEdit; mode: DiffMode }) {
  const rows = diffLines(edit.search, edit.replace)
  const added = rows.filter((row) => row.kind === 'added').length
  const removed = rows.filter((row) => row.kind === 'removed').length
  const pairs = mode === 'split' ? pairRows(rows) : []

  return (
    <figure className="diff" data-mode={mode}>
      <figcaption>
        <code>{edit.path}</code>
        <span>
          <b data-kind="added">+{added}</b> <b data-kind="removed">−{removed}</b>
        </span>
      </figcaption>
      {mode === 'unified' ? (
        <pre tabIndex={0} role="group" aria-label={`Changes in ${edit.path}`}>
          {rows.map((row, index) => (
            <Row key={index} row={row} file={edit.path} />
          ))}
        </pre>
      ) : (
        <div className="diff-split">
          {([0, 1] as const).map((side) => (
            <div key={side}>
              <p>{side === 0 ? 'Before' : 'After'}</p>
              <pre
                tabIndex={0}
                role="group"
                aria-label={`${side === 0 ? 'Before' : 'After'}, ${edit.path}`}
              >
                {pairs.map((pair, index) => (
                  <Row key={index} row={pair[side]} file={edit.path} />
                ))}
              </pre>
            </div>
          ))}
        </div>
      )}
    </figure>
  )
}
