// SPDX-License-Identifier: AGPL-3.0-or-later
import { contrastingInk, relativeLuminance } from "./colors.js";
import { seededInt } from "./seed.js";
import type { ClubColors, ClubKitGraphics, ClubKitSpec, KitStyle } from "./types.js";

const STYLES: KitStyle[] = ["solid", "stripes", "hoops", "sash"];

export function isKitStyle(value: string): value is KitStyle {
  return (STYLES as string[]).includes(value);
}

function patternLayer(style: KitStyle, color: string): string {
  switch (style) {
    case "stripes":
      return Array.from({ length: 5 }, (_, i) => {
        const x = 18 + i * 10;
        return `<rect x="${x}" y="18" width="5" height="34" fill="${color}" opacity="0.85"/>`;
      }).join("");
    case "hoops":
      return Array.from({ length: 4 }, (_, i) => {
        const y = 22 + i * 8;
        return `<rect x="16" y="${y}" width="32" height="4" fill="${color}" opacity="0.85"/>`;
      }).join("");
    case "sash":
      return `<polygon points="16,18 28,18 48,52 36,52" fill="${color}" opacity="0.9"/>`;
    default:
      return "";
  }
}

/** Flat jersey SVG from a kit spec. `patternColor` defaults to a contrasting trim. */
export function generateKitSvg(spec: ClubKitSpec, patternColor?: string): string {
  const trim = spec.trim ?? contrastingInk(spec.shirt);
  const pattern = patternLayer(spec.style, patternColor ?? trim);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="kit">`,
    `<path d="M20 14 L12 22 L18 28 L18 52 L46 52 L46 28 L52 22 L44 14 L38 18 L32 16 L26 18 Z" fill="${spec.shirt}" stroke="${trim}" stroke-width="1.5"/>`,
    pattern,
    `<rect x="22" y="52" width="20" height="8" rx="1" fill="${spec.shorts}" stroke="${trim}" stroke-width="1"/>`,
    `<rect x="22" y="60" width="8" height="3" fill="${spec.socks}"/>`,
    `<rect x="34" y="60" width="8" height="3" fill="${spec.socks}"/>`,
    `</svg>`,
  ].join("");
}

function pickAwayPalette(
  colors: ClubColors,
  seed: number,
): { shirt: string; shorts: string; socks: string } {
  const invert = relativeLuminance(colors.primary) < 0.4;
  if (seededInt(seed, 21, 2) === 0) {
    return {
      shirt: invert ? colors.secondary : "#F2F2F2",
      shorts: colors.primary,
      socks: colors.accent,
    };
  }
  return {
    shirt: colors.secondary,
    shorts: invert ? "#1A1A1A" : colors.primary,
    socks: colors.primary,
  };
}

export function generateHomeKitSpec(seed: number, colors: ClubColors): ClubKitSpec {
  const style = STYLES[seededInt(seed, 20, STYLES.length)]!;
  return {
    style,
    shirt: colors.primary,
    shorts: colors.secondary,
    socks: colors.secondary,
    trim: colors.accent,
  };
}

export function generateAwayKitSpec(seed: number, colors: ClubColors): ClubKitSpec {
  const style = STYLES[seededInt(seed, 22, STYLES.length)]!;
  const away = pickAwayPalette(colors, seed);
  return {
    style,
    shirt: away.shirt,
    shorts: away.shorts,
    socks: away.socks,
    trim: colors.accent,
  };
}

export function kitGraphicsFromSpec(
  spec: ClubKitSpec,
  options?: { markup?: string; patternColor?: string },
): ClubKitGraphics {
  const markup = options?.markup ?? generateKitSvg(spec, options?.patternColor);
  if (spec.trim === undefined) {
    return {
      style: spec.style,
      shirt: spec.shirt,
      shorts: spec.shorts,
      socks: spec.socks,
      markup,
    };
  }
  return {
    style: spec.style,
    shirt: spec.shirt,
    shorts: spec.shorts,
    socks: spec.socks,
    trim: spec.trim,
    markup,
  };
}
