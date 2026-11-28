import { createBrowserRouter } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import AnalysisDetailPage from '@/pages/AnalysisDetailPage'
import AnalysisListPage from '@/pages/AnalysisListPage'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'analyses', element: <AnalysisListPage /> },
      { path: 'analyses/:id', element: <AnalysisDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
