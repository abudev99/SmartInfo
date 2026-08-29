'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Dialog({ isOpen, onClose, title, children, footer }: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const mounted = useHydrated();

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-[#14181D]/32 animate-in fade-in duration-[180ms]"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Dialog */}
      <div 
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="relative z-50 w-full max-w-lg bg-panel rounded-xl shadow-[var(--shadow-pop)] animate-in fade-in zoom-in-95 duration-[180ms] flex flex-col"
        style={{ maxHeight: 'calc(100vh - 64px)' }}
      >
        <div className="px-[24px] py-[16px] border-b border-border flex items-center justify-between">
          <h2 id="dialog-title" className="text-[17px] font-medium text-content">{title}</h2>
          <button 
            onClick={onClose}
            className="text-content-subtle hover:text-content transition-colors"
            aria-label="Yopish"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        
        <div className="px-[24px] py-[24px] overflow-y-auto">
          {children}
        </div>
        
        {footer && (
          <div className="px-[24px] py-[16px] border-t border-border flex justify-end gap-[12px] bg-surface rounded-b-[3px]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
