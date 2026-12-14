import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';

const VARIANT_STYLES = {
  success: {
    container:
      'border-emerald-200/90 bg-white/95 text-zinc-950 dark:border-emerald-500/30 dark:bg-[#18181B]/95 dark:text-zinc-100',
    iconWrap: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  error: {
    container:
      'border-rose-200/90 bg-white/95 text-zinc-950 dark:border-rose-500/30 dark:bg-[#18181B]/95 dark:text-zinc-100',
    iconWrap: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    Icon: AlertCircle,
  },
  info: {
    container:
      'border-indigo-200/90 bg-white/95 text-zinc-950 dark:border-violet-500/30 dark:bg-[#18181B]/95 dark:text-zinc-100',
    iconWrap: 'bg-indigo-50 text-indigo-600 dark:bg-violet-500/15 dark:text-violet-400',
    Icon: Info,
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useSkillSwap();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant] || VARIANT_STYLES.info;
        const { Icon } = style;
        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl shadow-zinc-950/10 backdrop-blur-xl animate-modal-in ${style.container}`}
          >
            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
