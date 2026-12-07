// SPDX-License-Identifier: AGPL-3.0-or-later
import { createI18n } from "@stadion-engine/i18n";
import {
  formatStandingsTable,
  runFootballSeason,
  runFootballSeasons,
} from "@stadion-engine/football";
import { parseArgs } from "./args.js";

async function main(): Promise<void> {
  const locale = process.env.LANG?.slice(0, 2);
  const i18n = await createI18n(locale ? { locale } : {});
  const args = parseArgs(process.argv.slice(2));

  console.log(i18n.t("cli.banner"));

  if (args.help) {
    console.log(i18n.t("cli.help"));
    console.log(i18n.t("cli.usage"));
    return;
  }

  if (args.sport !== "football") {
    console.error(i18n.t("errors.unsupportedSport", { sport: args.sport }));
    process.exitCode = 1;
    return;
  }

  if (args.seasons === 1) {
    const result = runFootballSeason({
      seed: args.seed,
      teams: args.teams,
    });
    const nameById: Record<string, string> = {};
    for (const participant of result.universe.participants) {
      nameById[participant.id] = participant.name;
    }
    console.log(
      i18n.t("cli.seasonHeader", {
        seed: String(args.seed),
        teams: String(args.teams),
      }),
    );
    console.log(formatStandingsTable(result.standings, nameById));
    return;
  }

  const report = runFootballSeasons({
    seed: args.seed,
    teams: args.teams,
    seasons: args.seasons,
  });
  console.log(
    i18n.t("cli.multiSeasonHeader", {
      seasons: String(args.seasons),
      seed: String(args.seed),
      ms: String(report.elapsedMs),
    }),
  );
  console.log(formatStandingsTable(report.finalStandings, report.nameById));
}

await main();
