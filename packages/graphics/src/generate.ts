// SPDX-License-Identifier: AGPL-3.0-or-later
import { generateClubColors } from "./colors.js";
import { generateCrestSvg } from "./crest.js";
import { generateAwayKitSpec, generateHomeKitSpec, kitGraphicsFromSpec } from "./kits.js";
import { hashSeed } from "./seed.js";
import type { ClubGraphics, ClubIdentityInput } from "./types.js";

/** Fully procedural club branding (deterministic from id + name). */
export function generateClubGraphics(team: ClubIdentityInput): ClubGraphics {
  const seed = hashSeed(team.id, team.name);
  const colors = generateClubColors(seed);
  const homeSpec = generateHomeKitSpec(seed, colors);
  const awaySpec = generateAwayKitSpec(seed, colors);

  return {
    teamId: team.id,
    colors,
    crest: generateCrestSvg(seed, team.name, colors),
    kits: {
      home: kitGraphicsFromSpec(homeSpec, { patternColor: colors.secondary }),
      away: kitGraphicsFromSpec(awaySpec, { patternColor: colors.primary }),
    },
  };
}
