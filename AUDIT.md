# Smart-Info — Audit & Hardening Prompt

> This file is a working prompt for a future session. Goal: stabilize and polish the existing
> product end-to-end (backend correctness, frontend-backend wiring, UI/UX) BEFORE touching
> payment providers. **Do not modify Payme/Click integration in this pass** — it already has a
> real implementation (webhooks, signature verification, checkout links); leave it alone unless
> explicitly asked. Everything below was found by reading the actual code, with file:line
> references, in the `Smart-info` monorepo (`apps/web` = Next.js app, `packages/db` = Prisma,
> `packages/template-engine` = editor/render schema+components).

---

## 0. Do first — security fixes (small, high-impact)

1. **`passwordHash` is leaked to the client as JSON.** Several Prisma queries do
   `include: { user: true }` / `include: { admin: true }` with no `select`, so the full `User`
   row (including the bcrypt hash) is serialized straight into API responses:
   - `packages/db/src/index.ts` — `getPayments()`, `getPaymentsByUserId()`, `getAiLogs()`,
     `getAdminAuditLogs()`, `getAdminStats()` (`recentUsers`, `recentPayments`, `recentAiLogs`).
   - Reachable via `GET /api/admin/payments`, `GET /api/admin/ai-logs`, `GET /api/admin/stats`,
     `GET /api/admin/audit-log`, and worst of all `GET /api/payments` — a **regular user** can
     fetch their own payment history and get their own password hash back.
   - Fix: replace these `include`s with explicit `select` (there's already a `toSafeUser`
     pattern used correctly elsewhere in the codebase — reuse it here).

2. **Prisma client is not a singleton.** `packages/db/src/index.ts` does
   `export const db = new PrismaClient()` at module scope with no `globalThis` caching guard.
   Under Next dev hot-reload this creates a new client (and connection pool) on every reload and
   will exhaust Postgres connections. Standard `globalThis`-cached singleton fix.

3. **Rate limiting is in-memory and duplicated 3x** (`api/auth/login`, `register`,
   `forgot-password` — each has its own copy-pasted `Map`-based sliding window). Won't survive a
   restart or multi-instance deployment. Extract to one shared module; consider whether it needs
   to move to a persistent/shared store depending on deployment target.

4. **No request-body validation in `apps/web` API routes.** `zod` is already a dependency of
   `packages/template-engine` and used well there (`DocumentSchema`) — it's just never used in
   `apps/web/src/app/api/**`. Routes do ad hoc truthiness checks (e.g. `register/route.ts` never
   validates email format, just presence). Add zod schemas per route, at least for
   auth/register/settings/admin mutation endpoints.

5. **No env var validation at startup** — `DATABASE_URL`, `GEMINI_API_KEY`,
   `PAYME_MERCHANT_KEY`, etc. are only touched lazily on first use. Add a startup check (fail
   fast with a clear error) at least for the vars required for the app to function without
   payments.

---

## 1. Frontend ↔ backend connection issues

- **Admin pages ignore pagination the backend already supports.** `/api/admin/users`,
  `/api/admin/projects`, `/api/admin/payments` all accept `skip`/`take` and return `total`, but
  none of `admin/users`, `admin/projects`, `admin/payments` pages send those params or use
  `total` — they silently cap at the first 50 rows with no page controls. Wire up real
  pagination (or infinite scroll) in the admin UI.
