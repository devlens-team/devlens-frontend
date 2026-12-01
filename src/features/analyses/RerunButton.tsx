import { isAxiosError } from 'axios'
import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { rerunAnalysis } from '@/api/analysisApi'
import { RefreshIcon } from '@/components/icons'
import { useWorkspace } from '@/features/workspace/workspace'
import '@/styles/rerun.css'

/** Backend'in reddetme nedenleri, kullanicinin yapabilecegiyle birlikte. */
const PROBLEMS: Record<number, string> = {
  409: 'The latest commit is already being analysed.',
  422: 'This pull request has no changed files to analyse.',
  502: 'GitHub could not be read for this pull request. Check that the DevLens app is installed.',
  503: 'Too many analyses are waiting. Try again in a few minutes.',
}

function problemOf(error: unknown): string {
  const status = isAxiosError(error) ? error.response?.status : undefined
  return (status && PROBLEMS[status]) || 'The analysis did not start. Try again.'
}

/** PR'in guncel commit'ini yeniden analiz ettirir ve baslayan analizi acar. */
export default function RerunButton({ id, primary = false }: { id: string; primary?: boolean }) {
  const { refresh } = useWorkspace()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const noteId = useId()

  function start() {
    setBusy(true)
    setProblem(null)
    rerunAnalysis(id).then(
      (next) => {
        setBusy(false)
        refresh()
        navigate(`/app/analyses/${next}`)
      },
      (error: unknown) => {
        setBusy(false)
        setProblem(problemOf(error))
      },
    )
  }

  return (
    <div className="rerun">
      <button
        type="button"
        className="ds-btn"
        data-primary={primary || undefined}
        data-busy={busy || undefined}
        disabled={busy}
        aria-describedby={noteId}
        onClick={start}
      >
        <RefreshIcon />
        {busy ? 'Starting' : 'Run analysis again'}
      </button>
      <p id={noteId}>
        Analyses the latest commit. A comment is posted if that commit has none yet.
      </p>
      {problem && (
        <p className="rerun-problem" role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}
