import { useEffect, useState } from 'react'
import { ping } from '@/api/healthApi'
import AtmosphereCanvas from '@/features/landing/AtmosphereCanvas'
import Finale from '@/features/landing/Finale'
import LandingHero, { type ServiceState } from '@/features/landing/LandingHero'
import Security from '@/features/landing/Security'
import Story from '@/features/landing/story/Story'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function HomePage() {
  const [service, setService] = useState<ServiceState>('loading')
  const [paused, setPaused] = useState(false)
  const toggleMotion = () => setPaused((value) => !value)
  useDocumentTitle('Code review')

  useEffect(() => {
    ping().then(
      () => setService('ok'),
      () => setService('error'),
    )
  }, [])

  return (
    <div className="lp-page">
      <LandingHero service={service} paused={paused} onToggleMotion={toggleMotion} />
      <div className="lp-after">
        <AtmosphereCanvas paused={paused} />
        <Story />
        <Security />
      </div>
      <Finale paused={paused} onToggleMotion={toggleMotion} />
    </div>
  )
}
