// SPDX-License-Identifier: AGPL-3.0-or-later
import { createI18n } from "@stadion-engine/i18n";

async function main(): Promise<void> {
  const locale = process.env.LANG?.slice(0, 2);
  const i18n = await createI18n(locale ? { locale } : {});
  console.log(i18n.t("cli.banner"));
}

await main();
