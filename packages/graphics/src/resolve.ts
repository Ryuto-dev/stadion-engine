// SPDX-License-Identifier: AGPL-3.0-or-later
import { generateClubColors, normalizeHex } from "./colors.js";
import { generateCrestSvg } from "./crest.js";
import { generateClubGraphics } from "./generate.js";
import {
  generateAwayKitSpec,
  generateHomeKitSpec,
  isKitStyle,
  kitGraphicsFromSpec,
} from "./kits.js";
import { hashSeed } from "./seed.js";
import type {
  ClubColors,
  ClubGraphics,
  ClubGraphicsOverride,
  ClubIdentityInput,
  ClubKitSpec,
} from "./types.js";

function mergeColors(base: ClubColors, override?: Partial<ClubColors>): ClubColors {
  if (!override) return base;
  const primary = override.primary ? normalizeHex(override.primary) : null;
  const secondary = override.secondary ? normalizeHex(override.secondary) : null;
  const accent = override.accent ? normalizeHex(override.accent) : null;
  return {
    primary: primary ?? base.primary,
    secondary: secondary ?? base.secondary,
    accent: accent ?? base.accent,
  };
}

function mergeKitSpec(base: ClubKitSpec, override?: Partial<ClubKitSpec>): ClubKitSpec {
  if (!override) return base;
  const style = override.style && isKitStyle(override.style) ? override.style : base.style;
  const shirt = override.shirt ? (normalizeHex(override.shirt) ?? base.shirt) : base.shirt;
  const shorts = override.shorts ? (normalizeHex(override.shorts) ?? base.shorts) : base.shorts;
  const socks = override.socks ? (normalizeHex(override.socks) ?? base.socks) : base.socks;
  const trimRaw = override.trim;
  const trim = trimRaw === undefined ? base.trim : (normalizeHex(trimRaw) ?? base.trim);

  if (trim === undefined) {
    return { style, shirt, shorts, socks };
  }
  return { style, shirt, shorts, socks, trim };
}

/**
 * Resolve club graphics: pack override wins field-by-field; missing fields use generators.
 */
export function resolveClubGraphics(
  team: ClubIdentityInput,
  override?: ClubGraphicsOverride | null,
): ClubGraphics {
  if (!override) {
    return generateClubGraphics(team);
  }

  const seed = hashSeed(team.id, team.name);
  const generatedColors = generateClubColors(seed);
  const colors = mergeColors(generatedColors, override.colors);

  const crest =
    override.crest?.kind === "svg" && override.crest.markup
      ? override.crest
      : override.crest?.kind === "image" && override.crest.src
        ? override.crest
        : generateCrestSvg(seed, team.name, colors);

  const homeBase = generateHomeKitSpec(seed, colors);
  const awayBase = generateAwayKitSpec(seed, colors);
  const homeSpec = mergeKitSpec(homeBase, override.kits?.home);
  const awaySpec = mergeKitSpec(awayBase, override.kits?.away);

  const homeMarkup = override.kits?.home?.markup;
  const awayMarkup = override.kits?.away?.markup;

  return {
    teamId: team.id,
    colors,
    crest,
    kits: {
      home: kitGraphicsFromSpec(homeSpec, {
        ...(homeMarkup === undefined ? {} : { markup: homeMarkup }),
        patternColor: colors.secondary,
      }),
      away: kitGraphicsFromSpec(awaySpec, {
        ...(awayMarkup === undefined ? {} : { markup: awayMarkup }),
        patternColor: colors.primary,
      }),
    },
  };
}

/** Build a lookup map for many clubs, applying overrides by teamId. */
export function resolveClubGraphicsMap(
  teams: readonly ClubIdentityInput[],
  overrides?: readonly ClubGraphicsOverride[] | null,
): Record<string, ClubGraphics> {
  const byId = new Map((overrides ?? []).map((entry) => [entry.teamId, entry]));
  const out: Record<string, ClubGraphics> = {};
  for (const team of teams) {
    out[team.id] = resolveClubGraphics(team, byId.get(team.id) ?? null);
  }
  return out;
}
