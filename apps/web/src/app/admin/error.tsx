'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-8">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-3xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-rose-500" />
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-black text-content">Kutilmagan xatolik yuz berdi</h1>
          <p className="text-xs text-content-muted leading-relaxed">
            Sahifani yuklashda muammo yuz berdi. Iltimos, qayta urinib ko&apos;ring.
          </p>
          {process.env.NODE_ENV === 'development' && error?.message && (
            <pre className="mt-4 text-left text-[10px] font-mono bg-surface border border-border rounded-xl p-3 text-rose-600 overflow-auto max-h-40">
              {error.message}
            </pre>
          )}
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-brand-600/20"
        >
          <RotateCcw className="w-4 h-4" />
          Qayta urinish
        </button>
      </div>
    </div>
  );
}
