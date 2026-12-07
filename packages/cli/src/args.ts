// SPDX-License-Identifier: AGPL-3.0-or-later

export interface SimArgs {
  sport: string;
  seed: number;
  teams: number;
  seasons: number;
  help: boolean;
  save?: string;
  load?: string;
  listSaves: boolean;
  db: string;
  pack?: string;
  validatePack?: string;
}

export function parseArgs(argv: string[]): SimArgs {
  const args: SimArgs = {
    sport: "football",
    seed: 42,
    teams: 20,
    seasons: 1,
    help: false,
    listSaves: false,
    db: "saves/stadion.sqlite",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (token === "--sport") {
      args.sport = argv[++i] ?? args.sport;
      continue;
    }
    if (token === "--seed") {
      args.seed = Number(argv[++i] ?? args.seed);
      continue;
    }
    if (token === "--teams") {
      args.teams = Number(argv[++i] ?? args.teams);
      continue;
    }
    if (token === "--seasons") {
      args.seasons = Number(argv[++i] ?? args.seasons);
      continue;
    }
    if (token === "--save") {
      args.save = argv[++i] ?? "latest";
      continue;
    }
    if (token === "--load") {
      args.load = argv[++i] ?? "latest";
      continue;
    }
    if (token === "--list-saves") {
      args.listSaves = true;
      continue;
    }
    if (token === "--db") {
      args.db = argv[++i] ?? args.db;
      continue;
    }
    if (token === "--pack") {
      const value = argv[++i];
      if (value !== undefined) args.pack = value;
      continue;
    }
    if (token === "--validate-pack") {
      const value = argv[++i];
      if (value !== undefined) args.validatePack = value;
      continue;
    }
  }

  if (!Number.isFinite(args.seed)) args.seed = 42;
  if (!Number.isFinite(args.teams) || args.teams < 2) args.teams = 20;
  if (!Number.isFinite(args.seasons) || args.seasons < 1) args.seasons = 1;

  return args;
}
