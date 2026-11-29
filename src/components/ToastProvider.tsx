import React from 'react';
// @ts-ignore
const { createContext, useCallback, useContext, useState, useMemo } = React as any;
import { CircleCheck, TriangleAlert, Info, CircleX, X } from 'lucide-react/dist/esm/lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface ToastContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
    warning: (message: string) => void;
  };
  confirm: (options: string | ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext(null) as any;

let nextToastId = 1;

export const ToastProvider = ({ children }: { children: any }) => {
  const [toasts, setToasts] = useState([]) as [ToastItem[], any];
  const [confirmState, setConfirmState] = useState(null) as [
    { options: ConfirmOptions; resolve: (ok: boolean) => void } | null,
    any
  ];

  const dismiss = useCallback((id: number) => {
    setToasts((prev: ToastItem[]) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((type: ToastType, message: string) => {
    const id = nextToastId++;
    setToasts((prev: ToastItem[]) => [...prev.slice(-4), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev: ToastItem[]) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const toast = useMemo(
    () => ({
      success: (message: string) => pushToast('success', message),
      error: (message: string) => pushToast('error', message),
      info: (message: string) => pushToast('info', message),
      warning: (message: string) => pushToast('warning', message),
    }),
    [pushToast]
  );

  const confirm = useCallback((input: string | ConfirmOptions) => {
    const options: ConfirmOptions =
      typeof input === 'string' ? { message: input } : input;
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const handleConfirmChoice = (accepted: boolean) => {
    if (!confirmState) return;
    confirmState.resolve(accepted);
    setConfirmState(null);
  };

  const iconFor = (type: ToastType) => {
    switch (type) {
      case 'success':
        return <CircleCheck className="w-5 h-5 text-emerald-500 shrink-0" />;
      case 'error':
        return <CircleX className="w-5 h-5 text-red-500 shrink-0" />;
      case 'warning':
        return <TriangleAlert className="w-5 h-5 text-amber-500 shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-indigo-500 shrink-0" />;
    }
  };

  return (
    <ToastContext.Provider value={{ toast, confirm }}>
      {children}

      {/* Non-blocking Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 shadow-xl text-sm text-stone-800 dark:text-stone-100 animate-fade-in-up"
          >
            {iconFor(item.type)}
            <p className="flex-1 whitespace-pre-line leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Accessible Confirm Dialog */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-stone-900 dark:text-white mb-2">
              {confirmState.options.title || 'Please Confirm'}
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-300 mb-6 whitespace-pre-line">
              {confirmState.options.message}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition"
              >
                {confirmState.options.cancelText || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${
                  confirmState.options.danger
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {confirmState.options.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
