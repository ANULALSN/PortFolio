# Asset Inventory & Section Mapping

> **Audit Basis:** Direct inspection of `design/assets/` (15 files) and `design/references/` (5 files).

---

## 1. Reference Frames (`design/references/`)

| File Name | Dimensions | Format | Size | Portfolio Section |
| :--- | :--- | :--- | :--- | :--- |
| `01-Hero.png` | `1440 × 1024` | PNG | `1847.4 KB` | Chapter 01 — Hero |
| `02-About.png` | `1440 × 1024` | PNG | `1901.0 KB` | Chapter 02 — The Story (About) |
| `03-Work RE.png` | `1440 × 2364` | PNG | `2193.1 KB` | Chapter 03 — Selected Work |
| `04-Acheivements.png` | `1440 × 1024` | PNG | `1523.2 KB` | Moments that Counted (Achievements) |
| `05 ToolKit.png` | `1440 × 1364` | PNG | `1789.6 KB` | Chapter 05 — Toolkit & In Practice |

---

## 2. Production Assets (`design/assets/`)

### 2.1 Textures, Illustrations & Collage Elements (PNG)

| File Name | Dimensions | Size | Target Section | Visual Role & Placement | Quality / Prep Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Aged Beige Paper Texture.png` | `1672 × 941` | `2868.2 KB` | Global Background | Subtle paper grain overlay across entire site | Warm beige; blend at low opacity over `#ECE9E3` canvas |
| `Handwritten_Design_Thinking_Checklist-removebg-preview.png` | `500 × 500` | `295.8 KB` | Hero (Ch. 01) | Top-left tilted checklist ("Observe, Understand, Design, Iterate") with tape | **Has 1–2px green chroma-key fringe**; defringe before production |
| `Vintage_Torn-Paper_Portrait_on_Green-removebg-preview.png` | `433 × 577` | `284.7 KB` | Hero (Ch. 01) | Foreground monochrome torn-paper portrait on right collage | **Has subtle green edge fringe**; defringe before production |
| `Torn_Coral_Paper_Circle_on_Green-removebg-preview.png` | `500 × 500` | `300.4 KB` | Hero (Ch. 01) & Achievements | Large coral circle behind Hero portrait; also peeks behind *Robotics Trainer IEDC* card | **Has 1–2px green edge fringe**; defringe before production |
| `Torn_Paper_Web_Wireframe_Sketch-removebg-preview.png` | `577 × 433` | `405.8 KB` | Hero (Ch. 01) | Overlaps bottom-right shoulder of Hero portrait | **Has 1–2px green edge fringe**; defringe before production |
| `Sepia_Campus_Sketch_on_Aged_Paper-removebg-preview.png` | `433 × 577` | `578.3 KB` | Hero (Ch. 01) | Mid-layer tilted sketch behind Hero glass card's right edge | Clean edges |
| `Sepia_Ink_Sketch_of_St_Joseph_s_College-removebg-preview.png` | `433 × 577` | `561.2 KB` | Hero (Ch. 01) | Upper-right tilted architectural sketch in Hero collage | Clean edges |
| `Torn_Vintage_Paper_Collage_on_Green-removebg-preview.png` | `577 × 433` | `384.9 KB` | Hero (Ch. 01) | Sprite sheet of 3 torn paper scraps (kraft brown, off-white, tan) used around Hero collage | **Has green edge fringe**; needs cropping into individual scraps + defringing |
| `Vintage_Pressed_Leaf_Sprig_on_Green-removebg-preview.png` | `500 × 500` | `276.7 KB` | Hero, About & Work | Pressed botanical leaf in Hero collage, behind About glass card, and behind *Teasers & Cuts* card | **Has subtle green edge fringe**; defringe before production |
| `Vintage_Ink_Sketch_of_Historic_Courtyard-removebg-preview.png` | `433 × 577` | `541.2 KB` | About (Ch. 02) | Main left-side sketch (person photographing courtyard), tilted counter-clockwise | Clean edges |
| `Orange_Crayon_Scribbles__Star_and_Arrow-removebg-preview.png` | `866 × 288` | `178.7 KB` | About & Achievements | Sprite sheet (scribble, star, arrow). Left scribble peeks behind About sketch & Best Paper Award card | Clean edges; crop/extract individual scribble element for CSS positioning |
| `Local study assistant • ink sketch.png` | `380 × 220` | `12.3 KB` | Toolkit (Ch. 05) | Right-side illustration in "In Practice" footer (laptop with `</>` + coffee mug + books) | Clean transparent PNG |

### 2.2 Vector Icons (`design/assets/*.svg`)

| File Name | ViewBox | Size | Target Section | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `react.svg` | `0 0 24 24` | `2.9 KB` | Toolkit (Ch. 05) | Development card — React icon |
| `nextdotjs.svg` | `0 0 24 24` | `0.3 KB` | Toolkit (Ch. 05) | Development card — Next.js icon |
| `figma.svg` | `0 0 24 24` | `1.1 KB` | Toolkit (Ch. 05) | Creative card — Figma icon |

---

## 3. Missing Assets & Design Specifications

### 3.1 Missing & Resolved Visual Assets
1. **Toolkit Brand Icons (16 of 16 Resolved in `public/assets/icons/`):**
   - Original 3 (`react.svg`, `nextjs.svg`, `figma.svg`) copied from `design/assets/`.
   - 12 authentic brand SVGs fetched from Simple Icons / Devicon (`nodejs.svg`, `express.svg`, `postgresql.svg`, `mongodb.svg`, `java.svg`, `fastapi.svg`, `python.svg`, `claude.svg`, `ollama.svg`, `qdrant.svg`, `premierepro.svg`, `aftereffects.svg`) + `capcut.svg` vector mark.
2. **UI & Category Icons (Resolved via `lucide-react`):**
   - `Code2`, `Database`, `Cpu`, `PlayCircle`, `MapPin`, `ArrowRight`, `ArrowDown` with consistent `1.75` stroke width.
3. **Processed Collage Assets (`public/assets/`):**
   - Original files in `design/assets/` remain untouched.
   - Green chroma-key fringes removed from 6 `-removebg-preview.png` files; sprite sheets cropped into `torn-paper-kraft.png`, `torn-paper-light.png`, `torn-paper-tan.png`, `crayon-scribble.png`, `crayon-star.png`, `crayon-arrow.png`.
4. **Project Preview Thumbnails (Work Section):**
   - `SubZero`, `DeepReveal`, `PM Tool`, `Teasers & Cuts`, `This Portfolio` thumbnails are not in `design/assets/` (placeholders retained until Phase 3/4 Supabase Storage upload).
5. **Green Masking Tape Accent:**
   - Visible on the top-left corner of the courtyard sketch in `02-About.png`, not provided as a standalone file in `design/assets/`.

### 3.2 Missing Design Screens / Specifications
1. **Contact Section & Footer:** Listed in the top nav (`Contact`, `Available`), but no reference PNG exists.
2. **Project Detail / Case Study View & Certificate Modal:** No reference PNG exists for `View Project →` or `View Certificate →` destinations.
3. **Mobile & Tablet Responsive Frames:** Only `1440px` desktop frames are provided.
4. **Exact Figma Numeric Tokens:** Card border-radius, exact blur radius (`px`), shadow spread/alpha, and exact `rgba` glass tint values are visually estimated from references.
