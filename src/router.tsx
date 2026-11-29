import { createBrowserRouter } from 'react-router-dom'
import AppLayout from '@/layouts/AppLayout'
import PublicLayout from '@/layouts/PublicLayout'
import AnalysisDetailPage from '@/pages/AnalysisDetailPage'
import AnalysisListPage from '@/pages/AnalysisListPage'
import HomePage from '@/pages/HomePage'
import LegacyAnalysisRedirect from '@/pages/LegacyAnalysisRedirect'
import NotFoundPage from '@/pages/NotFoundPage'
import OverviewPage from '@/pages/OverviewPage'
import RepositoriesPage from '@/pages/RepositoriesPage'

export const router = createBrowserRouter([
  {
    path: '/app',
    element: <AppLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'analyses', element: <AnalysisListPage /> },
      { path: 'analyses/:id', element: <AnalysisDetailPage /> },
      { path: 'repositories', element: <RepositoriesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'analyses', element: <LegacyAnalysisRedirect /> },
      { path: 'analyses/:id', element: <LegacyAnalysisRedirect /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
