import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

function ConfirmDialogBody({
  title,
  message,
  confirmLabel,
  cancelLabel,
  countdownSeconds,
  onConfirm,
  onCancel,
}) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    countdownSeconds > 0 ? Math.ceil(countdownSeconds) : 0
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const locked = secondsLeft > 0;

  return (
    <div
      className="confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation();
        onCancel?.();
      }}
    >
      <div
        className="confirm-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-dialog-icon" aria-hidden="true">
          <Trash2 size={22} />
        </div>
        <h3 className="confirm-dialog-title">{title}</h3>
        {message && <p className="confirm-dialog-message">{message}</p>}
        <div className="confirm-dialog-actions">
          <button
            type="button"
            id="confirm-dialog-cancel"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            id="confirm-dialog-ok"
            className="btn confirm-dialog-danger-btn"
            style={{ flex: 1 }}
            disabled={locked}
            onClick={() => {
              if (!locked) onConfirm?.();
            }}
          >
            {locked ? `${confirmLabel} (${secondsLeft}s)` : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ConfirmDialog({
  open,
  countdownSeconds = 0,
  ...rest
}) {
  if (!open) return null;
  return <ConfirmDialogBody countdownSeconds={countdownSeconds} {...rest} />;
}
