// SPDX-License-Identifier: AGPL-3.0-or-later

/** Exact token names allowed in skin packs (CSS custom properties without leading -- optional in JSON). */
export const SKIN_TOKEN_ALLOWLIST = [
  // Azul Prancheta / semantic
  "bg-app",
  "bg-surface",
  "bg-surface-raised",
  "fg",
  "mute",
  "accent",
  "positive",
  "negative",
  "warning",
  "line",
  "focus-ring",
  // Legacy aliases (still skinnable)
  "pitch",
  "pitch-deep",
  "turf",
  "chalk",
  "danger",
  "panel",
  "color-bg",
  "color-fg",
  "color-muted",
  "color-accent",
  "color-border",
  "color-danger",
  "color-surface",
  "pitch-grass",
  "pitch-home",
  "pitch-away",
  "font-ui",
  "font-display",
  "space-1",
  "space-2",
  "space-3",
  "space-4",
  "space-5",
  "radius-sm",
  "radius-md",
] as const;

export type SkinTokenName = (typeof SKIN_TOKEN_ALLOWLIST)[number];

const ALLOW_SET = new Set<string>(SKIN_TOKEN_ALLOWLIST);

export function normalizeTokenName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.startsWith("--") ? trimmed.slice(2) : trimmed;
}

export function isAllowedTokenName(name: string): boolean {
  return ALLOW_SET.has(normalizeTokenName(name));
}

export function toCssVarName(name: string): string {
  const normalized = normalizeTokenName(name);
  return `--${normalized}`;
}
