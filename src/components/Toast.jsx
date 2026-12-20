import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 max-w-sm ml-auto pointer-events-none">
      {toasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'bg-rose-950 text-rose-50 border-rose-800'
            : toast.type === 'info'
              ? 'bg-ink-primary text-white border-ink-secondary/40'
              : 'bg-brand-900 text-brand-50 border-brand-700';

        const Icon =
          toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-lg text-sm ${tone}`}
            role="status"
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 transition"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
