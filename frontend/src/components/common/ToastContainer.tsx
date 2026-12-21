import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { ToastMessage } from '../../types';

const TOAST_STYLES: Record<
  ToastMessage['type'],
  { wrapper: string; iconBg: string; iconColor: string; Icon: React.ElementType }
> = {
  success: {
    wrapper: 'border-[#C6E6CC] bg-white',
    iconBg: 'bg-[#DFF2E3]',
    iconColor: 'text-[#176B3C]',
    Icon: CheckCircle2,
  },
  error: {
    wrapper: 'border-[#F4C8C4] bg-white',
    iconBg: 'bg-[#FCE5E3]',
    iconColor: 'text-[#B83D35]',
    Icon: AlertCircle,
  },
  warning: {
    wrapper: 'border-[#F6DFB0] bg-white',
    iconBg: 'bg-[#FFF0D2]',
    iconColor: 'text-[#94600A]',
    Icon: AlertTriangle,
  },
  info: {
    wrapper: 'border-[#C8DFF5] bg-white',
    iconBg: 'bg-[#E3EFFB]',
    iconColor: 'text-[#285D99]',
    Icon: Info,
  },
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();
  const { tr } = useLanguage();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[60] flex flex-col gap-2.5 pointer-events-none sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => {
        const cfg = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const Icon = cfg.Icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-[10px] border p-3.5 shadow-[0_8px_24px_rgba(24,35,41,0.12)] transition-all ${cfg.wrapper}`}
          >
            <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.iconBg} ${cfg.iconColor}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#182329] leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[12px] text-[#64716D] leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label={tr('Dismiss notification', 'அறிவிப்பை மூடு')}
              className="rounded-md p-1 text-[#9CA6A2] hover:bg-[#F7F8F6] hover:text-[#182329]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
