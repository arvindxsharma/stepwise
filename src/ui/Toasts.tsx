import { X } from 'lucide-react';
import { useApp } from '../services/appStore';

export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  const dismiss = useApp((s) => s.dismissToast);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          <p>{t.message}</p>
          {t.actionLabel && t.onAction ? (
            <button
              className="btn btn-sm"
              onClick={() => {
                t.onAction?.();
                dismiss(t.id);
              }}
            >
              {t.actionLabel}
            </button>
          ) : null}
          <button className="btn btn-sm btn-icon" onClick={() => dismiss(t.id)} aria-label="Dismiss message">
            <X aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Announcer() {
  const message = useApp((s) => s.announcement);
  return (
    <div className="visually-hidden" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}
