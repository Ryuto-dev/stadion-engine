// SPDX-License-Identifier: AGPL-3.0-or-later
import { contrastingInk } from "./colors.js";
import { seededInt } from "./seed.js";
import type { ClubColors, SvgAsset } from "./types.js";

/** Initials from club name (1–2 letters). */
export function clubInitials(name: string): string {
  const parts = name
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, " ")
    .trim()
    .split(/[\s_-]+/)
    .filter(
      (part) => part.length > 0 && !/^(fc|cf|sc|ac|united|athletic|rovers|city)$/i.test(part),
    );

  if (parts.length === 0) {
    const fallback = name.replace(/[^A-Za-z0-9]/g, "");
    return (fallback.slice(0, 2) || "SE").toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

/**
 * Deterministic geometric crest with monogram.
 * Motifs: 0 shield, 1 circle, 2 diamond.
 */
export function generateCrestSvg(seed: number, name: string, colors: ClubColors): SvgAsset {
  const motif = seededInt(seed, 10, 3);
  const initials = clubInitials(name);
  const ink = contrastingInk(colors.primary);

  let shape: string;
  if (motif === 0) {
    shape = `<path d="M32 4 L56 12 L56 36 C56 50 44 58 32 62 C20 58 8 50 8 36 L8 12 Z" fill="${colors.primary}" stroke="${colors.secondary}" stroke-width="3"/>`;
  } else if (motif === 1) {
    shape = `<circle cx="32" cy="32" r="26" fill="${colors.primary}" stroke="${colors.secondary}" stroke-width="3"/>`;
  } else {
    shape = `<polygon points="32,4 58,32 32,60 6,32" fill="${colors.primary}" stroke="${colors.secondary}" stroke-width="3"/>`;
  }

  const accent =
    motif === 0
      ? `<path d="M14 28 H50" stroke="${colors.accent}" stroke-width="4" stroke-linecap="round"/>`
      : `<circle cx="32" cy="18" r="3.5" fill="${colors.accent}"/>`;

  const markup = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${escapeXml(name)}">`,
    shape,
    accent,
    `<text x="32" y="40" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="18" font-weight="700" fill="${ink}">${escapeXml(initials)}</text>`,
    `</svg>`,
  ].join("");

  return { kind: "svg", markup };
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
