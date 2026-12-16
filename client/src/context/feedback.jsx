// Notifikasi (toast) dan dialog konfirmasi.
import { CircleCheck, CircleX, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const FeedbackContext = createContext(null);
export const useToast = () => useContext(FeedbackContext).toast;
export const useConfirm = () => useContext(FeedbackContext).confirm;

const TOAST_MS = { success: 4000, error: 7000 };

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const nextId = useRef(1);
  const cancelButton = useRef(null);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (type, message) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { id, type, message }]);
      setTimeout(() => dismiss(id), TOAST_MS[type]);
    },
    [dismiss],
  );

  const confirm = useCallback((options) => new Promise((resolve) => setDialog({ ...options, resolve })), []);
  const close = useCallback(
    (answer) => {
      dialog?.resolve(answer);
      setDialog(null);
    },
    [dialog],
  );

  useEffect(() => {
    if (!dialog) return undefined;
    cancelButton.current?.focus();
    const onKey = (event) => event.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, close]);

  const value = useMemo(
    () => ({ toast: { success: (m) => push('success', m), error: (m) => push('error', m), clear: () => setToasts([]) }, confirm }),
    [push, confirm],
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-20 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end">
        {toasts.map((t) => (
          <div key={t.id} role="status" className="card pointer-events-auto flex w-full max-w-sm items-start gap-2.5 p-3 text-sm shadow-lg">
            {t.type === 'success' ? (
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-good" aria-hidden="true" />
            ) : (
              <CircleX className="mt-0.5 size-5 shrink-0 text-critical" aria-hidden="true" />
            )}
            <p className="min-w-0 flex-1 break-words">{t.message}</p>
            <button type="button" className="text-muted hover:text-ink" onClick={() => dismiss(t.id)} aria-label="Tutup notifikasi">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>

      {dialog && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-3 sm:items-center" onMouseDown={() => close(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="card w-full max-w-sm p-5" onMouseDown={(e) => e.stopPropagation()}>
            <h2 id="confirm-title" className="text-base font-semibold">
              {dialog.title}
            </h2>
            <p className="mt-1.5 text-sm text-muted">{dialog.message}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button ref={cancelButton} type="button" className="btn btn-secondary" onClick={() => close(false)}>
                Batal
              </button>
              <button type="button" className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)}>
                {dialog.confirmLabel ?? 'Ya'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
