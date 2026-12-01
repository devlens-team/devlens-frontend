import { useEffect, useState, useSyncExternalStore } from 'react'
import { LogoMark } from '@/components/icons'
import { repoName } from '@/features/workspace/workspace'
import { STEPS, useData, type Step } from './data'
import Overview from './Overview'
import Review from './Review'
import { Icon } from './ui'

const NAV = ['Overview', 'Reviews', 'Repositories', 'Repairs', 'Experiments']

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

/** #/overview ya da #/review/<analiz>?finding=<id>&step=<adim> */
function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [path, query] = hash.replace(/^#\/?/, '').split('?')
  const [page, id] = path.split('/')
  const params = new URLSearchParams(query)
  return {
    runId: page === 'review' && id ? id : null,
    finding: params.get('finding'),
    step: STEPS.find((item) => item.key === params.get('step'))?.key ?? ('understand' as Step),
  }
}

export default function App() {
  const data = useData()
  const route = useRoute()
  const [repo, setRepo] = useState('')
  const [serif, setSerif] = useState(true)
  const [note, setNote] = useState('')
  const repos = data ? [...new Set(data.list.map((run) => run.repo))].sort() : []

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.runId])

  useEffect(() => {
    if (!note) return
    const timer = window.setTimeout(() => setNote(''), 3200)
    return () => window.clearTimeout(timer)
  }, [note])

  const outside = (name: string) => setNote(`${name} is not part of this prototype.`)

  return (
    <div className="fx" data-headline={serif ? 'serif' : 'sans'}>
      <header className="nav">
        <a className="brand" href="#/overview">
          <LogoMark />
          DevLens
        </a>
        <nav aria-label="Main">
          {NAV.map((name) => {
            const current = route.runId ? name === 'Reviews' : name === 'Overview'
            return name === 'Overview' ? (
              <a key={name} href="#/overview" aria-current={current ? 'page' : undefined}>
                {name}
              </a>
            ) : (
              <button
                key={name}
                type="button"
                aria-current={current ? 'page' : undefined}
                onClick={() => outside(name)}
              >
                {name}
              </button>
            )
          })}
        </nav>
        <div className="nav-tools">
          <label className="repo">
            <Icon name="repo" />
            <span className="sr">Repository</span>
            <select
              value={repo}
              onChange={(event) => {
                setRepo(event.target.value)
                window.location.hash = '#/overview'
              }}
            >
              <option value="">All repositories</option>
              {repos.map((name) => (
                <option key={name} value={name}>
                  {repoName(name)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="round"
            aria-label="Search reviews"
            onClick={() => outside('Search')}
          >
            <Icon name="search" />
          </button>
        </div>
      </header>
      <p className="toast" role="status">
        {note}
      </p>

      {!data ? (
        <div className="loading" role="status">
          <span className="sr">Loading reviews</span>
          <i />
          <i />
        </div>
      ) : route.runId ? (
        <Review data={data} runId={route.runId} findingId={route.finding} step={route.step} />
      ) : (
        <Overview key={repo} data={data} repo={repo} />
      )}

      {/* Urunun parcasi degildir: degerlendirme icin. */}
      <aside className="proto" aria-label="Prototype controls">
        <span>
          Prototype
          {data && <b>{data.source === 'live' ? 'Live data' : 'Saved data, 30 Nov'}</b>}
        </span>
        <button type="button" aria-pressed={serif} onClick={() => setSerif(!serif)}>
          Serif headline
        </button>
        <a href="/app">Current app</a>
      </aside>
    </div>
  )
}
