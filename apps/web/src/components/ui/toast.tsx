'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type?: 'default' | 'success' | 'warning' | 'error';
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
}

export function ToastContainer({ toasts, removeToast }: ToastContainerProps) {
  const mounted = useHydrated();

  if (!mounted) return null;

  return createPortal(
    <div className="fixed bottom-0 right-0 z-[100] flex flex-col gap-[8px] p-[24px] max-w-[320px] w-full pointer-events-none">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
      ))}
    </div>,
    document.body
  );
}

function Toast({ toast, onDismiss }: { toast: ToastMessage; onDismiss: () => void }) {
  useEffect(() => {
    if (toast.type !== 'error') {
      const timer = setTimeout(() => {
        onDismiss();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toast, onDismiss]);

  const typeColors = {
    default: 'border-l-brand-600',
    success: 'border-l-emerald-600',
    warning: 'border-l-amber-500',
    error: 'border-l-red-600',
  };

  return (
    <div className={`pointer-events-auto w-full bg-panel border border-border rounded-xl shadow-[var(--shadow-pop)] border-l-[3px] ${typeColors[toast.type || 'default']} p-[16px] animate-in slide-in-from-right duration-[240ms] relative`}>
      <button 
        onClick={onDismiss}
        className="absolute top-[12px] right-[12px] text-content-subtle hover:text-content transition-colors"
        aria-label="Yopish"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
      <div className="pr-[20px]">
        <h4 className="text-[13px] font-medium text-content">{toast.title}</h4>
        {toast.description && (
          <p className="mt-[4px] text-[12px] text-content-muted">{toast.description}</p>
        )}
      </div>
    </div>
  );
}
