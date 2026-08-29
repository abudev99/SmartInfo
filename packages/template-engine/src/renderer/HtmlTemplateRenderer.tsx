'use client';

import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import type { HtmlThemeType } from '../schema';

export interface HtmlTemplateDocument {
  html: string;
  css: string;
  orientation?: 'portrait' | 'landscape';
  sizeClass?: string; // e.g., 'A4', 'A3'
  theme?: HtmlThemeType;
}

export interface HtmlTemplateRendererProps {
  document: HtmlTemplateDocument;
  mode: 'edit' | 'preview' | 'export' | 'watermarked';
  onChange?: (newHtml: string) => void;
  /** Fires with the selected image's current width (0-100, % of its container) and corner
   *  rounding (0-50, % border-radius) whenever a `data-editable="image"` element is selected,
   *  or `null` when selection is cleared. */
  onSelectImage?: (info: { widthPercent: number; borderRadiusPercent: number } | null) => void;
  /** Fires with the selected element's current background color (as a `#rrggbb` hex string)
   *  whenever a click lands on (or inside) an element with its own non-transparent background,
   *  or `null` when selection is cleared. No authoring markup required — see
   *  findBackgroundTarget — so this works on every existing template, not just ones written
   *  after this feature existed. */
  onSelectBackground?: (hex: string | null) => void;
}

export interface HtmlTemplateRendererHandle {
  /** Replaces the currently-selected editable image with the given file (embedded as a base64 data URI). */
  replaceSelectedImage: (file: File) => void;
  /** Resizes the currently-selected editable image to `percent` (0-100) of its container width. */
  setSelectedImageWidthPercent: (percent: number) => void;
  /** Rounds the currently-selected editable image's corners to `percent` (0-50) border-radius —
   *  50 renders a perfect circle/pill on a square/pill-shaped box. */
  setSelectedImageBorderRadius: (percent: number) => void;
  /** Sets the currently-selected background element's background color. */
  setSelectedBackgroundColor: (hex: string) => void;
  /** Re-runs the save commit — used by the formatting toolbar after it mutates the DOM directly via execCommand. */
  commitChanges: () => void;
  /** Clears the current image/background selection (and its on-canvas outline) from outside — e.g. clicking off-canvas. */
  clearSelection: () => void;
  /** The live edit surface's own window — the formatting toolbar runs execCommand/getSelection against this,
   *  not the host page's window, since the template now renders inside an isolated iframe. */
  getEditWindow: () => Window | null;
}

const THEME_VAR_MAP: Record<keyof HtmlThemeType, string> = {
  primary: '--primary-color',
  secondary: '--secondary-color',
  accent: '--accent-color',
  text: '--text-color',
};

// Beyond just publishing the CSS variables for a template that already
// references them, this also applies a handful of very low-specificity base
// rules (a bare `body`/`h1`/`a` selector loses to virtually any
// class/id-based rule a real template defines) so a theme change is visible
// immediately even on templates authored before this feature existed, whose
// CSS never opts into var(--primary-color) anywhere itself. Without this,
// picking a new color only affects the few elements an author happened to
// wire up — the bulk of a document's body text stays whatever hardcoded/
// default color it always was, which reads as "the picker doesn't do
// anything." var() with no matching custom property set is a no-op (falls
// through to the normal cascade), so these rules are harmless when a given
// role hasn't been touched.
//
// The custom-property declarations carry `!important`: this <style> block
// renders in the *document's* <head> (see buildSrcDoc below), but `doc.html`
// — placed in <body>, later in source order — very commonly carries its own
// `:root { --primary-color: ...; }` block, because that's exactly the
// convention the admin upload flow's own AI authoring prompt instructs
// templates to use. Two `:root` rules setting the same custom property have
// identical specificity, so without `!important` the later one (the
// template's own, hardcoded) would always win on source order alone,
// silently making every color pick here a no-op for any template that
// follows that convention — which is the common case, not an edge case.
// `!important` makes importance (not source order) decide the winner, so
// picking a color here always overrides whatever default the template
// shipped with.
function themeToCss(theme: HtmlThemeType | undefined): string {
  const roleLines = theme
    ? (Object.keys(THEME_VAR_MAP) as (keyof HtmlThemeType)[])
        .filter((role) => theme[role])
        .map((role) => `  ${THEME_VAR_MAP[role]}: ${theme[role]} !important;`)
    : [];
  const rootBlock = roleLines.length > 0 ? `:root {\n${roleLines.join('\n')}\n}\n` : '';
  return `${rootBlock}body { color: var(--text-color, inherit); }
h1, h2, h3, h4, h5, h6 { color: var(--primary-color, inherit); }
a { color: var(--primary-color, inherit); }`;
}

