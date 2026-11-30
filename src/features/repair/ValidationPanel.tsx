import { CAPABILITIES } from '@/features/capabilities'
import PlannedAction from '@/features/repair/PlannedAction'
import '@/styles/repair.css'

/* Sozlesmede henuz sonuc bicimi yok; yalnizca yapilacak kontroller listelenir, sonuc uydurulmaz. */
const CHECKS = [
  ['Patch applies', 'Each search block matches the file exactly once.'],
  ['Syntax and static checks', 'The patched code parses and imports resolve.'],
  ['Tests', 'New and existing tests run in an isolated sandbox.'],
  ['Scope', 'No new dependency, network access or file outside the change.'],
]

export default function ValidationPanel({ onRun }: { onRun?: () => void }) {
  return (
    <div className="repair-panel">
      <header>
        <div>
          <h3>Sandbox validation</h3>
          <p>A suggested patch is tested in isolation before anyone can approve it.</p>
        </div>
        <PlannedAction label="Run validation" available={CAPABILITIES.validation} onClick={onRun} />
      </header>

      <div className="repair-compare" data-ratio="checks">
        <section aria-label="Checks">
          <p>Checks</p>
          <ol className="repair-checks">
            {CHECKS.map(([name, description]) => (
              <li key={name}>
                <b>{name}</b>
                <span>{description}</span>
                <small>Not run</small>
              </li>
            ))}
          </ol>
        </section>
        <section aria-label="Execution log">
          <p>Execution log</p>
          <div className="repair-empty">
            <b>No log</b>
            <span>Test output will appear here once sandbox validation exists.</span>
          </div>
        </section>
      </div>
    </div>
  )
}
