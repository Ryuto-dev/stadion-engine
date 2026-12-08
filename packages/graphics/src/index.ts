// SPDX-License-Identifier: AGPL-3.0-or-later
export {
  generateClubColors,
  isHexColor,
  normalizeHex,
  relativeLuminance,
  contrastingInk,
} from "./colors.js";
export { clubInitials, generateCrestSvg } from "./crest.js";
export { generateClubGraphics } from "./generate.js";
export {
  generateAwayKitSpec,
  generateHomeKitSpec,
  generateKitSvg,
  isKitStyle,
  kitGraphicsFromSpec,
} from "./kits.js";
export { resolveClubGraphics, resolveClubGraphicsMap } from "./resolve.js";
export { hashSeed, seededInt, seededUnit } from "./seed.js";
export type {
  ClubColors,
  ClubGraphics,
  ClubGraphicsOverride,
  ClubIdentityInput,
  ClubKitGraphics,
  ClubKitSpec,
  CrestAsset,
  ImageAsset,
  KitStyle,
  SvgAsset,
} from "./types.js";
