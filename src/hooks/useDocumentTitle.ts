import { useEffect } from 'react'

/** Her sayfanin kendi sekme basligi olur. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | DevLens`
  }, [title])
}
