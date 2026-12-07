# ADR 0007: Skins as token plugins

> [Português](0007-skin-plugins.md) | **English**

**Status:** accepted  
**Date:** 2026-12-07

## Context

The desktop UI is driven by CSS tokens ([ADR 0006](0006-design-system.en.md)). We want players to restyle the game via skins, and later a **separate editor app** to author those packs — without forking the app or rewriting React components.

## Decision

Adopt **skins v1 = token packs** (allowlisted CSS custom properties):

- Layout and components stay in the app; a skin only overrides variables (`--pitch`, `--accent`, fonts, spacing…).
- Format: folder with `manifest.json` + tokens file (`tokens.css` or `tokens.json`).
- Desktop validates (allowlist + safe values) and applies via `<style id="stadion-skin">` on `:root`.
- Persistence: validated CSS copy in `localStorage` so restarts keep the skin.
- A future external editor uses the same schema; it is **not** in this monorepo this cycle.

### Threats (CSS injection)

User tokens are untrusted. In v1 we reject:

- Names outside the allowlist
- `url(`, `expression(`, `@import`, `</`, javascript:
- Dangerous declaration-breaking characters in values

## Alternatives rejected

- **Skin = React component swap:** couples the editor to game code and breaks upgrades.
- **Built-in-only themes:** does not support plugins or an external editor.
- **Arbitrary full CSS:** high XSS/injection risk in the WebView.

## Consequences

- New UI tokens must be added to the documented allowlist if they should be skinnable.
- `@font-face` / font assets wait for v2.
- Marketplace and zip packaging come later; a local folder is enough for the MVP.
