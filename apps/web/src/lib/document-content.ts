// Deep-imports the schema subpath rather than the package root: the root
// barrel (@smartinfo/template-engine) also re-exports the React renderer
// components (TemplateRenderer/HtmlTemplateRenderer), which use useEffect/
// useRef. This file is imported from server-only API route handlers, and
// Next's RSC boundary check fails the build the moment a client-only hook
// enters a server module's import graph — even transitively, even unused.
import { DocumentSchema, DocumentType } from '@smartinfo/template-engine/schema';
import sanitizeHtml from 'sanitize-html';
import { compileTailwindUtilities } from './compile-tailwind';

/**
 * Every write path that persists project/template `content` must go through
 * this before hitting the database. `content` is rendered later via
 * dangerouslySetInnerHTML (HtmlTemplateRenderer) in contexts that are NOT
 * limited to the content's owner — an admin opening any user's project in
 * /editor, or the export/preview pipeline navigating to /render/[id] with an
 * authenticated session cookie attached. Without this, a regular user could
 * store an HTML/JS payload in their own project and have it execute in an
 * admin's real session the next time an admin opens it (stored XSS ->
 * privilege escalation), since DocumentSchema was previously validated by
 * nothing at the API boundary.
 *
 * `<style>` is always allowed, for every caller — admin template uploads and
 * ordinary user project saves alike. It used to be admin-only (gated behind
 * a `trustedAuthor` flag), which silently destroyed every template's own
 * styling the first time a regular user saved their project copy of it: a
 * template's hand-authored CSS commonly lives in a `<style>` tag inside the
 * body (the admin upload flow's own AI authoring prompt tells authors to put
 * it there), and sanitize-html treats `style` as a "vulnerable" tag it drops
 * *and blanks the contents of* unless explicitly allowed — so every
 * non-admin save was quietly stripping all of a project's colors/layout
 * CSS. Allowing it everywhere is safe here specifically because (a) the
 * CSS-level injection vectors (expression(), @import, javascript:/data:
 * URLs) are blocked unconditionally below regardless of this, and (b) end
 * users have no UI path that authors a *new* `<style>` tag — every save
 * just round-trips whatever `<style>` the admin's original template shipped
 * with, edited only through this app's own structured controls
 * (contentEditable text, image swap, theme color pickers).
 */

function buildOptions(): sanitizeHtml.IOptions {
  return {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'span', 'section', 'article', 'style']),
    allowedAttributes: {
      '*': ['class', 'style', 'data-editable', 'data-bg-editable', 'id'],
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    // img src is the one place a data: URI is allowed — the editor's
    // click-to-upload image swap (HtmlTemplateRenderer) embeds the picked
    // file as a base64 data URI (no object storage is configured), and it
    // has to survive sanitization to actually save. A data: URI in <img
    // src> can't execute script, unlike in href/CSS url(), so this doesn't
    // reopen the hole the blanket data: ban below still closes everywhere else.
    allowedSchemesByTag: { img: ['http', 'https', 'data'] },
    allowVulnerableTags: true,
    // Strip <script>, event handler attributes (onerror, onload, ...), and
    // javascript:/data: URIs entirely rather than escaping — this is trusted
    // to become raw innerHTML again on render, so nothing dangerous may survive.
    disallowedTagsMode: 'discard',
  };
}

// Blocks CSS constructs that can execute or exfiltrate regardless of where
// the CSS text ends up (a <style> block or the standalone `css` field):
// expression() (legacy IE script execution), @import, and url(javascript:/data:/vbscript:).
function stripDangerousCssPatterns(text: string): string {
  return text
    .replace(/expression\s*\(/gi, '')
    .replace(/@import/gi, '')
    .replace(/url\s*\(\s*['"]?\s*(javascript|data|vbscript):/gi, 'url(blocked:');
}

function sanitizeCss(css: string): string {
  return stripDangerousCssPatterns(css.replace(/<\/?[a-z!][^>]*>/gi, ''));
}

// `theme` values get interpolated straight into a <style> block as a CSS
// custom-property value (see HtmlTemplateRenderer) — never sanitizeHtml'd,
// since they're not markup. A strict hex-color allowlist is what keeps a
// value like `red;}</style><script>...` from breaking out of that block.
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function sanitizeTheme(theme: Record<string, string | undefined> | undefined) {
  if (!theme) return undefined;
  const clean: Record<string, string> = {};
  for (const [role, value] of Object.entries(theme)) {
    if (typeof value === 'string' && HEX_COLOR.test(value)) clean[role] = value;
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export type ContentValidationResult =
  | { ok: true; content: DocumentType }
  | { ok: false; error: string };

export async function validateAndSanitizeContent(rawContent: unknown): Promise<ContentValidationResult> {
  const parsed = DocumentSchema.safeParse(rawContent);
  if (!parsed.success) {
    return { ok: false, error: 'Hujjat tarkibi yaroqsiz formatda' };
  }

  const doc = parsed.data;
  if (doc.type === 'html') {
    const sanitizedHtml = sanitizeHtml(doc.html, buildOptions());
    // Compiled server-side from whatever Tailwind utility classes the
    // markup actually uses (see compile-tailwind.ts) — lets authors keep
    // writing ordinary Tailwind classes (the Play CDN script itself gets
    // stripped a few lines below, and wouldn't run in the sandboxed
    // preview iframe even if it survived) without any JS executing in the
    // viewer's browser. Placed first so an author's own <style>/css still
    // wins on equal specificity.
    const tailwindCss = stripDangerousCssPatterns(await compileTailwindUtilities(doc.html));
    return {
      ok: true,
      content: {
        ...doc,
        html: stripDangerousCssPatterns(sanitizedHtml),
        css: tailwindCss + sanitizeCss(doc.css),
        theme: sanitizeTheme(doc.theme),
      },
    };
  }

  return { ok: true, content: doc };
}
