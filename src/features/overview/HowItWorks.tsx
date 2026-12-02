import { Link } from 'react-router-dom'
import { CrossIcon } from '@/components/icons'

interface Step {
  title: string
  text: string
  /** Henuz calismayan adim. */
  planned?: boolean
  to: string
  action: string
}

const STEPS: Step[] = [
  {
    title: 'Your pull request is reviewed',
    text: 'DevLens analyses it automatically when you open or update it.',
    to: '/app/analyses',
    action: 'See reviews',
  },
  {
    title: 'You see the problems',
    text: 'Security and logic findings, ranked from critical to low.',
    to: '/app?scope=latest#inspector',
    action: 'See findings',
  },
  {
    title: 'You understand why',
    text: 'The file, the line of code and an explanation for each one.',
    to: '/app#inspector',
    action: 'Read one',
  },
  {
    title: 'You get a suggested fix',
    text: 'Generate a fix for a finding and compare it with the current code.',
    to: '/app/patches',
    action: 'See patches',
  },
  {
    title: 'You verify and apply it',
    text: 'Tests run in a sandbox. Only what you approve reaches the pull request, as a suggestion.',
    planned: true,
    to: '/app/validation',
    action: 'Preview',
  },
]

/** Ilk kez gelen icin urunun bes adimi. Kapatilabilir; basliktaki dugmeyle yeniden acilir. */
export default function HowItWorks({ onClose }: { onClose: () => void }) {
  return (
    <section className="guide" id="guide" aria-labelledby="guide-title">
      <header>
        <div>
          <h2 id="guide-title">How DevLens works</h2>
          <p>From a pull request to a safe fix, in five steps.</p>
        </div>
        <button type="button" className="ds-btn" onClick={onClose}>
          <CrossIcon />
          Hide guide
        </button>
      </header>
      <ol>
        {STEPS.map((step, index) => (
          <li key={step.title} data-planned={step.planned || undefined}>
            <span aria-hidden="true">{index + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            <Link to={step.to}>
              {step.planned ? 'Planned: see what is coming' : step.action}
              <span className="visually-hidden">: {step.title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
