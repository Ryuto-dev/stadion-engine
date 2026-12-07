# ADR 0006: Design system (CSS tokens in desktop)

> [Português](0006-design-system.md) | **English**

**Status:** accepted  
**Date:** 2026-12-07

## Context

The desktop app (`apps/desktop`) already has an informal identity — dark pitch, chalk, lime accent, IBM Plex + Archivo Narrow — concentrated in `styles.css`. Before polishing the UI, we need to freeze the visual foundation without over-engineering (there is still a single UI surface).

## Decision

Adopt a **documented design system + CSS custom properties** in `apps/desktop/src/styles.css`:

- Canonical doc: [`docs/design-system.en.md`](../design-system.en.md)
- Color tokens (pitch/chalk), semantic aliases (`--color-*`), spacing, radius, and pitch-viz tokens
- Existing CSS primitives (`.btn`, `.panel`, `.tab`, `.field`, `.table`, …) as the visual contract
- **Do not** extract `packages/ui` or React primitives in this phase

## Rejected alternatives

- **Tailwind now:** changes the CSS stack with little gain for a single desktop app and already-named tokens
- **Extract `packages/ui` early:** without a second UI surface the package would be speculative
- **Brand redesign:** the pitch/chalk identity already differentiates the product; polish comes after foundation

## Consequences

- New desktop styles must use tokens; loose hex outside `:root` is an anti-pattern
- Layout/hierarchy polish can proceed without reopening the palette
- React components / shared package only when another surface appears (e.g. web) or the desktop grows enough
