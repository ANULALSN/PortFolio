# Implementation Plan

> **Rule:** Each phase requires user review/approval before proceeding to the next major milestone.

## Phase 1 — Local Design Audit *(Approved)*
- [x] Inspect workspace files, `spec.pdf`, 5 reference frames, and 15 local assets
- [x] Catalog dimensions, formats, edge quality, and missing items
- [x] Define verified vs. estimated design tokens and browser scaling
- [x] Author `docs/DESIGN_SYSTEM.md`, `docs/ASSET_INVENTORY.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md`, `AGENTS.md`
- [x] **Gate:** User approval of Phase 1 audit & missing-item decisions

## Phase 2 — Project Initialization & Design Foundation *(Completed — Awaiting Approval)*
- [x] Initialize Next.js (App Router, TypeScript, Tailwind CSS, ESLint)
- [x] Configure `next/font/google` (`Instrument Serif`, `Inter`, `DM Mono`, `Caveat`)
- [x] Implement centralized CSS variables and Paper & Glass utilities in `app/globals.css`
- [x] Prepare and optimize local assets in `public/assets/` (defringe `-removebg-preview` PNGs, split sprite sheets, obtain 16/16 brand SVGs + `lucide-react`)
- [x] Build core design primitives (`SectionContainer`, `EditorialHeading`, `ChapterLabel`, `GlassSurface`, `PrimaryButton`, `SecondaryButton`, `HandwrittenNote`, `PaperTextureLayer`, `DecorativeAssetLayer`)
- [x] Build temporary `/design-system` preview route and verify `lint`, `tsc`, `build`, and `1440×900` / `375×812` screenshots
- [ ] **Gate:** User approval of Phase 2 design foundation & preview screenshots

## Phase 3 — Public Portfolio Sections (Faithful Reproduction)
### Phase 3A — Hero Section & Shared Navigation *(Approved Baseline)*
- [x] Typed data model & local mock data (`types/portfolio.ts`, `data/portfolio.ts`)
- [x] Shared `FloatingNav` component (`components/layout/FloatingNav.tsx`)
- [x] `HeroSection` (`components/sections/HeroSection.tsx`) wired to `app/page.tsx`
- [x] Verified `lint`, `tsc`, `build`, and screenshots across `1440×1024`, `1440×900`, `1366×768`, `1280×800`, `768×1024`, and `375×812`
- [x] **Gate:** User approval of Phase 3A Hero & Navigation baseline

### Phase 3B — About Section *(Approved Baseline)*
- [x] Recorded mandatory shared layout rules in `AGENTS.md` and `docs/DESIGN_SYSTEM.md`
- [x] Extended `types/portfolio.ts` and `data/portfolio.ts` with `AboutContentData`
- [x] Built `AboutSection` (`components/sections/AboutSection.tsx`) with reversed collage, masking tape, crayon scribble, pressed leaves, overlapping frosted glass card (`rgba(255,255,255,0.30)`, `backdrop-blur-[36px]`, `50px` radius, `box-shadow: none`), 3-column `Instrument Serif` stats, and résumé button
- [x] Integrated `#about` anchor navigation + `IntersectionObserver` scroll-spy in `FloatingNav.tsx`
- [x] Verified `lint`, `tsc`, and screenshots across `1440×1024`, `1366×768`, `1280×800`, `768×1024`, and `375×812`
- [x] **Gate:** User approval of Phase 3B About section & locked frosted glass standard

### Phase 3C — Selected Work (Chapter 03) *(Approved)*
- [x] Locked frosted glass material standard in `AGENTS.md` and `docs/DESIGN_SYSTEM.md`
- [x] Extended `types/portfolio.ts` and `data/portfolio.ts` with CMS-ready `ProjectItem` & `WorkContentData`
- [x] Built `WorkSection`, `FeaturedProjectCard`, `ProjectCard`, `ProjectThumbnail`, and `ProjectLink` reusing `GlassSurface` (`variant="frosted"`) with staggered two-column zigzag layout
- [x] Verified `lint`, `tsc`, scroll-spy (`#work`), and screenshots across desktop, tablet, and mobile
- [x] **Gate:** User approval of Phase 3C Selected Work & independent chapter composition

