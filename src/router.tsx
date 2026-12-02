import { createBrowserRouter } from 'react-router-dom'
import SessionGate from '@/features/auth/SessionGate'
import AppLayout from '@/layouts/AppLayout'
import PublicLayout from '@/layouts/PublicLayout'
import AnalysisDetailPage from '@/pages/AnalysisDetailPage'
import AnalysisListPage from '@/pages/AnalysisListPage'
import ExperimentsPage from '@/pages/ExperimentsPage'
import LazyHomePage from '@/pages/LazyHomePage'
import LegacyAnalysisRedirect from '@/pages/LegacyAnalysisRedirect'
import NotFoundPage from '@/pages/NotFoundPage'
import OverviewPage from '@/pages/OverviewPage'
import PatchHistoryPage from '@/pages/PatchHistoryPage'
import RepositoriesPage from '@/pages/RepositoriesPage'
import ValidationPage from '@/pages/ValidationPage'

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
      { path: 'validation', element: <ValidationPage /> },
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
