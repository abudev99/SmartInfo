import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/theme-provider';
import { ScriptProvider } from '@/components/script-provider';
import './globals.css';
// Validates required env vars at startup — throws with a clear message if any are missing
import '@/lib/env';


export const metadata: Metadata = {
  title: 'SmartInfo — Avtomatlashtirilgan Hisobot va Taqdimotlar Platformasi',
  description: 'O\'zbekiston tashkilotlari, vazirlik va korxonalari uchun sun\'iy idrok va infografik prepress platformasi.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/fonts/fonts.css" />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <ScriptProvider>
            {children}
          </ScriptProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