### Phase 3D — Achievements (Chapter 04 — Recognition) *(Approved)*
- [x] Locked Hero & About compositions and recorded future Hero stop-motion collage animation requirement
- [x] Extended `types/portfolio.ts` and `data/portfolio.ts` with CMS-ready `AchievementItem` & `AchievementsContentData`
- [x] Built `AchievementsSection`, `FeaturedAchievementCard`, and `AchievementCard` matching `04-Acheivements.png`
- [x] **Gate:** User approval of Phase 3D Achievements

### Phase 3E — Toolkit (Chapter 05) *(Approved)*
- [x] Extended `types/portfolio.ts` and `data/portfolio.ts` with CMS-ready `TechnologyItemData`, `ToolkitCategoryData`, `CurrentExplorationData`, and `ToolkitContentData`
- [x] Built `ToolkitSection`, `ToolkitCategoryCard`, `TechnologyItem`, and `CurrentExploration` reusing `GlassSurface` (`variant="frosted"`) and all 16 brand SVGs in `public/assets/icons/`
- [x] **Gate:** User approval of Phase 3E Toolkit

### Phase 3F — Contact & Footer (Chapter 06) *(Completed & Approved)*
- [x] Extended `types/portfolio.ts` and `data/portfolio.ts` with `ContactContentData` (`email: "anulalsn@gmail.com"`, CMS placeholders for social/resume links) and `FooterContentData`
- [x] Built `ContactSection` (`CHAPTER 06 — CONNECTION`), `CopyEmailButton`, and minimal editorial `Footer` wired into `app/page.tsx`
- [x] Verified `"DROP ME A LINE"`, `anulalsn@gmail.com`, copy-to-clipboard confirmation, `"Send an email"`, and `#contact` scroll-spy

## Phase 4 — Supabase Backend & Storage Integration *(In Progress)*
## Phase 4 — Supabase Backend & Storage Integration *(In Progress)*
### Phase 4A — Supabase Foundation *(Completed & Verified)*
- [x] Install `@supabase/supabase-js` and `@supabase/ssr`
- [x] Create browser and server Supabase clients (`lib/supabase/env.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`)
- [x] Prepare `.env.example` and ensure `.env*` / `.env.local` stays excluded from Git
- [x] Design and apply unified draft/published migrations (`supabase/migrations/202612200001_portfolio_schema.sql`, `supabase/migrations/202612200002_rls_and_storage.sql`) with owner-only `content_drafts`, `publish_entity_draft` / `discard_entity_draft` RPCs, `security_invoker` views, and private `portfolio-staging` / `portfolio-documents` storage
- [x] Execute non-destructive SQL security verification (`supabase/tests/rls_security_tests.sql`) against the linked remote project confirming `anon`, non-owner `authenticated`, owner, storage, and RPC isolation
- [x] Create and run one-time local owner initialization script (`scripts/init-owner.mjs`) using in-memory Supabase CLI key retrieval and the Supabase Auth Admin API with public signups disabled (`enable_signup = false`), registering the email-confirmed owner in `public.portfolio_owners`
- [x] **Gate:** Phase 4A verified and closed; ready for Phase 4B when approved

### Phase 4B — Secure Administrator Authentication *(Completed & Verified)*
- [x] Implemented Next.js 16 `proxy.ts` for `@supabase/ssr` session refresh, `/admin/*` & `/preview/*` gating, and `private, no-store` response headers
- [x] Implemented server-only owner authorization (`lib/auth/admin.ts`: `getVerifiedAdmin`, `requireAdmin`, `assertAdmin`) using `connection()` + `supabase.auth.getUser()` + `is_portfolio_owner()`
- [x] Built Paper & Glass `/admin/login` and `/admin` auth shell (`app/admin/login/page.tsx`, `components/admin/LoginForm.tsx`, `app/admin/actions.ts`) with `<Suspense>` boundaries and open-redirect protection
- [x] Verified automated & manual acceptance tests (login, session persistence, logout/cookie invalidation, non-owner denial, zero `Date.now()` dev overlay warnings)

