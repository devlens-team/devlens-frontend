import { lazy, Suspense } from 'react'

// Karsilama sayfasi agir (WebGL sahneleri); uygulamayi acan onu indirmek zorunda kalmaz.
const HomePage = lazy(() => import('@/pages/HomePage'))

export default function LazyHomePage() {
  return (
    <Suspense fallback={<div className="lp-page" />}>
      <HomePage />
    </Suspense>
  )
}
