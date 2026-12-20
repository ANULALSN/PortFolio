# Design System Specification — Paper & Glass Portfolio

> **Audit Basis:** `design/spec.pdf` and 5 desktop reference frames in `design/references/` (`1440px` width).  
> **Status:** Phase 3B — Verified source measurements, provisional tokens, and locked Phase 3A layout baseline.

---

## 1. Design Philosophy

- **Theme:** Paper & Glass
- **Core Characteristics:**
  - Editorial serif typography paired with technical monospace labels and handwritten margin notes
  - Vintage collage illustrations with torn-paper edges and subtle paper textures
  - Layered translucent glass surfaces (`backdrop-filter: blur`) overlapping collage elements for depth
  - Restrained colour palette anchored by Vermilion (`#E4572E`) and Warm Graphite (`#6B655C`)
  - Intentional whitespace and consistent chapter-based visual hierarchy

---

## 2. Colour Palette

### 2.1 Verified Brand & Accent Tokens (`design/spec.pdf`)

| Token Name | CSS Variable | Hex Value | Verified Usage |
| :--- | :--- | :--- | :--- |
| **Vermilion** | `--color-vermilion` | `#E4572E` | Hero italic emphasis, primary CTA fill, active nav dot, card action links (`View Project →`), category tags, highlight bar |
| **Warm Graphite** | `--color-graphite` | `#6B655C` | Body copy, handwritten `Note` annotations (`Caveat`), muted secondary text |
| **Muted Sage** | `--color-sage` | `#A8B5A0` | Subtle botanical/natural accent tone in palette & soft ambient card shadows |
| **Slate Blue** | `--color-slate` | `#3E4C6D` | Secondary outlined pill button borders (`About me`, `Download résumé ↓`) |

### 2.2 Estimated Surface, Ink & Glass Tokens (Visually Sampled from References)

> *Note: Exact hex/alpha values were not retrievable via Figma MCP due to Starter plan limits and are estimated from the 5 reference PNGs.*

| Token Name | CSS Variable | Estimated Value | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas Base** | `--color-canvas` | `#ECE9E3` | Base background behind `Aged Beige Paper Texture.png` |
| **Ink Primary** | `--color-ink` | `#141413` | Primary serif headings, nav labels, card titles |
| **Glass Surface** | `--color-glass-bg` | `rgba(244, 241, 236, 0.72)` | Hero, About, Work, Achievement, Toolkit, and Nav glass surfaces |
| **Glass Surface (Elevated)** | `--color-glass-elevated` | `rgba(255, 255, 255, 0.65)` | Active nav pill (`Work`, `About`, `Available`) |
| **Glass Border** | `--color-glass-border` | `rgba(255, 255, 255, 0.6)` | Subtle crisp inner/outer edge on translucent cards |
| **Hairline Divider** | `--color-divider` | `rgba(107, 101, 92, 0.22)` | Stat separators (About), card internal dividers (Toolkit), section rules |
| **Ambient Vermilion Glow** | `--color-glow-vermilion` | `rgba(228, 87, 46, 0.18)` | Soft radial blur behind featured Work, Achievement, and Toolkit cards |
| **Ambient Sage Glow** | `--color-glow-sage` | `rgba(168, 181, 160, 0.28)` | Soft radial blur behind *Teasers & Cuts* and About glass card |

---

## 3. Typography & Browser Scaling

### 3.1 Verified Source Measurements (`design/spec.pdf` @ 1440px Reference Frame)

All Figma text styles use **Automatic** line height.

| Style Name | Font Family | Weight | Source Size | Letter Spacing | Transform / Color |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero** | `Instrument Serif` | Regular (`400`) | `104px` | `0%` | Ink Primary (`#141413`) |
| **Hero Italic** | `Instrument Serif` | Italic (`400`) | `100px` | `0%` | Vermilion (`#E4572E`) |
| **Label** | `DM Mono` | Regular (`400`) | `20px` | `8%` (`0.08em`) | Uppercase |
| **Note** | `Caveat` | Regular (`400`) | `26px` | `0%` | Warm Graphite (`#6B655C`) |
| **Body** | `Inter` | Regular (`400`) | `28px` | `0%` | Warm Graphite (`#6B655C`) |
| **Button** | `Inter` | Medium (`500`) | `24px` | `0%` | Primary: `#FFFFFF` / Secondary: `#141413` |

