/**
 * Startup environment-variable validation.
 *
 * Call this (or import it) once at application boot so that missing config
 * fails immediately with a clear error rather than a cryptic runtime crash
 * when the first request hits the affected route.
 *
 * Usage: import '@/lib/env' in apps/web/src/app/layout.tsx (server component),
 * or call validateEnv() explicitly.
 *
 * Payment-related vars (PAYME_*, CLICK_*) are intentionally NOT validated here
 * per the AUDIT.md instructions — they are handled separately.
 */

const REQUIRED_VARS = [
  'DATABASE_URL',
  'GEMINI_API_KEY',
] as const;

export function validateEnv(): void {
  const missing: string[] = [];

  for (const key of REQUIRED_VARS) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `[Smart-Info] Missing required environment variables: ${missing.join(', ')}\n` +
      'Copy .env.example to .env and fill in the values.',
    );
  }
}

// Auto-validate on import (server-side only)
if (typeof window === 'undefined') {
  validateEnv();
}
