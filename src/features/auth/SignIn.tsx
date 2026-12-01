import { Link } from 'react-router-dom'
import { LOGIN_URL } from '@/api/authApi'
import { LogoMark } from '@/components/icons'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

/** Backend'in giristen donuste adrese yazdigi neden. */
const PROBLEMS: Record<string, string> = {
  denied: 'This GitHub account is not allowed to use DevLens.',
  failed: 'Sign-in did not finish. Try again.',
}

export default function SignIn({ reason }: { reason: string | null }) {
  useDocumentTitle('Sign in')
  const problem = reason ? PROBLEMS[reason] : undefined

  return (
    <main className="shell gate">
      <div className="gate-card ds-panel">
        <LogoMark />
        <h1>Sign in to DevLens</h1>
        <p>Review results are visible to approved GitHub accounts only.</p>
        {problem && (
          <p className="gate-problem" role="alert">
            {problem}
          </p>
        )}
        <a className="ds-btn" data-primary href={LOGIN_URL}>
          Sign in with GitHub
        </a>
        <Link className="gate-back" to="/">
          Back to website
        </Link>
      </div>
    </main>
  )
}
