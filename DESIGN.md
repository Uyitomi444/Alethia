# Alethia — Landing Page Design Specification

**Product:** Alethia — Nigeria's first recurring psychiatric fitness-for-duty certification platform
**Owner:** Chorus Technology Limited (Lagos, Nigeria)
**Audience:** Military/police command staff, agency directors (NPF, NSCDC, DSS), private security executives (ALPSPN), clinical directors
**File:** `Alethia.dc.html`
**Document purpose:** A complete, assumption-free record of every visual and structural decision on the landing page. Anyone should be able to rebuild the page from this document alone.

---

## 1. Design Principles

The page is deliberately **institutional, authoritative, clinical, and defensible**. It rejects consumer/startup tropes: no cartoon imagery, no pastel colours, no bouncy rounded buttons, no gradients-as-decoration, no emoji.

Concrete rules that enforce the tone:

- **Sharp corners.** Buttons and badges use a `2px` border-radius; content cards use `3px`. Nothing is pill-shaped or heavily rounded.
- **Hairline dividers as structure.** Card grids are separated by real `1px` gaps that expose a grey backing colour (`#e2e5e3`), producing crisp "ledger" lines rather than drop shadows. **No box-shadows are used anywhere on the page.**
- **Numbered sections.** Each major section carries a monospaced-feeling index label (`01 — WHY NOW`, `02 — THE CBT CENTER MODEL`, etc.) in uppercase with wide letter-spacing, reinforcing a documented, procedural feel.
- **Alternating light/dark rhythm.** Sections alternate between off-white and near-black backgrounds to segment the narrative and give the dark sections (hero, how-it-works, final CTA) commanding weight.

---

## 2. Colour Palette

All colours are used exactly as listed below. Hex values are authoritative.

### Core brand & neutrals

| Token / role | Hex | Where used |
|---|---|---|
| **Primary green (Emerald)** | `#1B7339` | Primary buttons, logo reticle (light contexts), section index labels, links, active FAQ sign, "One-time" stat |
| **Link hover green** | `#12562b` | `a:hover` colour |
| **Hero/CTA background (deepest)** | `#0d1210` | Hero `<header>` background, final-CTA section background |
| **Dark section background** | `#121814` | "How it works" section, footer background |
| **Near-black text** | `#121814` | Default body text colour, headings on light backgrounds, nav wordmark |
| **Off-white page background** | `#F8F9FA` | Global `body` background, text colour on dark sections |
| **Light-grey section band** | `#eef0ef` | "Agencies" section background |

### Greys (text & borders on light backgrounds)

| Role | Hex |
|---|---|
| Secondary body text | `#4a514c` |
| Muted body text (card paragraphs) | `#6a716c` |
| Sub-label / tertiary text | `#5c635e` |
| Faint caption / disclaimer text | `#8a908c` |
| Hairline border / card gap backing | `#e2e5e3` |
| Outline-button border (light) | `#c9cdca` |
| Placeholder label text | `#9aa19c` |
| Nav link text | `#3a413c` |

### Text & accents on dark backgrounds

| Role | Hex |
|---|---|
| Light green accent (on dark) | `#5fd18a` — used for the hero status dot, hero badge text, "02" index label, "STEP" labels, footer reticle |
| Primary paragraph on dark | `#b9beba` (hero), `#b0b6b1` (how-it-works & CTA) |
| Card paragraph on dark | `#a7ada9` |
| Muted stat caption on dark | `#8a908c` |

### Muted status accents (Problem section only)

These communicate risk without alarm, kept deliberately desaturated:

| Meaning | Hex |
|---|---|
| Neutral/positive (green) — "One-time" | `#1B7339` |
| Muted amber — "Undefensible" | `#b8791f` |
| Muted red — "Unmonitored" | `#b83a2f` |

### Alpha / overlay values (on dark backgrounds)

- Grid-line overlay: `#ffffff08` (subtle white at ~3% opacity), tiled at `52px × 52px`.
- Hero badge border `#1B733966`, badge fill `#1B73391a`, status-dot glow `#5fd18a33`.
- Reticle decoration rings: `#1B733955`, `#1B733944`, `#1B733966` (dashed), axis lines `#1B733933`.
- Dark-card border `#ffffff1a`, dark-card fill `#ffffff08`.
- Dark-section dividers: `#ffffff14`, `#ffffff10`, outline-button border on dark `#ffffff33`.

---

## 3. Typography

Two Google Fonts, loaded via a single stylesheet link with `preconnect` hints.