// The box a CSS `%` width on `el` actually resolves against — `el.parentElement`
// only coincidentally matches this for the common case (a plain block-flow
// wrapper). It's the wrong box, and gives visibly wrong results, for:
//  - an absolutely/fixed-positioned image: percentages resolve against the
//    nearest *positioned* ancestor's padding box, which may be several
//    levels up (or the viewport, if there is no positioned ancestor at all)
//  - an image inside a flex/grid item: the immediate parent may be the whole
//    multi-column container, not the single track/cell the image sits in
function getContainingBlock(el: HTMLElement): HTMLElement {
  const doc = el.ownerDocument;
  if (getComputedStyle(el).position === 'absolute' || getComputedStyle(el).position === 'fixed') {
    let node = el.parentElement;
    while (node) {
      const pos = getComputedStyle(node).position;
      if (pos !== 'static') return node;
      node = node.parentElement;
    }
    return doc.body;
  }
  return el.parentElement ?? doc.body;
}

function widthPercentOf(el: HTMLElement, containerWidthPx?: number): number {
  const parentWidth = containerWidthPx || getContainingBlock(el).getBoundingClientRect().width || el.getBoundingClientRect().width || 1;
  const currentWidth = el.getBoundingClientRect().width;
  return Math.round(Math.min(100, (currentWidth / parentWidth) * 100));
}

// Reads back only the *inline* `border-radius` — i.e. only a value this
// same component previously wrote via setSelectedImageBorderRadius, as a
// plain "NN%" string — rather than `getComputedStyle`, which could also
// reflect a CSS class the template shipped with (e.g. `.rounded-full`,
// `border-radius: 9999px`). A class-driven radius can't be mapped back to a
// meaningful 0-50 slider position anyway (9999px isn't itself a percentage
// of anything), so the slider simply starts at 0 for those until the user
// moves it — at which point the inline style takes over and this becomes
// accurate again.
function inlineBorderRadiusPercent(el: HTMLElement): number {
  const match = el.style.borderRadius.match(/^([\d.]+)%$/);
  return match ? Math.round(parseFloat(match[1])) : 0;
}

