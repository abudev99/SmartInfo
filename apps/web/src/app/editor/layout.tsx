"use client";

import { ReactNode } from 'react';
import { useTheme } from '@/components/theme-provider';

export default function EditorLayout({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  return (
    <div className="flex h-screen w-full flex-col bg-surface font-sans text-content antialiased select-none" style={{ colorScheme: resolvedTheme }}>
      {children}
    </div>
  );
}