- **Display / headings — `Space Grotesk`** (weights 400–700). Used for the wordmark, all `h1`/`h2`, stat numbers, card titles, step labels, FAQ questions, and the `+ / −` FAQ signs. Chosen for its technical, engineered character — authoritative without being decorative.
- **Body / UI — `Inter`** (weights 400–700). Global default (`body { font-family:'Inter' }`). Used for all paragraphs, nav, buttons, captions, and labels.

### Type scale (exact values as built)

| Element | Font | Weight | Size | Line-height | Letter-spacing |
|---|---|---|---|---|---|
| Hero H1 | Space Grotesk | 700 | 64px | 1.04 | −0.02em |
| Final-CTA H2 | Space Grotesk | 700 | 46px | 1.08 | −0.02em |
| Section H2 (standard) | Space Grotesk | 700 | 40px | 1.1 | −0.015em |
| Agencies H2 | Space Grotesk | 700 | 30px | — | −0.01em |
| Stat numbers (hero) | Space Grotesk | 700 | 30px | — | — |
| Problem stat words | Space Grotesk | 700 | 34px | — | — |
| Card / step title | Space Grotesk | 600 | 18–20px | 1.15 | — |
| FAQ question | Space Grotesk | 600 | 18px | — | — |
| Wordmark "ALETHIA" | Space Grotesk | 700 | 19px (nav) / 16px (footer) | 1 | 0.14em |
| Hero paragraph | Inter | 400 | 19px | 1.6 | — |
| Section intro paragraph | Inter | 400 | 17px | 1.65 | — |
| FAQ answer | Inter | 400 | 15.5px | 1.7 | — |
| Card body paragraph | Inter | 400 | 14–14.5px | 1.6 | — |
| Section index label | Inter | 600 | 12px | — | 0.18em |
| Hero badge label | Inter | 600 | 11.5px | — | 0.14em |
| Nav links | Inter | 500 | 13.5px | — | — |
| Buttons | Inter | 600 | 13–15px | — | — |
| Sub-tag "by Chorus…" | Inter | 400 | 10px | — | 0.06em |
| Footer legal line | Inter | 400 | 11.5px | — | — |

`text-wrap: balance` is applied to the hero H1; `text-wrap: pretty` to all long paragraphs, so line breaks stay even.

---

## 4. Logo / Identity Mark

The brand mark is a **crosshair reticle** rendered as inline SVG on a `40×40` viewBox (displayed at 38px in nav, 34px in footer). It stands in for the specified "brain silhouette inside a circular crosshair reticle" — the reticle is drawn geometrically; the brain silhouette is a placeholder to be supplied.

Construction:
- Outer ring: `circle r=17`, stroke `1.4`.
- Inner ring: `circle r=9`, stroke `1.4`.
- Centre dot: filled `circle r=2.2`.
- Four crosshair ticks: `line` segments crossing top, bottom, left, right of the outer ring.
- Colour is `#1B7339` (emerald) in the nav on light ground, and `#5fd18a` (light green) in the footer on dark ground.

The wordmark sits to the right: **ALETHIA** (Space Grotesk 700, all-caps, `0.14em` tracking) over the sub-tag **by Chorus Technology Limited**.

---

## 5. Buttons & Interactive Elements

All buttons are `2px` radius, `600` weight, and never change shape on hover.

| Button | Context | Fill | Text | Border | Padding |
|---|---|---|---|---|---|
| **Solid primary** ("Schedule Agency Pilot") | Nav | `#1B7339` | `#fff` | none | 10px 18px |
| **Outline secondary** ("Psychiatrist / Proctor Login") | Nav | transparent | `#121814` | `1px #c9cdca` | 9px 16px |
| **Hero primary** ("Schedule an Agency Pilot →") | Hero (dark) | `#1B7339` | `#fff` | none | 15px 28px |
| **Hero ghost** ("See the CBT Center Model") | Hero (dark) | transparent | `#F8F9FA` | `1px #ffffff33` | 15px 28px |
| **CTA primary** ("Schedule Agency Pilot") | Final CTA (dark) | `#1B7339` | `#fff` | none | 15px 30px |
| **CTA ghost** ("Speak to a Clinical Director") | Final CTA (dark) | transparent | `#F8F9FA` | `1px #ffffff33` | 15px 30px |

Button groups are laid out with `display:flex; gap:14px; flex-wrap:wrap` so they reflow cleanly and spacing survives edits (no margin-based spacing between siblings).

**Links:** default `#1B7339`, hover `#12562b`, no underline. Text selection highlight is emerald (`#1B7339`) with white text.

