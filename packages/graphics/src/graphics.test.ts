// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { clubInitials } from "./crest.js";
import { generateClubGraphics } from "./generate.js";
import { isHexColor } from "./colors.js";
import { resolveClubGraphics } from "./resolve.js";
import { hashSeed } from "./seed.js";

describe("hashSeed", () => {
  it("is stable for the same id and name", () => {
    expect(hashSeed("north-fc", "North FC")).toBe(hashSeed("north-fc", "North FC"));
    expect(hashSeed("north-fc", "North FC")).not.toBe(hashSeed("south-united", "South United"));
  });
});

describe("clubInitials", () => {
  it("skips common suffixes", () => {
    expect(clubInitials("North FC")).toBe("NO");
    expect(clubInitials("South United")).toBe("SO");
    expect(clubInitials("East Rovers")).toBe("EA");
  });
});

describe("generateClubGraphics", () => {
  it("produces deterministic colors, crest, and kits", () => {
    const a = generateClubGraphics({ id: "north-fc", name: "North FC" });
    const b = generateClubGraphics({ id: "north-fc", name: "North FC" });
    expect(a).toEqual(b);
    expect(isHexColor(a.colors.primary)).toBe(true);
    expect(a.crest.kind).toBe("svg");
    if (a.crest.kind === "svg") {
      expect(a.crest.markup).toContain("<svg");
      expect(a.crest.markup).toContain("NO");
    }
    expect(a.kits.home.markup).toContain("<svg");
    expect(a.kits.away.markup).toContain("<svg");
    expect(a.kits.home.shirt).toBe(a.colors.primary);
  });
});

describe("resolveClubGraphics", () => {
  it("applies color and crest overrides field-by-field", () => {
    const resolved = resolveClubGraphics(
      { id: "north-fc", name: "North FC" },
      {
        teamId: "north-fc",
        colors: { primary: "#003399", secondary: "#FFFFFF" },
        crest: {
          kind: "svg",
          markup:
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#003399"/></svg>',
        },
        kits: {
          home: { style: "stripes", shirt: "#003399", shorts: "#FFFFFF" },
        },
      },
    );

    expect(resolved.colors.primary).toBe("#003399");
    expect(resolved.colors.secondary).toBe("#FFFFFF");
    expect(isHexColor(resolved.colors.accent)).toBe(true);
    expect(resolved.crest.kind).toBe("svg");
    if (resolved.crest.kind === "svg") {
      expect(resolved.crest.markup).toContain('fill="#003399"');
    }
    expect(resolved.kits.home.style).toBe("stripes");
    expect(resolved.kits.home.shirt).toBe("#003399");
    expect(resolved.kits.away.markup).toContain("<svg");
  });

  it("keeps image crest overrides", () => {
    const resolved = resolveClubGraphics(
      { id: "north-fc", name: "North FC" },
      {
        teamId: "north-fc",
        crest: { kind: "image", src: "data:image/png;base64,aaa" },
      },
    );
    expect(resolved.crest).toEqual({ kind: "image", src: "data:image/png;base64,aaa" });
  });

  it("falls back to generated graphics without override", () => {
    const generated = generateClubGraphics({ id: "west-athletic", name: "West Athletic" });
    const resolved = resolveClubGraphics({ id: "west-athletic", name: "West Athletic" });
    expect(resolved).toEqual(generated);
  });
});
