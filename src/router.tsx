import { createBrowserRouter } from 'react-router-dom'
import SessionGate from '@/features/auth/SessionGate'
import AppLayout from '@/layouts/AppLayout'
import PublicLayout from '@/layouts/PublicLayout'
import AnalysisDetailPage from '@/pages/AnalysisDetailPage'
import AnalysisListPage from '@/pages/AnalysisListPage'
import LazyHomePage from '@/pages/LazyHomePage'
import LegacyAnalysisRedirect from '@/pages/LegacyAnalysisRedirect'
import NotFoundPage from '@/pages/NotFoundPage'
import OverviewPage from '@/pages/OverviewPage'
import ExperimentsPage from '@/pages/ExperimentsPage'
import PatchHistoryPage from '@/pages/PatchHistoryPage'
import PlannedPage from '@/pages/PlannedPage'
import RepositoriesPage from '@/pages/RepositoriesPage'

export const router = createBrowserRouter([
  {
    path: '/app',
    element: (
      <SessionGate>
        <AppLayout />
      </SessionGate>
    ),
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'analyses', element: <AnalysisListPage /> },
      { path: 'analyses/:id', element: <AnalysisDetailPage /> },
      { path: 'repositories', element: <RepositoriesPage /> },
      { path: 'patches', element: <PatchHistoryPage /> },
      { path: 'validation', element: <PlannedPage key="validation" screen="validation" /> },
      { path: 'experiments', element: <ExperimentsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <LazyHomePage /> },
      { path: 'analyses', element: <LegacyAnalysisRedirect /> },
      { path: 'analyses/:id', element: <LegacyAnalysisRedirect /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
