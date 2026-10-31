interface Props {
  title: string
  message: string
  confirmLabel?: string
  confirmDanger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  title, message, confirmLabel = 'Confirm', confirmDanger = false, onConfirm, onCancel
}: Props) {
  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog-sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal aria-labelledby="confirm-dialog-title">
        <p className="dialog-title" id="confirm-dialog-title">{title}</p>
        <p className="dialog-message">{message}</p>
        <div className="dialog-actions">
          <button
            className={`btn btn-full ${confirmDanger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
          <button className="btn btn-secondary btn-full" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
