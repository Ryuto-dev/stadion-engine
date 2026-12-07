// SPDX-License-Identifier: AGPL-3.0-or-later

export const BASKETBALL_POSITIONS = ["pg", "sg", "sf", "pf", "c"] as const;
export type BasketballPosition = (typeof BASKETBALL_POSITIONS)[number];

export const BASKETBALL_ATTRIBUTE_KEYS = [
  "shooting",
  "finishing",
  "playmaking",
  "defense",
  "rebounding",
  "athleticism",
  "stamina",
] as const;

export type BasketballAttributeKey = (typeof BASKETBALL_ATTRIBUTE_KEYS)[number];

export type BasketballAttributes = Record<BasketballAttributeKey, number>;

export function createDefaultBasketballAttributes(mean = 10): BasketballAttributes {
  const value = Math.max(1, Math.min(20, Math.round(mean)));
  return {
    shooting: value,
    finishing: value,
    playmaking: value,
    defense: value,
    rebounding: value,
    athleticism: value,
    stamina: value,
  };
}