// `getComputedStyle(...).backgroundColor` always resolves to `rgb(...)`/
// `rgba(...)` — an `<input type="color">` (used by the background inspector
// to show/edit the current color) only accepts `#rrggbb`, so a selected
// element with no inline color yet (i.e. still showing its CSS class's
// color) needs converting before the picker can display it. `transparent`/
// `rgba(...,0)` has no meaningful hex equivalent, so that case falls back
// to white rather than showing the browser's own color-input default (black).
function backgroundColorToHex(win: Window, el: HTMLElement): string {
  const computed = win.getComputedStyle(el).backgroundColor;
  const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return '#ffffff';
  const [, r, g, b, a] = match;
  if (a !== undefined && parseFloat(a) === 0) return '#ffffff';
  const toHex = (n: string) => Math.max(0, Math.min(255, parseInt(n, 10))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function isTransparentBackground(computed: string): boolean {
  if (!computed || computed === 'transparent') return true;
  const parts = computed.match(/[\d.]+/g);
  return !!parts && parts.length === 4 && parseFloat(parts[3]) === 0;
}

// No `data-*` authoring markup required — any click is resolved to "the
// nearest element (starting at the click point itself) that actually has
// its own visible background color", walking up toward (but not including)
// the iframe's <body>. This is what makes every card/header/box in an
// *existing* template clickable-and-recolorable retroactively, including
// templates written before this feature existed, rather than only ones an
// author remembered to annotate.
function findBackgroundTarget(win: Window, container: HTMLElement, start: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = start;
  while (node && node !== container) {
    if (!isTransparentBackground(win.getComputedStyle(node).backgroundColor)) return node;
    node = node.parentElement;
  }
  return null;
}

// A text-editable element's own hit box (e.g. a section-header) very
// commonly extends well past its actual glyphs — padding, centered text
// with empty space on either side, a short line inside a taller box —  and
// when the text is a plain text-node child (the common case: `<div
// data-editable="text">BOZOR</div>`, no wrapping <span>), `e.target` reports
// that *whole div* no matter where in it the click landed, identically for
// "clicked the letter B" and "clicked the empty padding above it". Walking
// every text node's actual laid-out `getClientRects()` and checking the
// click point against those (not just the element's bounding box) is what
// tells the two apart: a click really on a glyph edits text, a click on the
// surrounding empty space of that same element instead picks its
// background — both via a single, ordinary click, no modifier or
// double-click required.
function clickHitsRenderedText(doc: Document, root: HTMLElement, clientX: number, clientY: number): boolean {
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (!node.textContent || !node.textContent.trim()) continue;
    const range = doc.createRange();
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) return true;
    }
  }
  return false;
}

// A full standalone HTML document, isolated in its own iframe rather than
// injected straight into this page's DOM. An admin-authored (or
// AI-generated) template is otherwise-untrusted layout code: `position:
// fixed`, `100vw`/`100vh`, and the template's own CSS resets/selectors all
// resolve against whatever they're embedded in. Inline them directly into
// the app shell and a template that assumes it owns the whole viewport
// visually breaks out over the editor's own panels — exactly the bug this
// fixes. An iframe gives the template its own real viewport to be
// fixed/vw-relative *to*, and (via `sandbox` with no `allow-scripts`) a hard
// guarantee that no script executes even if something slipped past
// sanitize-html — belt-and-suspenders on top of that existing sanitization.
function buildSrcDoc(html: string, css: string, themeCss: string): string {
  return `<!doctype html><html><head><meta charset="utf-8" />
<style>html,body{margin:0;padding:0;}</style>
<style>${css}</style>
<style id="theme-override">${themeCss}</style>
</head><body>${html}</body></html>`;
}

