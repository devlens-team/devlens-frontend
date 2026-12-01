import { useEffect, useState, type KeyboardEvent } from 'react'
import { describeFailure } from '@/features/analyses/failure'
import { formatDate, formatLines, formatSeconds, shortSha } from '@/features/analyses/format'
import { bySeverity, categoryName, countBySeverity } from '@/features/analyses/metrics'
import CodeLine from '@/features/code/CodeLine'
import { evidenceLines } from '@/features/code/evidence'
import { plural } from '@/features/overview/model'
import { githubRepoUrl } from '@/features/workspace/workspace'
import type { AnalysisDetail, AnalysisSummary, Finding } from '@/types/api'
import { FAILURE_TITLE, kindOf, runResult, siblingsOf, STEPS, type Data, type Step } from './data'
import Stage from './Stage'
import { Icon, SeverityName, Spectrum } from './ui'

interface Props {
  data: Data
  runId: string
  findingId: string | null
  step: Step
}

export default function Review({ data, runId, findingId, step }: Props) {
  const run = data.details.get(runId)
  if (!run) {
    return (
      <main className="review">
        <div className="pane outcome">
          <h1>This review did not open</h1>
          <p>It is not among the recent analysis runs.</p>
          <a className="button primary" href="#/overview">
            Back to Overview
          </a>
        </div>
      </main>
    )
  }
  return <Run key={run.id} data={data} run={run} findingId={findingId} step={step} />
}

