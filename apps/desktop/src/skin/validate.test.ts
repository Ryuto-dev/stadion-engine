// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import {
  isSafeTokenValue,
  parseTokensCss,
  parseTokensJson,
  validateSkinFromContents,
  validateSkinManifest,
} from "./validate.js";

const goodManifest = {
  schemaVersion: 1,
  id: "night-pitch",
  name: "Night Pitch",
  author: "Stadion",
  license: "CC0-1.0",
  files: { tokens: "tokens.css" },
};

describe("skin validate", () => {
  it("accepts a valid manifest", () => {
    const result = validateSkinManifest(goodManifest);
    expect(result.errors).toHaveLength(0);
    expect(result.manifest?.id).toBe("night-pitch");
  });

  it("parses allowlisted css tokens and rejects unknown ones", () => {
    const parsed = parseTokensCss(`:root {
      --accent: #ff00aa;
      --unknown-token: #fff;
    }`);
    expect(parsed.tokens.accent).toBe("#ff00aa");
    expect(parsed.errors.some((e) => e.code === "unknown_token")).toBe(true);
  });

  it("rejects unsafe values", () => {
    expect(isSafeTokenValue("url(https://evil.test)")).toBe(false);
    expect(isSafeTokenValue("#d2f26b")).toBe(true);
    const parsed = parseTokensJson({ accent: "url(x)", pitch: "#0f241c" });
    expect(parsed.tokens.pitch).toBe("#0f241c");
    expect(parsed.errors.some((e) => e.code === "unsafe_value")).toBe(true);
  });

  it("builds a pack from css contents", () => {
    const result = validateSkinFromContents({
      manifestRaw: goodManifest,
      tokensText: ":root { --accent: #abcdef; --pitch: #112233; }",
      tokensFormat: "css",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pack.tokens.accent).toBe("#abcdef");
  });
});