### 3.2 Browser Scaling Strategy (Anchored to 1440px Reference Frames)

The reference frames are **1440px wide**. Original `spec.pdf` typography sizes and proportions are anchored at `1440px` via `clamp()`, while Hero/About laptop stages apply section-scoped proportional scaling (~`8–10%` breathing room) without modifying global tokens. Sections allow natural vertical scrolling with no fixed viewport height clipping.

---

## 4. Layout, Spacing & Shared Navigation Baseline (Locked in Phase 3A)

- **Single Shared Navbar:** `FloatingNav` is mounted once in the public layout (`518px × 58px` desktop, `16px` Inter, `28px` item gap, `9px` Vermilion dot, `38px` `Available` pill, `30px` top offset). Never duplicate or resize per section.
- **Desktop Stage & Margins:** Sections align to `max-w-[1340px]` with consistent horizontal padding and continuous `PaperTextureLayer` background without seams or abrupt dividers.
- **Independent Chapter Architecture:**
  - **Viewport Chapters (`HeroSection`, `AboutSection`):** On `lg+`, centered inside `min-h-[100svh]` (`pt-[88px] pb-6`) using a viewport-height-aware proportional stage (`w-[min(100%,1340px,calc((100svh-112px)*1.72))] aspect-[1340/780]`) with CSS container-query scaling (`@container`) so all cards, illustrations, and buttons fit cleanly inside `650px`–`1024px` browser heights with zero spillover into adjacent chapters. Mobile/tablet (`< lg`) uses natural stacked flow.
  - **Content-Driven Chapters (`WorkSection`, `ToolkitSection`, `ContactSection`):** Natural vertical flow (`scroll-mt-24`) with staggered editorial columns, 2×2 category cards, or centered frosted contact card on desktop (`md+`) collapsing cleanly on mobile. Toolkit technology labels use `DM Mono` alongside `26×26px` brand SVGs and `lucide-react` category badges (`strokeWidth={1.75}`). Contact (`CHAPTER 06 — CONNECTION`) pairs `"Say hello!"` directly on the paper canvas with `pressed-leaf.png` diffusion, `"DROP ME A LINE"`, `Instrument Serif` email + copy button, and `"Send an email"` Vermilion CTA.
- **Anchor Scrolling:** All target sections include `scroll-mt-24` to clear the fixed floating navbar.
- **Breakpoints:** Mobile (`< 768px`), Tablet (`768px – 1023px`), Desktop (`>= 1024px`).

---

## 5. Surfaces, Borders, Shadows & Glass Effects

### 5.1 Locked Frosted Glass Material (`GlassSurface` `variant="frosted"`)
Authoritative material standard for portfolio cards (verified from Figma About card `837 × 612px` and calibrated in CSS):
- **Layer Opacity:** `100%`
- **Fill:** `#FFFFFF` at `30%` opacity (`rgba(255, 255, 255, 0.30)`)
- **Backdrop Blur:** Tailwind `backdrop-blur-[36px]` (calibrated to visually match Figma's `Background blur: 28` without LightningCSS stripping the unprefixed property)
- **Drop Shadow:** Disabled (`box-shadow: none`)
- **Saturation / Brightness:** None (no extra filter adjustments)
- **Corner Radius:** `50px` (`rounded-[50px]`) for large content cards; proportional smaller radii (`rounded-[28px]` / `rounded-[34px]`) for compact/mobile cards
- **Stroke (Provisional):** `1px solid rgba(255, 255, 255, 0.65)` until exact Figma linear-gradient stroke stops are supplied.

### 5.2 Provisional Surface & Texture Tokens (Estimated from References)
- **Default Glass Card (`.glass-surface`):** `background: var(--color-glass-bg)`, `backdrop-filter: blur(20px) saturate(120%)`, `border: 1px solid var(--color-glass-border)`, `box-shadow: var(--shadow-glass)`.
- **Paper Texture Overlay:** `Aged Beige Paper Texture.png` rendered once globally (`opacity: 0.28`, `mix-blend-mode: multiply`).