function Run({ data, run, findingId, step }: Omit<Props, 'runId'> & { run: AnalysisDetail }) {
  const siblings = siblingsOf(data, run)
  const findings = bySeverity(run.findings)
  const selected = findings.find((item) => item.id === findingId) ?? findings[0]
  const position = selected ? findings.indexOf(selected) : -1
  const repoUrl = githubRepoUrl(run.repo)
  const reviewUrl = run.reviewUrl?.startsWith('https://github.com/') ? run.reviewUrl : null

  const go = (finding: string, next: Step = step) =>
    window.location.replace(`#/review/${run.id}?finding=${finding}&step=${next}`)

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if ((event.target as HTMLElement).closest('input, textarea, select')) return
      const by = event.key === 'j' ? 1 : event.key === 'k' ? -1 : 0
      const next = by ? findings[position + by] : undefined
      if (next) go(next.id)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return (
    <main className="review">
      <header className="pr-head">
        <div>
          <a className="back" href="#/overview">
            <Icon name="back" />
            Overview
          </a>
          <h1>Pull request #{run.prNumber}</h1>
          <p>
            <span>{run.repo}</span>
            <span data-status={run.status} className="run-status">
              {run.status === 'COMPLETED' ? 'Completed' : 'Failed'}
            </span>
            <span>{formatDate(run.createdAt)}</span>
          </p>
        </div>

        <nav className="runs" aria-label="Analysis runs of this pull request">
          <span>Runs</span>
          <ul>
            {siblings.toReversed().map((item) => (
              <li key={item.id}>
                <RunChip run={item} current={item.id === run.id} />
              </li>
            ))}
          </ul>
        </nav>

        <div className="links">
          {reviewUrl && (
            <a className="button" href={reviewUrl} target="_blank" rel="noreferrer">
              Review comment
              <Icon name="external" />
            </a>
          )}
          {repoUrl && (
            <a
              className="button"
              href={`${repoUrl}/pull/${run.prNumber}`}
              target="_blank"
              rel="noreferrer"
            >
              Pull request
              <Icon name="external" />
            </a>
          )}
        </div>
      </header>

      {!selected ? (
        <Outcome run={run} siblings={siblings} />
      ) : (
        <div className="workbench">
          <aside className="side">
            <section className="pane findings" aria-labelledby="findings-title">
              <h2 id="findings-title">
                {plural(findings.length, 'finding')}
                <span>J K</span>
              </h2>
              <Spectrum counts={countBySeverity(findings)} />
              <ol>
                {findings.map((finding) => (
                  <li key={finding.id}>
                    <button
                      type="button"
                      data-severity={finding.severity}
                      aria-pressed={finding.id === selected.id}
                      onClick={() => go(finding.id)}
                    >
                      <b>{categoryName(finding.category)}</b>
                      <SeverityName severity={finding.severity} />
                      <code>
                        {finding.file.slice(finding.file.lastIndexOf('/') + 1)}:{finding.lineStart}
                      </code>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
            <Details run={run} />
          </aside>

          <section className="focus" aria-label={categoryName(selected.category)}>
            <Path step={step} onStep={(next) => go(selected.id, next)} />
            <div id="step-panel" role="tabpanel" aria-labelledby={`step-${step}`} key={step}>
              {step === 'understand' && (
                <Understand
                  finding={selected}
                  run={run}
                  position={position}
                  total={findings.length}
                  onNext={() => go(selected.id, 'fix')}
                />
              )}
              {step === 'fix' && <Fix finding={selected} run={run} />}
              {step === 'verify' && <Verify finding={selected} />}
              {step === 'apply' && <Apply finding={selected} run={run} siblings={siblings} />}
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

function RunChip({ run, current }: { run: AnalysisSummary; current: boolean }) {
  return (
    <a
      href={`#/review/${run.id}`}
      aria-current={current ? 'page' : undefined}
      data-failed={run.status === 'FAILED' || undefined}
      title={formatDate(run.createdAt)}
    >
      <code>{shortSha(run.headSha)}</code>
      <span>{runResult(run)}</span>
    </a>
  )
}

/** Cozum yolu: sirali dort adim. Henuz calismayanlar gorunur ve "Planned" yazar. */
function Path({ step, onStep }: { step: Step; onStep: (step: Step) => void }) {
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    event.preventDefault()
    const index = STEPS.findIndex((item) => item.key === step)
    const next = STEPS[(index + by + STEPS.length) % STEPS.length]
    onStep(next.key)
    document.getElementById(`step-${next.key}`)?.focus()
  }

  return (
    <div className="path" role="tablist" aria-label="From finding to fix" onKeyDown={onKey}>
      {STEPS.map((item, index) => (
        <button
          key={item.key}
          id={`step-${item.key}`}
          type="button"
          role="tab"
          aria-selected={step === item.key}
          aria-controls="step-panel"
          tabIndex={step === item.key ? 0 : -1}
          onClick={() => onStep(item.key)}
        >
          <i aria-hidden="true">{index + 1}</i>
          <b>{item.label}</b>
          <span>
            {item.question}
            {index > 0 && <em>Planned</em>}
          </span>
        </button>
      ))}
    </div>
  )
}

function Understand({
  finding,
  run,
  position,
  total,
  onNext,
}: {
  finding: Finding
  run: AnalysisDetail
  position: number
  total: number
  onNext: () => void
}) {
  const confidence = Math.round(finding.confidence * 100)
  return (
    <>
      <Stage
        finding={finding}
        run={run}
        head={
          <header className="stage-head">
            <div>
              <h2>{categoryName(finding.category)}</h2>
              <p>
                <SeverityName severity={finding.severity} />
                <span>{kindOf(finding.category)}</span>
                <span>{formatLines(finding.lineStart, finding.lineEnd)}</span>
              </p>
            </div>
            <span>
              {position + 1} of {total}
            </span>
          </header>
        }
      />
      <section className="pane explain" aria-labelledby="explain-title">
        <div>
          <h3 id="explain-title">Why this is a problem</h3>
          {/* Metinler modelden gelir; dili backend belirler. */}
          <p className="explain-lede" lang="tr">
            {finding.title}
          </p>
          <p lang="tr">{finding.explanation}</p>
        </div>
        <div className="explain-side">
          <p>
            <strong>{confidence}%</strong>
            Model-reported confidence
          </p>
          <span className="meter" aria-hidden="true">
            {Array.from({ length: 24 }, (_, index) => (
              <i key={index} data-on={index < Math.round(finding.confidence * 24) || undefined} />
            ))}
          </span>
          <small>The model's own estimate, not a measured accuracy.</small>
          <button type="button" className="button primary" onClick={onNext}>
            See the fix step
            <Icon name="arrow" />
          </button>
        </div>
      </section>
    </>
  )
}

/** Yama yokken: gercek kod solda, sagda ne gelecegini anlatan bos cerceve. Ornek yama yoktur. */
function Fix({ finding, run }: { finding: Finding; run: AnalysisDetail }) {
  const [split, setSplit] = useState(true)
  const lines = evidenceLines(finding.evidence)
  return (
    <section className="pane step" aria-labelledby="fix-title">
      <header>
        <div>
          <h2 id="fix-title">Proposed change</h2>
          <p>
            A minimal edit for the finding on {formatLines(finding.lineStart, finding.lineEnd)},
            compared line by line before anything is tested.
          </p>
        </div>
        <div className="toggle" role="group" aria-label="Comparison layout">
          <button type="button" aria-pressed={split} onClick={() => setSplit(true)}>
            Split
          </button>
          <button type="button" aria-pressed={!split} onClick={() => setSplit(false)}>
            Unified
          </button>
        </div>
      </header>

      <div className="compare" data-split={split || undefined}>
        <figure>
          <figcaption>
            Current code <code>{shortSha(run.headSha)}</code>
          </figcaption>
          <pre>
            {lines.map((line, index) => (
              <span className="line" key={index}>
                <span aria-hidden="true">{finding.lineStart + index}</span>
                <CodeLine text={line.trim()} file={finding.file} />
              </span>
            ))}
          </pre>
        </figure>
        <figure className="void">
          <figcaption>Suggested code</figcaption>
          <div>
            <span aria-hidden="true">
              <i style={{ width: '62%' }} />
              <i style={{ width: '44%' }} />
            </span>
            <b>No patch yet</b>
            <p>Patch generation is planned. The corrected lines will appear here.</p>
          </div>
        </figure>
      </div>

      <footer>
        <button type="button" className="button planned" disabled>
          Generate patch
          <em>Planned</em>
        </button>
        <p>A patch belongs to one commit. If the pull request moves on, it is not applied.</p>
      </footer>
    </section>
  )
}

const CHECKS = [
  ['Patch applies', 'Each edit matches the file exactly once.'],
  ['Static checks', 'The code parses and imports resolve.'],
  ['Tests', 'New and existing tests run in an isolated sandbox.'],
  ['Scope', 'No new dependency or file outside the change.'],
]

function Verify({ finding }: { finding: Finding }) {
  return (
    <section className="pane step" aria-labelledby="verify-title">
      <header>
        <div>
          <h2 id="verify-title">Sandbox validation</h2>
          <p>A patch for {finding.file} is tested in isolation before anyone can approve it.</p>
        </div>
      </header>
      <ol className="checks">
        {CHECKS.map(([name, text]) => (
          <li key={name}>
            <i aria-hidden="true" />
            <b>{name}</b>
            <p>{text}</p>
            <small>Not run</small>
          </li>
        ))}
      </ol>
      <div className="log">
        <h3>Test output</h3>
        <p>Nothing has run. Results and logs will appear here.</p>
      </div>
      <footer>
        <button type="button" className="button planned" disabled>
          Run validation
          <em>Planned</em>
        </button>
      </footer>
    </section>
  )
}

function Apply({
  finding,
  run,
  siblings,
}: {
  finding: Finding
  run: AnalysisDetail
  siblings: AnalysisSummary[]
}) {
  const moved = siblings.some(
    (item) => item.createdAt > run.createdAt && item.headSha !== run.headSha,
  )
  const conditions = [
    ['A suggested patch', 'Not generated', false],
    ['Passing validation', 'Not run', false],
    [
      'Current source commit',
      moved ? 'A newer commit was analysed' : 'No newer commit has been analysed',
      !moved,
    ],
  ] as const

  return (
    <section className="pane step" aria-labelledby="apply-title">
      <header>
        <div>
          <h2 id="apply-title">Approval and commit</h2>
          <p>Nothing reaches the branch without a person reading and approving the patch.</p>
        </div>
      </header>
      <div className="apply">
        <ul aria-label="Conditions">
          {conditions.map(([name, state, met]) => (
            <li key={name} data-met={met || undefined}>
              <i aria-hidden="true" />
              <b>{name}</b>
              <span>{state}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div>
            <dt>Base commit</dt>
            <dd>{shortSha(run.headSha)}</dd>
          </div>
          <div>
            <dt>File</dt>
            <dd>{finding.file}</dd>
          </div>
          <div>
            <dt>Commit message</dt>
            <dd className="quiet">Written with the patch</dd>
          </div>
        </dl>
      </div>
      <footer>
        <button type="button" className="button planned" disabled>
          Approve patch
          <em>Planned</em>
        </button>
        <button type="button" className="button planned" disabled>
          Commit to branch
          <em>Planned</em>
        </button>
      </footer>
    </section>
  )
}

/** Teknik kunye istenince acilir. */
function Details({ run }: { run: AnalysisDetail }) {
  const number = (value: number | null) => value?.toLocaleString('en-GB') ?? '–'
  const facts = [
    ['Model', run.model ?? '–'],
    ['Provider', run.provider],
    ['Prompt', run.promptVersion],
    ['Duration', run.latencyMs === null ? '–' : formatSeconds(run.latencyMs / 1000)],
    ['Tokens in', number(run.inputTokens)],
    ['Tokens out', number(run.outputTokens)],
    ['Files skipped', String(run.skippedFiles.length)],
  ]
  return (
    <details className="pane details">
      <summary>
        Run details
        <Icon name="chevron" />
      </summary>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {run.skippedFiles.map((file) => (
        <p key={file.path}>
          <code>{file.path}</code> {file.reason.replaceAll('_', ' ')}
        </p>
      ))}
    </details>
  )
}

/** Bulgusu olmayan analiz: basarisiz ya da temiz. */
function Outcome({ run, siblings }: { run: AnalysisDetail; siblings: AnalysisSummary[] }) {
  const completed = siblings.find((item) => item.status === 'COMPLETED' && item.id !== run.id)
  const failed = run.status === 'FAILED'
  return (
    <div className="pane outcome">
      <h2>
        {failed
          ? ((run.errorCode && FAILURE_TITLE[run.errorCode]) ?? 'This run did not finish')
          : 'No findings in this run'}
      </h2>
      <p>
        {failed
          ? describeFailure(run.errorCode)
          : 'The model reported no security or logic problems. This is not proof that the code is safe.'}
      </p>
      {failed && run.errorMessage && (
        <p className="outcome-raw">
          <code>{run.errorCode}</code> <span lang="tr">{run.errorMessage}</span>
        </p>
      )}
      {completed && (
        <a className="button primary" href={`#/review/${completed.id}`}>
          Open the latest completed run
          <Icon name="arrow" />
        </a>
      )}
      <Details run={run} />
    </div>
  )
}
