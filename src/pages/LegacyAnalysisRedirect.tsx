import { Navigate, useParams } from 'react-router-dom'

/** Eski adresler (/analyses/...) uygulamanin icine yonlendirilir; paylasilmis linkler bozulmaz. */
export default function LegacyAnalysisRedirect() {
  const { id } = useParams()
  return <Navigate to={id ? `/app/analyses/${id}` : '/app/analyses'} replace />
}
