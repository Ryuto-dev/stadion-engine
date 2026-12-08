# ADR 0006: Design system (CSS tokens in desktop)

> [Português](0006-design-system.md) | **English**

**Status:** accepted  
**Date:** 2026-12-07  
**Updated:** 2026-12-08 (Azul Prancheta / UX vision)

## Context

The desktop app (`apps/desktop`) needed a frozen visual foundation without over-engineering (single UI surface). The product UX vision later defined **Clipboard Blue (Azul Prancheta)** as the default skin.

## Decision

Adopt a **documented design system + CSS custom properties** in `apps/desktop/src/styles.css`:

- Canonical doc: [`docs/design-system.en.md`](../design-system.en.md)
- Product vision: [`docs/Visão de UX e Princípios da Interface.md`](../Visão%20de%20UX%20e%20Princípios%20da%20Interface.md)
- **Azul Prancheta** tokens (`--bg-app`, `--bg-surface`, `--accent`, …) plus legacy aliases (`--pitch`, `--chalk`, `--color-*`)
- Spacing, radius, and L3 pitch-viz domain tokens
- CSS primitives (`.btn`, `.panel`, `.control-bar`, `.widget`, …) as the visual contract
- **Do not** extract `packages/ui` in this phase (React widgets live under `apps/desktop`)

## Rejected alternatives

- **Tailwind now:** changes the CSS stack with little gain for a single desktop app
- **Extract `packages/ui` early:** speculative without a second UI surface
- **Keep pitch/chalk as app chrome identity:** UX vision sets Azul Prancheta; pitch remains for the L3 visualizer

## Consequences

- New desktop styles must use semantic tokens; loose hex outside `:root` is an anti-pattern
- Skins may only override allowlisted tokens (ADR 0007), including Azul Prancheta roles
- Shared UI package only when another surface appears or the desktop grows enough
