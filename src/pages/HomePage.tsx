import { useEffect, useState } from 'react'
import { ping } from '@/api/healthApi'
import type { PingResponse } from '@/types/api'

type Status = { state: 'loading' } | { state: 'ok'; data: PingResponse } | { state: 'error' }

export default function HomePage() {
  const [status, setStatus] = useState<Status>({ state: 'loading' })

  useEffect(() => {
    ping()
      .then((data) => setStatus({ state: 'ok', data }))
      .catch(() => setStatus({ state: 'error' }))
  }, [])

  return (
    <section>
      <h1>DevLens</h1>
      <p>LLM-based code review platform.</p>

      <div className="status-card">
        <strong>Backend: </strong>
        {status.state === 'loading' && <span>checking…</span>}
        {status.state === 'ok' && <span className="ok">{status.data.status}</span>}
        {status.state === 'error' && <span className="err">unreachable</span>}
      </div>
    </section>
  )
}
