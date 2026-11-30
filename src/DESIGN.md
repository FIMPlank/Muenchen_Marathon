# CHRISTKINDL MARATHON · Design system v2

**Concept:** the Christmas-market crawl staged as a big-city race. Premium sports branding
(Nike Run Club, On, Berlin Marathon) crossed with an editorial magazine (Monocle, The Gentlewoman).
Stops are **checkpoints**, Glühwein is the **Verpflegung** (refreshment station), every person has
a **race bib** (start number = join order), check-in times are **splits**, the leaderboard is the
**official results sheet**. Munich: Weißblau sky blue, the Bavarian lozenge, Frauenkirche, night.

Tokens/utilities: `src/index.css`. Brand primitives: `src/components/brand/*`, `src/components/ui/*`,
helpers: `src/lib/brand.ts` (bibNumbers, formatBib, courseKm, formatKm, clock, EVENT).

## Colour (dark-first: it's used outdoors at night)
| token | use |
|---|---|
| `ink-950…500` | backgrounds → raised surfaces (cool near-black) |
| `paper` / `paper-dim` | primary text, inverted surfaces (bibs, active nav, selected chips) |
| `muted` / `faint` | secondary / tertiary text |
| `race-500` (Glühwein red) | THE action colour: primary buttons, current checkpoint, active marker, index numbers. Use sparingly. |
| `sky-400/500` (Weißblau) | progress, done, live, "you are here" |
| `gold-400` | medals & achievements ONLY (podium, 4/4 treats, finish) |
Never use gradients for text. No glows except the current checkpoint / SOS.

## Typography (Archivo variable width + Instrument Serif)
- `font-display`: wide 125%, 850, UPPERCASE, tight leading. Headlines, wordmark, names on bibs. Big!
  Screen titles `text-[clamp(2.3rem,8vw,4.2rem)]`; desktop hero can go to 7rem+.
- `font-condensed`: 72% width, 700, UPPERCASE, tracked. Buttons, tabs, labels, table heads.
- `numeral`: heavy tabular numbers for bibs, scores, splits, counters. Make numbers BIG.
- `eyebrow`: small tracked kicker. Pair with an index: `SectionHeader index="02" kicker="…" title="…" lead="…"`.
- `font-serif`: Instrument Serif italic for leads, captions, quotes, empty states, secondary lines.
Hierarchy = size contrast: huge display + tiny condensed labels + serif lead.

## Layout
- Phone: single column, `px-4`, header + bottom dock float (content padded by `--chrome-top/bottom`).
- ≥768px: side rail (`SideRail`), no header/dock; content gets `--chrome-top: 28px`.
- ≥1024/1280px: **use the width**: multi-column grids, sticky side columns, editorial asymmetry
  (e.g. 7/5 split, big number column + list). Never just a stretched phone column.
- Scroll screens are wrapped in a `max-w-[1240px]` container by App.tsx.
- Hairline rules (`rule`) and numbered sections create rhythm; radius 1.25rem for cards, pills for buttons/chips.

## Components
- Buttons: `btn-primary` (race red) · `btn-paper` (inverted) · `btn-outline` · `icon-btn`. ≥56px tall.
- Chips: `chip` / `chip-on` (paper inverted). Surfaces: `surface`, `surface-raised`, `surface-paper`, `chrome` (over map).
- Brand: `<Wordmark/>`, `<Mark/>`, `<RaceBib profile bib size/>`, `<CoursePoster stops statuses route/>`,
  `<SectionHeader/>`, `<Stat value of label tone size/>`. Icons: lucide-react only, stroke ~2.
- Motion: `stagger` (+ `style={{'--i': n}}`) for entrances, `pressable` on custom tappables,
  `animate-pop` for checks, `animate-draw` for SVG paths. Respect reduced motion (global).
- Legacy class names (`btn-gold`, `card`, `glass`, `night-*`, `gold-*` as accent, `pine-*`, `snow`, `mist`)
  still compile but are aliases. **New code must use the v2 names.**

## Non-negotiables
Glove-sized targets (≥56px primary, ≥44px dense) · contrast AA at night · keep every data-testid ·
no new dependencies · German strings via `useT()` (`src/i18n/strings.ts`).
