# Design System — Stadion Engine

> [Português](design-system.md) | **English**

Visual foundation for the desktop app (`apps/desktop`). No `packages/ui` package in this phase — see [ADR 0006](adr/0006-design-system.en.md).

## Principles

1. **Pitch-first:** the background evokes a night pitch; the UI is a sports manager, not a generic dashboard.
2. **Chalk on turf:** light text (`chalk`) on deep green (`pitch` / `pitch-deep`).
3. **Accent only when it matters:** lime (`accent`) for CTAs, active tabs, numeric highlights, and selected state — not decoration.
4. **Tabular numbers:** tables and scorelines use `font-variant-numeric: tabular-nums`.
5. **Compound brand:** always “Stadion Engine” (ADR 0001), display uppercase in the brand bar.
6. **New styles via tokens only:** new classes reference CSS variables; no loose hex outside `:root`.

## Where tokens live

Source of truth: [`apps/desktop/src/styles.css`](../apps/desktop/src/styles.css) (`:root`).

Fonts load from [`apps/desktop/index.html`](../apps/desktop/index.html).

## Brand / channel

YouTube channel: **Stadion TV** — support line: **Stadion Engine**.

Approved mark (avatar / logo): [`design/logo-youtube-channel.jpg`](../design/logo-youtube-channel.jpg)

Channel banner: [`design/banner-youtubechannel.jpg`](../design/banner-youtubechannel.jpg) — **2560×1440**; full lockup inside the center safe area (~1546×423, “visible on all devices”).

Watermark (transparent PNG):

- Lockup: [`watermark-stadion-tv.png`](../design/watermark-stadion-tv.png) (512) / [`-256`](../design/watermark-stadion-tv-256.png) / [`-128`](../design/watermark-stadion-tv-128.png)
- Icon only: [`watermark-icon.png`](../design/watermark-icon.png) (best for video corner / YouTube brand watermark)
- Soft 70%: [`watermark-stadion-tv-soft.png`](../design/watermark-stadion-tv-soft.png)

- Icon: abstract stadium bowl (2 chalk arcs + lime trapezoid at center) — **multi-sport**, no football pitch, no ball
- Wordmark: condensed uppercase `STADION TV` in chalk
- Support: smaller `Stadion Engine`, open tracking, muted tone
- Background: solid pitch-deep; accent only on the icon emphasis point

## Palette

| Token          | Hex / value                 | Use                       |
| :------------- | :-------------------------- | :------------------------ |
| `--pitch`      | `#0f241c`                   | Dark green base           |
| `--pitch-deep` | `#0a1813`                   | Deep background, inputs   |
| `--turf`       | `#1f6b45`                   | Mid green (identity name) |
| `--chalk`      | `#e8f0e4`                   | Primary text              |
| `--mute`       | `#9bb3a6`                   | Secondary text, labels    |
| `--accent`     | `#d2f26b`                   | CTA, active, highlight    |
| `--line`       | `rgba(232, 240, 228, 0.14)` | Borders                   |
| `--danger`     | `#ff8f7a`                   | Errors / critical status  |
| `--panel`      | `rgba(14, 32, 26, 0.92)`    | Panel surfaces            |

Semantic aliases (same values): `--color-bg` → pitch-deep, `--color-fg` → chalk, `--color-muted` → mute, `--color-accent` → accent, `--color-border` → line, `--color-danger` → danger, `--color-surface` → panel.

### Pitch (L3 visualizer)

| Token           | Hex       | Use          |
| :-------------- | :-------- | :----------- |
| `--pitch-grass` | `#1f6b3a` | SVG grass    |
| `--pitch-home`  | `#f4d35e` | Home markers |
| `--pitch-away`  | `#4cc9f0` | Away markers |

## Typography

| Role            | Family                  | Token            | Use                            |
| :-------------- | :---------------------- | :--------------- | :----------------------------- |
| Body / UI       | IBM Plex Sans           | `--font-ui`      | Text, controls, tables         |
| Display / brand | Archivo Narrow          | `--font-display` | Brand bar, positions (`.pos`)  |
| Label           | UI, uppercase, ~0.75rem | —                | Field labels and table headers |
| Numeric         | UI + tabular-nums       | —                | Scoreline, P/W/D/L, CA         |

## Spacing and radius

| Token         | Value            |
| :------------ | :--------------- |
| `--space-1`   | `0.25rem` (4px)  |
| `--space-2`   | `0.5rem` (8px)   |
| `--space-3`   | `0.75rem` (12px) |
| `--space-4`   | `1rem` (16px)    |
| `--space-5`   | `1.5rem` (24px)  |
| `--radius-sm` | `0.25rem`        |
| `--radius-md` | `0.4rem`         |

## CSS primitives (visual contract)

Classes in `styles.css` — **not** React components yet:

| Class                                           | Role                                        |
| :---------------------------------------------- | :------------------------------------------ |
| `.btn`                                          | Primary CTA (accent fill)                   |
| `.panel`                                        | Bordered surface with padding               |
| `.tab` / `.tabs` / `.sub-nav`                   | Tab navigation (pill; accent when selected) |
| `.field`                                        | Label + input/select                        |
| `.table`                                        | Standings / data table                      |
| `.brand-bar`                                    | Brand header (lobby / legacy)               |
| `.controls`                                     | Simulation strip (lobby setup)              |
| `.status` / `.status.error`                     | Progress or error feedback                  |
| `.app-shell` / `.shell-main` / `.shell-content` | In-game FM layout (sidebar + main)          |
| `.sidebar` / `.sidebar-link`                    | Observer side navigation                    |
| `.title-bar`                                    | Season context + Continue / Save            |
| `.screen-title`                                 | Display title per screen                    |
| `.inbox-row` / `.inbox-detail`                  | News list and detail                        |
| `.home-panel` / `.home-grid`                    | Dense Home blocks                           |

When polishing the UI, reuse (or extend) these classes instead of inventing new surfaces.

## Skins / plugins

Skins do **not** swap React layout — they only override allowlisted CSS tokens. Contract and threats: [ADR 0007](adr/0007-skin-plugins.en.md).

Pack v1:

```text
my-skin/
  manifest.json
  tokens.css    # or tokens.json
```

Allowlist (names): `--pitch`, `--pitch-deep`, `--turf`, `--chalk`, `--mute`, `--accent`, `--line`, `--danger`, `--panel`, `--color-*`, `--pitch-grass`, `--pitch-home`, `--pitch-away`, `--font-ui`, `--font-display`, `--space-*`, `--radius-*`.

Desktop applies via `#stadion-skin` on `:root` and may persist validated CSS in `localStorage`. A future external editor exports the same schema.

## Anti-patterns

- Purple / glow / generic “AI UI” glassmorphism
- Light mode in this phase (`color-scheme: dark` fixed)
- Decorative cards with no interaction
- Floating badges / overlays on the pitch visualizer
- Literal hex in component rules (except definitions in `:root`)
- System / Inter / Roboto as the product default typeface

## Next steps (out of this foundation)

- Extract React primitives or `packages/ui` only when a second UI surface exists
- Polish tab layout / visual hierarchy
- Desktop i18n
