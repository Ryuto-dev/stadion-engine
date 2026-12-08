// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { createI18n, defaultLocale, isSupportedLocale, resolveLocale } from "./index.js";

describe("createI18n", () => {
  it("defaults to English", async () => {
    const i18n = await createI18n();
    expect(i18n.language).toBe(defaultLocale);
    expect(i18n.t("cli.banner")).toContain("pre-alpha");
  });

  it("loads Brazilian Portuguese strings via pt and pt-BR", async () => {
    const pt = await createI18n({ locale: "pt" });
    expect(pt.t("cli.banner")).toContain("pré-alfa");
    expect(pt.t("locale.pt")).toContain("Brasil");

    const ptBr = await createI18n({ locale: "pt-BR" });
    expect(ptBr.language).toBe("pt");
    expect(ptBr.t("desktop.continue")).toBe("Avançar dia");
  });

  it("falls back to English for unknown locales", async () => {
    const i18n = await createI18n({ locale: "xx" });
    expect(i18n.language).toBe(defaultLocale);
  });
});

describe("resolveLocale", () => {
  it("maps regional tags to supported codes", () => {
    expect(resolveLocale("pt-BR")).toBe("pt");
    expect(resolveLocale("pt_br")).toBe("pt");
    expect(resolveLocale("en-US")).toBe("en");
  });
});

describe("isSupportedLocale", () => {
  it("accepts known locales only", () => {
    expect(isSupportedLocale("en")).toBe(true);
    expect(isSupportedLocale("pt")).toBe(true);
    expect(isSupportedLocale("pt-BR")).toBe(true);
    expect(isSupportedLocale("de")).toBe(false);
  });
});