### Phase 4C — Studio Dashboard & CMS Integration *(Completed & Approved)*
- [x] **Phase 4C.1:** Studio Dashboard Foundation (protected layout, Studio sidebar & mobile nav, Overview with real DB counts, protected module placeholders)
- [x] **Phase 4C.2:** Media & Document Library (`/admin/media`, private staging uploads, signed previews, metadata editing, safe deletion, reusable asset picker)
- [x] **Phase 4C.3:** Hero, About, Contact & Footer Editors (`/admin/pages`, private `content_drafts` persistence, `MediaAssetPicker` integration, URL/email validation)
- [x] **Phase 4C.4:** Projects Management (`/admin/projects`, private `content_drafts` persistence, `MediaAssetPicker` cover image selection, ordering, draft discard/delete)
- [x] **Phase 4C.5:** Achievements & Certificates (`/admin/achievements`, private `content_drafts` persistence, `MediaAssetPicker` certificate PDF selection, signed preview, ordering, draft discard/delete)
- [x] **Phase 4C.6:** Toolkit & Current Explorations (`/admin/toolkit`, Categories, controlled-icon Technologies, Current Explorations, parent-child deletion protection)
- [x] **Phase 4C.7A:** Publication Architecture & Dependency Audit (`docs/PUBLICATION_ARCHITECTURE.md` — F-01 explicit clearing, F-02 server-only `/api/documents/[id]` delivery, F-03 scoped `remotePatterns` + unoptimized private previews, F-04 Storage/DB consistency, F-05 individual publication first)
- [x] **Phase 4C.7B:** Private Preview Route (`/preview` with merged drafts, signed staging media, `no-store`, `PortfolioPageView` reuse)
- [x] **Phase 4C.7C:** Private Storage, Media Promotion & Controlled Delivery (`202612210003_private_storage_rls.sql` applied remotely, `/api/documents/[id]`, `/api/media/[id]`, `lib/studio/media-promotion.ts` with concurrency & rollback guards, remote security matrix verified)
- [x] **Phase 4C.7D:** Individual Entity Publication & Discard Controls (`202612210004_publish_explicit_clearing_and_concurrency.sql` applied remotely, `publication_receipts`, shared-reference archival protection, `media_action` + key-presence clearing, `lib/studio/publish.ts`, `PublishControlBar` across all Studio editors)
- [x] **Phase 4C.7E & 4C.8:** Site Settings & Final CMS Completion (`/admin/settings` functional editor for availability, nav links, and global résumé PDF; final Studio route, security, and build verification; public `/` integration deferred to Phase 4D)
- [ ] **Phase 4C.7E:** Public Portfolio Integration (`app/page.tsx` connected to published Supabase queries with `data/portfolio.ts` fallback)
### Phase 4D — Public Portfolio Integration *(Completed & Approved)*
- [x] Seeded approved baseline content from `data/portfolio.ts` into Supabase (`scripts/seed-baseline.mjs`) while preserving existing published records and unpublished drafts
- [x] Implemented cached public loader (`lib/portfolio/public.ts`) using `createPublicSupabaseClient()`, `'use cache'`, `cacheTag("portfolio-public")`, RLS/views (`published_portfolio_sections`, `published_toolkit_items`), and `/api/media/[id]` + `/api/documents/[id]` delivery URLs
- [x] Connected `app/page.tsx` to `getPublishedPortfolioData()` and wired `updateTag("portfolio-public")` + `revalidatePath("/")` in `lib/studio/publish.ts`

## Phase 5 — Owner-Only Admin Publishing & Media Workflows *(Pending)*
- Implement `/admin/login` and `middleware.ts` route protection
- Build section reorderer (`display_order`) and visibility toggles
- Build editors for Hero, About, Work, Achievements, Toolkit, and Contact blocks
- Build file/document uploaders for thumbnails, certificates, and résumé PDF
- Implement Draft → `/preview` → Publish (`revalidatePath('/')`) workflow

## Phase 6 — Motion, Verification & Deployment Readiness *(Completed & Approved)*
- [x] **Phase 5A — Hero Stop-Motion Collage Animation:** Staggered stepped CSS entrance (`steps(5, end)`) across all Hero collage pieces with `prefers-reduced-motion` support and zero layout shift
- [x] **Phase 5B & 5C — Section Scroll Reveals, Micro-Interactions & Liquid Glass Nav:** Subtle once-only IntersectionObserver section reveals, refined button press feedback, project card hover lift, and shared sliding Liquid Glass navbar capsule
- [x] **Phase 6 — Production Readiness:** SEO metadata (`openGraph`, `twitter`, `metadataBase`), `robots.ts`, `sitemap.ts`, `noindex` on `/design-system`, keyboard focus indicators, and final build/smoke verification
