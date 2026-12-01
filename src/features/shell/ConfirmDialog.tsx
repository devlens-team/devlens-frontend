import { useEffect, useId, useRef, useState } from 'react'
import '@/styles/confirm.css'

interface Props {
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onClose: () => void
}

/**
 * Geri donusu zaman alan eylemden once onay. Odak guvenli secenekte baslar; Esc ve perdeye tiklamak
 * vazgecmektir.
 */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const titleId = useId()
  const messageId = useId()

  useEffect(() => {
    // Gelistirmede etki iki kez calisir; acik kutu yeniden acilmaz.
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      // Dar ekranda menu kutusunun icindedir; kapanma olayi menuyu de kapatmasin.
      onClose={(event) => {
        event.stopPropagation()
        onClose()
      }}
      onClick={(event) => {
        event.stopPropagation()
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="confirm-box">
        <h2 id={titleId}>{title}</h2>
        <p id={messageId}>{message}</p>
        <div>
          <button type="button" className="ds-btn" autoFocus onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="ds-btn"
            data-primary
            disabled={busy}
            onClick={() => {
              setBusy(true)
              onConfirm()
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
