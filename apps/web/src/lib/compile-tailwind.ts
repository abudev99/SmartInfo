import { compile } from 'tailwindcss';
import { readFile } from 'fs/promises';
import path from 'path';

// Deliberately not `require.resolve('tailwindcss/package.json')`: inside a
// Turbopack/Webpack-bundled route handler, `require`/`require.resolve` are
// statically rewritten to the bundler's own virtual module ids (even for
// packages listed in `serverExternalPackages`) rather than returning a real
// OS path — so a subsequent `fs.readFile` on that "path" fails with ENOENT.
// `tailwindcss` is a direct dependency of this package, so pnpm/npm always
// symlink it straight under this app's own node_modules; process.cwd() at
// request time is this app's root (the `next dev`/`next start` cwd), which
// plain path/fs calls (never rewritten — they're not module resolution)
// can use to reach the real files.
const TAILWIND_PKG_DIR = path.join(process.cwd(), 'node_modules', 'tailwindcss');

// Resolves the bare `@import "tailwindcss";` (and its internal relative
// sub-imports — theme.css, preflight.css, utilities.css) straight from the
// installed package's CSS files.
async function loadStylesheet(id: string, base: string) {
  const resolved = id === 'tailwindcss'
    ? path.join(TAILWIND_PKG_DIR, 'index.css')
    : id.startsWith('tailwindcss/')
      ? path.join(TAILWIND_PKG_DIR, id.slice('tailwindcss/'.length))
      : path.resolve(base, id);
  const content = await readFile(resolved, 'utf8');
  return { path: resolved, base: path.dirname(resolved), content };
}

// Matches Tailwind's own candidate-extraction regex closely enough for
// admin-authored markup: word characters plus the punctuation Tailwind
// classes actually use (`-`, `:`, `/`, `.`, `%`, `[...]` arbitrary values,
// and `\` for escaped special characters inside them).
const CLASS_CANDIDATE = /[^\s"'`<>=]+/g;

function extractCandidates(html: string): string[] {
  const classAttrs = html.matchAll(/\bclass\s*=\s*"([^"]*)"/gi);
  const candidates = new Set<string>();
  for (const [, value] of classAttrs) {
    for (const token of value.match(CLASS_CANDIDATE) ?? []) candidates.add(token);
  }
  return [...candidates];
}

/**
 * Templates are commonly authored (by AI tools, or copy-pasted from design
 * prototypes) against the Tailwind Play CDN script
 * (`<script src="https://cdn.tailwindcss.com">`), which JIT-compiles
 * utility classes into CSS *in the browser at runtime*. That script gets
 * stripped by `validateAndSanitizeContent` (sanitizeHtml doesn't allow
 * `<script>`), and even if it survived, HtmlTemplateRenderer's iframe runs
 * with `sandbox="allow-same-origin"` and no `allow-scripts` — scripts never
 * execute there on purpose (see that file's comment: a template's HTML
 * renders inside other users'/admins' authenticated sessions, including the
 * Playwright-driven export pipeline, so arbitrary script execution there is
 * a stored-XSS-to-session-hijack path, not merely a display bug).
 *
 * This compiles the *same* Tailwind classes to real, static CSS server-side
 * instead, using Tailwind's own engine — so admin-authored markup can keep
 * using ordinary Tailwind utility classes (including arbitrary values like
 * `bg-[#2C2C2C]` and responsive variants like `md:grid-cols-3`, which just
 * become a normal `@media` rule) without any script ever running in the
 * viewer's browser.
 */
export async function compileTailwindUtilities(html: string): Promise<string> {
  const candidates = extractCandidates(html);
  if (candidates.length === 0) return '';

  const compiler = await compile('@import "tailwindcss";', { base: TAILWIND_PKG_DIR, loadStylesheet });
  return compiler.build(candidates);
}
