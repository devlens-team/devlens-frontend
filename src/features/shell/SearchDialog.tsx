import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { SearchIcon } from '@/components/icons'
import { formatDate, shortSha } from '@/features/analyses/format'
import { RunState } from '@/features/analyses/marks'
import { matchesQuery } from '@/features/reviews/filters'
import { repoName } from '@/features/workspace/workspace'
import type { AnalysisSummary } from '@/types/api'

const LIMIT = 8

/** Analiz listesinde PR numarasi, commit ve depo aramasi. Listede olmayan kayit aranamaz. */
export default function SearchDialog({
  runs,
  onClose,
}: {
  runs: AnalysisSummary[]
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const matches = runs.filter((run) => matchesQuery(run, query)).slice(0, LIMIT)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  function open(to: string) {
    onClose()
    navigate(to)
  }

  function onKeyDown(event: KeyboardEvent) {
    // Arama kutusunda Esc varsayilan olarak yalnizca metni siler; burada kutuyu kapatir.
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + matches.length) % Math.max(matches.length, 1))
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (matches[active]) open(`/app/analyses/${matches[active].id}`)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="search-dialog"
      aria-label="Search reviews"
      onClose={onClose}
      // Kutunun disina (perdeye) tiklamak kapatir.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="search-box">
        <label>
          <SearchIcon />
          <span className="visually-hidden">Search by title, author, repository or commit</span>
          <input
            type="search"
            autoFocus
            value={query}
            placeholder="Title, author, repository or commit"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={matches[active] ? `result-${matches[active].id}` : undefined}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
          />
          <kbd className="kbd">Esc</kbd>
        </label>
        <ul id="search-results" role="listbox" aria-label="Matching runs">
          {matches.map((run, index) => (
            <li
              key={run.id}
              id={`result-${run.id}`}
              role="option"
              aria-selected={index === active}
              onPointerMove={() => setActive(index)}
              onClick={() => open(`/app/analyses/${run.id}`)}
            >
              <b>
                {repoName(run.repo)} #{run.prNumber}
              </b>
              <code>{shortSha(run.headSha)}</code>
              <RunState status={run.status} />
              <time dateTime={run.createdAt}>{formatDate(run.createdAt)}</time>
              {run.prTitle && <span className="search-title">{run.prTitle}</span>}
            </li>
          ))}
        </ul>
        {matches.length === 0 && <p>No run in the list matches.</p>}
        <button
          type="button"
          className="search-all"
          onClick={() =>
            open(query ? `/app/analyses?q=${encodeURIComponent(query)}` : '/app/analyses')
          }
        >
          {query ? `Show every match for “${query}” in Reviews` : 'Browse all reviews'}
        </button>
      </div>
    </dialog>
  )
}
