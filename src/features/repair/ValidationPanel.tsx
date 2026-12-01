import { CAPABILITIES } from '@/features/capabilities'
import PlannedAction from '@/features/repair/PlannedAction'
import '@/styles/repair.css'

/* Proje planindaki dogrulama adimlari (Hafta 10). Henuz sonuc yoktur ve uydurulmaz. */
const CHECKS = [
  ['The patch applies', 'The edit matches the file exactly once.'],
  ['A new test fails on the old code', 'This proves the test really catches the problem.'],
  ['The same test passes on the new code', 'This proves the change fixes it.'],
  ['Existing tests still pass', 'Nothing that worked before is broken.'],
  ['Only expected files change', 'No new dependency and nothing outside the change.'],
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
