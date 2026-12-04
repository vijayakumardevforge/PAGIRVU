import React from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const STYLES = {
  success: 'border-emerald-200 bg-white text-navy-900',
  error: 'border-rose-200 bg-white text-navy-900',
  warning: 'border-amber-200 bg-white text-navy-900',
  info: 'border-sky-200 bg-white text-navy-900',
};

const ICONS = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
  error: <AlertCircle className="h-5 w-5 text-rose-600" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-600" />,
  info: <Info className="h-5 w-5 text-sky-600" />,
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${STYLES[t.type]}`}
        >
          <div className="mt-0.5 shrink-0">{ICONS[t.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 text-xs text-slate-600">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeToast(t.id)}
            aria-label="Close notification"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
