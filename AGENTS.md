# AGENTS.md — Workspace Engineering & Design Rules

## 1. Design Fidelity ("Paper & Glass")
- **Do not redesign** the portfolio or introduce generic SaaS aesthetics (no neon gradients, harsh dark-mode cards, or stock icon packs replacing provided collage art).
- **Use original local assets** from `design/assets/` (staged into `public/assets/`). Never generate replacement illustrations when original assets exist.
- **Never use full reference screenshots** (`design/references/*.png`) as page or section backgrounds.
- **Preserve depth & layering:** Glass cards (`backdrop-blur-[36px]`) must sit *over* collage edges where shown in the references so subtle colour/shape bleed-through occurs naturally.
- **Locked Frosted Glass Material:** All portfolio cards use the centralized `GlassSurface` (`variant="frosted"`) material: `rgba(255, 255, 255, 0.30)` fill, Tailwind `backdrop-blur-[36px]`, `1px solid rgba(255, 255, 255, 0.65)` border, `100%` layer opacity, `box-shadow: none`, no saturation/brightness overrides, `50px` radius for large cards, and proportional smaller radii for compact cards. Do not revert to semi-transparent paper overlays.

## 2. Typography & Colour Discipline
- Always use CSS variables defined in `app/globals.css` (`--color-vermilion`, `--color-graphite`, `--color-sage`, `--color-slate`, etc.).
- Preserve font pairings:
  - `Instrument Serif` (Regular & Italic Vermilion) for display headings
  - `DM Mono` (uppercase, `0.08em` tracking) for chapter labels & tags
  - `Caveat` (Warm Graphite) for tilted margin notes
  - `Inter` for body copy & pill buttons

## 3. Shared Layout & Navigation Rules (Locked Baseline)
- **Single Shared Navbar:** Mount `FloatingNav` once in the public page/layout. Never recreate, duplicate, or resize the navbar for individual sections.
- **Locked Navbar Dimensions (Desktop):** ~`518px` width, `58px` height, `16px` font size, `28px` item gap, `9px` Vermilion indicator, `38px` `Available` pill, `30px` top offset.
- **Consistent Container & Rhythm:** Use `max-w-[1340px]` desktop stage width, consistent outer margins and responsive breakpoints (`lg` = 1024px+), and a continuous `PaperTextureLayer` background without seams, dividers, or scroll snapping.
- **Independent Chapter Composition:**
  - *Viewport Chapters* (`HeroSection`, `AboutSection`): On `lg+`, use `min-h-[100svh]` with `88px` top navbar clearance and a viewport-height-aware proportional stage (`min(100%, 1340px, calc((100svh - 112px) * 1.72))`) so the entire glass card, primary illustration, and buttons fit cleanly within `650px`–`1024px` laptop/desktop heights without spilling into adjacent sections. On `< lg`, use natural content height and scrolling.
  - *Content-Driven Chapters* (`WorkSection`, `ToolkitSection`): Use natural vertical flow (`scroll-mt-24`) with consistent horizontal margins and self-contained decorative boundaries.
- **Anchor Scrolling:** Sections must account for the fixed floating navbar (`scroll-mt-24`) when scrolled via anchor links.
- **Locked Hero & About Baselines:** `HeroSection.tsx` and `AboutSection.tsx` layouts and proportions are locked. Preserve all independent `DecorativeAssetLayer` elements and their positioning architecture for a future stop-motion-inspired collage assembly animation (staggered arrival, stepped motion, subtle rotations settling into exact approved positions).

## 4. Architecture & Code Quality
- **Stack:** Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage).
- **Server-first:** Fetch published data in Server Components; isolate interactive client state (nav scroll spy, admin editors, drag/reorder) in dedicated Client Components.
- **Security:** Never expose Supabase `service_role` keys to the client. Enforce owner-only access via Supabase Auth + RLS policies on every table and storage bucket.
- **Documentation:** Update `docs/DESIGN_SYSTEM.md`, `docs/ASSET_INVENTORY.md`, or `docs/ARCHITECTURE.md` whenever tokens, assets, or schema change.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
