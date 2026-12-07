// SPDX-License-Identifier: AGPL-3.0-or-later
import i18next, { type i18n as I18nInstance, type TFunction } from "i18next";
import enCommon from "./locales/en/common.json" with { type: "json" };
import ptCommon from "./locales/pt/common.json" with { type: "json" };

export const defaultLocale = "en" as const;
export const supportedLocales = ["en", "pt"] as const;
export type SupportedLocale = (typeof supportedLocales)[number];

export type { I18nInstance, TFunction };

export interface CreateI18nOptions {
  /** BCP 47 language tag. Falls back to `en` when unsupported. */
  locale?: string;
}

function resolveLocale(locale: string | undefined): SupportedLocale {
  if (locale && (supportedLocales as readonly string[]).includes(locale)) {
    return locale as SupportedLocale;
  }
  return defaultLocale;
}

/**
 * Creates a ready-to-use i18next instance for presentation layers (CLI, UI).
 * Keep kernel and sport packs free of user-facing strings.
 */
export async function createI18n(options: CreateI18nOptions = {}): Promise<I18nInstance> {
  const lng = resolveLocale(options.locale);
  const instance = i18next.createInstance();

  await instance.init({
    lng,
    fallbackLng: defaultLocale,
    defaultNS: "common",
    resources: {
      en: { common: enCommon },
      pt: { common: ptCommon },
    },
    interpolation: { escapeValue: false },
    returnNull: false,
    showSupportNotice: false,
  });

  return instance;
}

export function isSupportedLocale(locale: string): locale is SupportedLocale {
  return (supportedLocales as readonly string[]).includes(locale);
}