export const HtmlTemplateRenderer = forwardRef<HtmlTemplateRendererHandle, HtmlTemplateRendererProps>(
  ({ document: doc, mode, onChange, onSelectImage, onSelectBackground }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const selectedImageElRef = useRef<HTMLElement | null>(null);
    const selectedBgElRef = useRef<HTMLElement | null>(null);
    // Captured once when an image is selected, then reused for every resize
    // in that selection session instead of re-measuring the containing block
    // live. Re-measuring live is what breaks shrink-to-fit/auto-width
    // wrappers (e.g. a `<div style="display:inline-block">` sized by its own
    // image child): shrinking the image would shrink that wrapper too, which
    // changes what "100%" even means mid-drag, compounding into a runaway
    // resize instead of a stable percentage.
    const selectedImageContainerWidthRef = useRef<number>(0);
    // The image's own rendered width/height ratio at selection time. A
    // width-only resize that leaves height as `auto` re-derives height from
    // the *image file's* intrinsic pixel ratio — for a box that was actually
    // a fixed square/crop (e.g. a circular avatar: `w-9 h-9 object-cover` on
    // a non-square source photo, or any `rounded-full` thumbnail), that
    // silently swaps in the source photo's real aspect ratio the moment it's
    // resized, stretching a circle into an ellipse. Scaling both dimensions
    // by this captured ratio instead keeps whatever shape the box had.
    const selectedImageAspectRef = useRef<number>(1);
    const commitRef = useRef<() => void>(() => {});
    // Always-latest refs so the wiring effect (which only needs to run once,
    // right after the iframe finishes loading — see below) never closes
    // over a stale onChange/onSelectImage from the render it first ran in.
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const onSelectImageRef = useRef(onSelectImage);
    onSelectImageRef.current = onSelectImage;
    const onSelectBackgroundRef = useRef(onSelectBackground);
    onSelectBackgroundRef.current = onSelectBackground;

    // Computed once and handed to the iframe's `srcDoc` — never recomputed
    // from later prop changes. Live edits mutate the iframe's own DOM
    // directly (contentEditable typing, execCommand, direct style writes)
    // and sync *out* to `document.html` via onChange; feeding that state
    // back into srcDoc would force a full iframe reload on every keystroke/
    // resize tick, flashing the page blank and dropping the selection. A
    // parent that needs to load a genuinely different document remounts
    // this component (key it by project/template id) rather than relying on
    // prop reactivity here.
    const [srcDoc] = useState(() => buildSrcDoc(doc.html, doc.css, themeToCss(doc.theme)));
    const [loadTick, setLoadTick] = useState(0);

    const clearImageSelection = () => {
      if (selectedImageElRef.current) {
        selectedImageElRef.current.style.outline = '';
        selectedImageElRef.current.style.outlineOffset = '';
      }
      selectedImageElRef.current = null;
      selectedImageContainerWidthRef.current = 0;
      selectedImageAspectRef.current = 1;
      onSelectImageRef.current?.(null);
    };

    // Image and background selection are mutually exclusive — the left
    // panel shows one inspector at a time (see editor/page.tsx) — so
    // selecting one always clears the other first.
    const clearBackgroundSelection = () => {
      if (selectedBgElRef.current) {
        selectedBgElRef.current.style.outline = '';
        selectedBgElRef.current.style.outlineOffset = '';
      }
      selectedBgElRef.current = null;
      onSelectBackgroundRef.current?.(null);
    };

    // Wires contentEditable text + selectable images inside the iframe.
    // Runs exactly once, right after the (one-time) srcDoc finishes loading.
    useEffect(() => {
      if (mode !== 'edit') return;
      const idoc = iframeRef.current?.contentDocument;
      const container = idoc?.body;
      const win = iframeRef.current?.contentWindow;
      if (!idoc || !container || !win) return;

      const textEls = container.querySelectorAll('[data-editable="text"]');
      const imageEls = container.querySelectorAll('[data-editable="image"]');

      const commit = () => {
        if (!onChangeRef.current) return;
        // Temporarily strip the selection outline (by reference — there's
        // no attribute to re-query it by now that background targets are
        // found ad hoc, see findBackgroundTarget) so it never ends up saved
        // into `document.html`, then restore it on the live DOM afterward
        // so the on-canvas selection itself is undisturbed.
        const restore: { el: HTMLElement; outline: string; offset: string }[] = [];
        for (const el of [selectedImageElRef.current, selectedBgElRef.current]) {
          if (!el) continue;
          restore.push({ el, outline: el.style.outline, offset: el.style.outlineOffset });
          el.style.outline = '';
          el.style.outlineOffset = '';
        }
        const clone = container.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('[data-editable="text"]').forEach((el) => {
          el.removeAttribute('contenteditable');
          el.classList.remove('editable-active');
        });
        onChangeRef.current(clone.innerHTML);
        restore.forEach(({ el, outline, offset }) => {
          el.style.outline = outline;
          el.style.outlineOffset = offset;
        });
      };
      commitRef.current = commit;

      textEls.forEach((el) => {
        (el as HTMLElement).contentEditable = 'true';
        (el as HTMLElement).style.outline = 'none';
        el.addEventListener('blur', commit);
      });

      const selectBackground = (target: HTMLElement) => {
        if (selectedBgElRef.current && selectedBgElRef.current !== target) {
          selectedBgElRef.current.style.outline = '';
          selectedBgElRef.current.style.outlineOffset = '';
        }
        selectedBgElRef.current = target;
        target.style.outline = '2px solid #7c3aed';
        target.style.outlineOffset = '-2px';
        onSelectBackgroundRef.current?.(backgroundColorToHex(win, target));
      };

      const handleImageClick = (e: Event) => {
        e.stopPropagation();
        clearBackgroundSelection();
        const target = e.currentTarget as HTMLElement;
        if (selectedImageElRef.current && selectedImageElRef.current !== target) {
          selectedImageElRef.current.style.outline = '';
          selectedImageElRef.current.style.outlineOffset = '';
        }
        selectedImageElRef.current = target;
        selectedImageContainerWidthRef.current = getContainingBlock(target).getBoundingClientRect().width;
        const box = target.getBoundingClientRect();
        selectedImageAspectRef.current = box.height > 0 ? box.width / box.height : 1;
        target.style.outline = '2px solid #7c3aed';
        target.style.outlineOffset = '2px';
        onSelectImageRef.current?.({
          widthPercent: widthPercentOf(target, selectedImageContainerWidthRef.current),
          borderRadiusPercent: inlineBorderRadiusPercent(target),
        });
      };
      imageEls.forEach((el) => {
        (el as HTMLElement).style.cursor = 'pointer';
        el.addEventListener('click', handleImageClick);
      });

      // No per-element wiring for backgrounds — a single click on the
      // container resolves to "the nearest thing under the click with its
      // own background color" (see findBackgroundTarget), so literally any
      // colored div/section/card in the template is selectable without the
      // author having to mark anything up.
      //
      // Whether that same click *also* (or instead) edits text depends on
      // whether it actually landed on a rendered glyph
      // (clickHitsRenderedText) rather than merely "somewhere inside a
      // `data-editable=text` element's box" — a section-header's hit box
      // routinely includes padding and centered-text empty space that
      // reports the same `e.target` as its own letters. Landing on a glyph
      // edits text and leaves any background alone; landing on the empty
      // space around it (even inside that same heading) picks the
      // background instead — one plain click, no modifier or double-click.
      const handleContainerClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.closest('[data-editable="image"]')) return; // handled by handleImageClick, already stopped propagation — belt and suspenders
        clearImageSelection();

        const textAncestor = target.closest('[data-editable="text"]') as HTMLElement | null;
        if (textAncestor && clickHitsRenderedText(idoc, textAncestor, e.clientX, e.clientY)) {
          clearBackgroundSelection();
          return;
        }

        const bgTarget = findBackgroundTarget(win, container, target);
        if (bgTarget) selectBackground(bgTarget);
        else clearBackgroundSelection();
      };
      container.addEventListener('click', handleContainerClick);

      return () => {
        textEls.forEach((el) => el.removeEventListener('blur', commit));
        imageEls.forEach((el) => el.removeEventListener('click', handleImageClick));
        container.removeEventListener('click', handleContainerClick);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadTick, mode]);

    // Theme color changes *do* need to reach the live iframe without a
    // reload — rewrite just the override <style>'s contents in place.
    useEffect(() => {
      const styleEl = iframeRef.current?.contentDocument?.getElementById('theme-override');
      if (styleEl) styleEl.textContent = themeToCss(doc.theme);
    }, [doc.theme, loadTick]);

    useImperativeHandle(ref, () => ({
      replaceSelectedImage: (file: File) => {
        const target = selectedImageElRef.current;
        if (!target) return;
        // Base64-encoded inline data URI, same convention as the brand-kit logo
        // upload (see apps/web/src/app/cabinet/brand-kit/page.tsx) — there's no
        // object storage configured, so the image is embedded directly in the
        // saved HTML rather than referencing an uploaded file URL.
        const reader = new FileReader();
        reader.onload = (event) => {
          const dataUrl = event.target?.result as string;
          if (target.tagName === 'IMG') {
            (target as HTMLImageElement).src = dataUrl;
          } else {
            target.style.backgroundImage = `url(${dataUrl})`;
          }
          commitRef.current();
        };
        reader.readAsDataURL(file);
      },
      setSelectedImageWidthPercent: (percent: number) => {
        const target = selectedImageElRef.current;
        if (!target) return;
        const clamped = Math.max(5, Math.min(100, percent));
        // Applied as an absolute px width against the containing-block size
        // captured at selection time (see selectedImageContainerWidthRef),
        // not a live `%` — a live percentage re-resolves against whatever
        // the containing block measures *right now*, which for an
        // auto-sized wrapper is itself a function of the image's current
        // width, turning every subsequent resize into a moving target.
        // Freezing the reference width once removes that feedback loop and
        // also sidesteps percentage resolution being wrong to begin with
        // for absolutely-positioned or flex/grid-item images (see
        // getContainingBlock) — none of that matters once we do the percent
        // math ourselves and set a fixed px result.
        const containerWidth = selectedImageContainerWidthRef.current || getContainingBlock(target).getBoundingClientRect().width;
        const newWidth = Math.round((containerWidth * clamped) / 100);
        target.style.width = `${newWidth}px`;
        // Scaled from the aspect ratio captured at selection time, not left
        // as `auto` — `auto` re-derives height from the image *file's*
        // intrinsic pixel ratio, which silently overrides a deliberate
        // fixed-box crop (object-fit: cover) the moment it's resized. See
        // selectedImageAspectRef for the concrete failure this caused.
        target.style.height = `${Math.round(newWidth / selectedImageAspectRef.current)}px`;
        commitRef.current();
      },
      setSelectedImageBorderRadius: (percent: number) => {
        const target = selectedImageElRef.current;
        if (!target) return;
        const clamped = Math.max(0, Math.min(50, percent));
        // `border-radius` alone clips a replaced element's (<img>) own
        // painted content per spec, and likewise clips a plain box's own
        // `background-image` — no extra `overflow: hidden` needed for
        // either of the two shapes replaceSelectedImage ever produces.
        target.style.borderRadius = `${clamped}%`;
        commitRef.current();
      },
      setSelectedBackgroundColor: (hex: string) => {
        const target = selectedBgElRef.current;
        if (!target) return;
        target.style.backgroundColor = hex;
        commitRef.current();
      },
      commitChanges: () => commitRef.current(),
      clearSelection: () => {
        clearImageSelection();
        clearBackgroundSelection();
      },
      getEditWindow: () => iframeRef.current?.contentWindow ?? null,
    }));

    return (
      <div className={`html-template-renderer mode-${mode}`} style={{ position: 'relative', width: '100%', height: '100%', backgroundColor: '#fff' }}>
        {mode === 'watermarked' && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, pointerEvents: 'none', opacity: 0.15, fontSize: '20mm', fontWeight: 'bold', transform: 'rotate(-45deg)'
          }}>
            NAMUNA
          </div>
        )}
        <iframe
          ref={iframeRef}
          title="Hujjat ko'rinishi"
          srcDoc={srcDoc}
          onLoad={() => setLoadTick((n) => n + 1)}
          // allow-same-origin (without allow-scripts) keeps contentDocument
          // reachable from this component for the wiring above, while
          // guaranteeing nothing inside the template can execute script.
          sandbox="allow-same-origin"
          style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
        />
      </div>
    );
  }
);

HtmlTemplateRenderer.displayName = 'HtmlTemplateRenderer';
