// SPDX-License-Identifier: AGPL-3.0-or-later
import { seededInt, seededUnit } from "./seed.js";
import type { ClubColors } from "./types.js";

const HEX = /^#[0-9A-Fa-f]{6}$/;

export function isHexColor(value: string): boolean {
  return HEX.test(value);
}

export function normalizeHex(value: string): string | null {
  const trimmed = value.trim();
  if (HEX.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  return null;
}

function hslToHex(h: number, s: number, l: number): string {
  const sat = Math.max(0, Math.min(1, s));
  const light = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r, g, b] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = light - c / 2;
  const toByte = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

/** Contrast-friendly secondary relative to primary hue. */
export function generateClubColors(seed: number): ClubColors {
  const hue = seededInt(seed, 1, 360);
  const sat = 0.45 + seededUnit(seed, 2) * 0.4;
  const light = 0.28 + seededUnit(seed, 3) * 0.22;
  const primary = hslToHex(hue, sat, light);

  const secondaryHue = (hue + 140 + seededInt(seed, 4, 80)) % 360;
  const secondaryLight = seededUnit(seed, 5) > 0.45 ? 0.88 : 0.18;
  const secondary = hslToHex(secondaryHue, 0.25 + seededUnit(seed, 6) * 0.35, secondaryLight);

  const accent = hslToHex((hue + 40) % 360, 0.65, 0.52);
  return { primary, secondary, accent };
}

export function relativeLuminance(hex: string): number {
  const parse = (offset: number) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const r = parse(1);
  const g = parse(3);
  const b = parse(5);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Pick black/white-ish ink that contrasts with a shirt color. */
export function contrastingInk(hex: string): string {
  return relativeLuminance(hex) > 0.45 ? "#1A1A1A" : "#F5F5F5";
}