**FAQ accordion:** each row is a full-width `<button>` (transparent, no border, `cursor:pointer`) showing the question and a Space-Grotesk `+` / `−` sign in emerald. Clicking toggles that row open and closes any other (single-open behaviour). The answer panel animates via `max-height` transition (`0px` → `400px`, `0.35s ease`). First row (`open: 0`) is open on load.

---

## 6. Layout System

- **Content width:** major sections are capped at `max-width:1240px`, centred, with `32px` horizontal padding. FAQ and final-CTA copy are narrowed to `900px` for readability.
- **Vertical rhythm:** standard section padding is `96px` top/bottom (`80px` for the agencies band).
- **Grids:** all card grids use `grid-template-columns: repeat(auto-fit, minmax(Npx, 1fr))` so they collapse responsively — `250px` (problem), `220px` (steps), `320px` (safeguards, 2-col), `150px` (agencies). Gaps are either `1px` (hairline-divider grids) or `16–64px`.
- **Nav** is `position:sticky; top:0` with a translucent `rgba(248,249,250,0.88)` background and `backdrop-filter: blur(12px)`, plus a `1px #e2e5e3` bottom border. Left cluster (logo) and right cluster (CTAs) are pushed apart with `margin-left:auto`.
- Root wrapper sets `max-width:100%; overflow-x:hidden` to prevent horizontal scroll from the hero's off-canvas decoration.

---

## 7. Section-by-Section

1. **Navigation (sticky).** Logo + wordmark left; outline "Psychiatrist / Proctor Login" and solid "Schedule Agency Pilot" right. *(The centre nav-link row exists in markup but is currently empty per user edit.)*
2. **Hero (dark `#0d1210`).** Tiled grid overlay + an off-canvas decorative reticle in the top-right (three rings, the innermost `dashed` and slowly rotating). Green status badge → H1 **"Certify the mind behind the trigger."** → supporting paragraph → two CTAs → a stat row (`36` states, `100%` proctored, `NDPA` compliant) separated by a top hairline.
3. **Problem — "01 Why Now" (light).** Heading + intro, then a 3-up hairline grid using muted status colours: **One-time** (green), **Undefensible** (amber), **Unmonitored** (red).
4. **How it works — "02 The CBT Center Model" (dark `#121814`).** 4 numbered step cards (Agency Scheduling → Biometric Check-In → Proctored Assessment → Clinical Certification) on translucent dark cards. *(An earlier chip row of facts was removed per user edit.)*
5. **Clinical Safeguards — "03" (light).** Two-column: left = heading, intro, and a striped placeholder for the clinical review dashboard; right = 4 stacked hairline cards (human-certified verdicts, escalation-not-sanction, standardised instruments, full audit trail).
6. **Agencies — "04" (grey band `#eef0ef`).** Centred heading + 5 sector cards (NPF, NSCDC, DSS, ALPSPN, clinical governance boards) with an independence disclaimer.
7. **FAQ — "05" (light).** Five-question accordion (see §5).
8. **Final CTA (dark `#0d1210`).** Centred "Run a pilot with your agency." + two CTAs.
9. **Footer (dark `#121814`).** Reticle + wordmark + Lagos tagline left; NDPA/governance/portal/contact links right; centred legal line with a disclaimer that Alethia is not emergency clinical care.

---

## 8. Motion

Motion is minimal and purposeful:
- **`sweep`** keyframe: the innermost dashed reticle ring in the hero rotates 360° over `34s` (linear, infinite) — a slow "scanning" gesture.
- **FAQ** `max-height` transition, `0.35s ease`.
- A `riseIn` keyframe is defined for staggered entrance reveals (available for use).

No parallax, no scroll-jacking, no auto-playing carousels.

---

## 9. Imagery & Placeholders

All imagery is pending real assets. Placeholders use a diagonal striped fill (`repeating-linear-gradient(45deg, #f1f3f2 / #f8f9fa`, 10px bands) with a monospace-style Space Grotesk label in brackets, e.g. `[ CLINICAL REVIEW DASHBOARD — PLACEHOLDER ]`. The logo mark's brain silhouette is likewise to be supplied. Replace placeholders with: real logo mark, CBT-center / workstation photography, and the clinical review dashboard screenshot.

---

## 10. Accessibility & Content Notes

- Copy uses Nigerian institutional vocabulary (NPF, NSCDC, DSS, ALPSPN, JAMB-style CBT centers, NDPA) intentionally.
- Body text on light backgrounds meets contrast against `#F8F9FA`; text on dark uses off-white / light-grey values chosen to stay legible.
- Buttons are real `<a>` / `<button>` elements; the FAQ toggle inherits font and is keyboard-focusable.
- Hit areas on buttons meet comfortable minimum padding.
