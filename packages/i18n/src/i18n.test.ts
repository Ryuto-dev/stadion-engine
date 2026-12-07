// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { createI18n, defaultLocale, isSupportedLocale } from "./index.js";

describe("createI18n", () => {
  it("defaults to English", async () => {
    const i18n = await createI18n();
    expect(i18n.language).toBe(defaultLocale);
    expect(i18n.t("cli.banner")).toContain("pre-alpha");
  });

  it("loads Portuguese strings", async () => {
    const i18n = await createI18n({ locale: "pt" });
    expect(i18n.t("cli.banner")).toContain("pré-alfa");
  });

  it("falls back to English for unknown locales", async () => {
    const i18n = await createI18n({ locale: "xx" });
    expect(i18n.language).toBe(defaultLocale);
  });
});

describe("isSupportedLocale", () => {
  it("accepts known locales only", () => {
    expect(isSupportedLocale("en")).toBe(true);
    expect(isSupportedLocale("pt")).toBe(true);
    expect(isSupportedLocale("de")).toBe(false);
  });
});