- **`cabinet/settings` phone field is fake.** It's a fully interactive input
  (`useState('90 123 45 67')` with a comment admitting "Keeping mock phone as DB doesn't have
  it"), but `handleSave` never sends it, and `User` has no `phone` column. Either add the column
  + wire it end-to-end, or remove the field until it's real.
- **Fabricated AI telemetry.** `api/translate/route.ts` is a deterministic offline
  transliteration function, not an AI call, but it logs randomized `tokensUsed`/`durationMs`
  into `AiLog` as if it were real. This fake data flows straight into the admin dashboard's AI
  stats and `/admin/ai-logs`. Either log real values only for actual AI calls, or stop writing
  `AiLog` entries for the transliteration path.
- **Silent failure on network errors** in several pages — no `.catch()`/error state:
  `admin/projects/page.tsx` (`loadProjects`), `cabinet/settings/page.tsx` (`handleSave` doesn't
  even check `res.ok`). Add consistent error handling + user feedback (the app already has a
  toast system used in the editor — reuse it instead of native `alert()`/`confirm()`, which
  currently appear in `admin/projects/page.tsx` and `cabinet/settings/page.tsx`).
- **No shared response/DTO types.** Every consumer re-derives shape from Prisma types or `any`
  (`useState<any>` in `editor/page.tsx`, `header.tsx`, `admin/templates/page.tsx`; `.find((t:
  any) => …)` in `cabinet/brand-kit/page.tsx`). Worth introducing shared types for API
  responses so frontend and backend can't silently drift.
- **Chromium spun up fresh per request**, no pooling/caching: `api/projects/[id]/export/route.ts`
  and `.../preview/route.ts` both call `chromium.launch()` on every single PDF export / preview
  request. Fine at low traffic, but will not scale — worth a browser-pool or queued-render
  approach before real usage grows.
- **Unsettled watermark logic** — `preview/route.ts` has a leftover first-person comment
  admitting the watermark compositing approach (sharp vs. render-page-side) was never fully
  decided. Revisit and finalize.

---

## 2. Editor & template engine (core product — treat as priority alongside UI)

- **No undo/redo** in the editor. Every edit mutates `document` state directly with no history
  stack. This is probably the single most noticeable "missing feature" for actual users of an
  editor product.
- **No autosave.** Save only happens on manual button click; no debounce-based background save,
  no "you have unsaved changes" warning on navigation/close.
- Template JSON validation itself is solid (zod `DocumentSchema`, sanitization pipeline in
  `lib/document-content.ts`) — don't rework that, it's a strength.
- Editor and render app already share the same renderer components, so there's no drift risk
  between edit-time and export-time output — also a strength, leave as is.
- AI "fill content" is positional/sequential only (maps AI response to blocks by order, not
  semantically) — fragile if template block order changes. Consider a more robust mapping if AI
  fill becomes a bigger feature.

---

## 3. UI / interface (explicitly high priority for the user)

- **No shared `cn()`/`clsx`/`cva` utility exists**, even though `@radix-ui/react-slot` is
  installed (normally paired with `cva`/`cn` in a shadcn-style setup) — it was never followed
  through. Every component manually concatenates Tailwind classes via template literals. This is
  the root cause of a lot of visual inconsistency risk — introducing a proper `cn()` helper (and
  possibly finishing the shadcn-style setup properly) should be an early step, since it makes
  every subsequent UI fix easier.
- Native `alert()`/`confirm()` dialogs break UX consistency where they appear
  (`admin/projects/page.tsx`, `cabinet/settings/page.tsx`) vs. the nicer toast system already
  built for the editor — replace with the shared toast/dialog components.
- No `error.tsx` error boundaries anywhere under `apps/web/src/app` — an uncaught render error
  anywhere (including the editor) currently falls back to Next's default unstyled error page
  instead of something on-brand.
- Accessibility coverage is inconsistent: some components are done well (`ui/dialog.tsx` has
  proper `role`/`aria-*`, theme toggle has `aria-label`), but large forms elsewhere weren't
  verified for label/input association. Worth a dedicated accessibility pass across
  auth/register/admin forms.
- Loading/empty states are already handled well in several cabinet pages (downloads, payments,
  header session skeleton) — use those as the reference pattern and make sure every other
  data-fetching page/component matches that bar, instead of leaving some pages with silent
  blank states while others have polish.
- General ask from the user: do a full visual/UX pass across the whole app (marketing, auth,
  cabinet, admin, editor) for consistency — spacing, component reuse, responsive behavior on
  mobile — once the `cn()`/shared-component foundation above is in place.

---

## 4. General code health / tech debt

- `any` usage is widespread (30+ sites) — concentrated in `editor/page.tsx`, most API routes'
  `updates: any` pattern, and notably `packages/db/src/index.ts`'s `updateUser(id, data: any)`,
  which bypasses Prisma's own generated types (every other CRUD helper in the same file is
  properly typed). Tighten these incrementally, starting with the DB layer.
- No tests anywhere in the repo (no `*.test.*`, no `*.spec.*`, no `__tests__`). At minimum, add
  coverage for auth flows, ownership checks on project/admin routes, and the document
  sanitization pipeline before it's touched further.
- Seed script (`packages/db/prisma/seed.ts`) creates a fixed, well-known admin credential
  (`admin@smartinfo.uz` / `admin123`) and users on `user123` — fine for dev, but add a safeguard
  so this can never run against a production database.
- `console.log` of a live password-reset link in `forgot-password/route.ts` when SMTP isn't
  configured — intentional dev fallback, but confirm it's disabled/gated in any shared or
  staging environment, since it prints a valid unexpired token to logs.

---

## 5. Explicitly out of scope for this pass

- Payme / Click payment integration (`api/payments/payme`, `api/payments/click`,
  `lib/checkout.ts`) — already implemented with signature verification and webhook handling.
  The only known open item there is a self-flagged comment that checkout URL formats should be
  double-checked against current provider docs, but **do not work on this until the rest of the
  app above is solid**, per explicit instruction.

---

## Suggested order of attack

1. Security quick fixes (§0) — small diffs, high value, do first.
2. Frontend-backend wiring issues that cause silent bugs (§1): pagination, error handling,
   fake AI logs, fake phone field.
3. UI foundation (`cn()`/shared component conventions) then a full visual/UX consistency pass
   (§3) — the user considers this very important.
4. Editor UX gaps: undo/redo, autosave (§2).
5. Code health / tests (§4) as ongoing background work, not a blocker.
6. Payments (§5) — only after the above is done and the user asks for it.
