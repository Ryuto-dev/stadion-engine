# Stadion Engine

> [Português](README.md) | **English**

Open-source **sports management simulation** engine: deterministic, headless, and extensible via _sport packs_. Football is the first sport.

> **Status:** pre-alpha. Not playable yet. See the [ROADMAP](ROADMAP.en.md).

## What it is

- A sport-agnostic **kernel** (seeded RNG, calendar, competitions, progression, finances, transfer market).
- **Sport packs**: sport-specific modules (match, attributes, tactics, positions). The first is `football`.
- A procedural **fictional universe** (clubs, athletes, and competitions generated from a _seed_).
- An open **Data Pack** format so the community can create and share databases.

## What it is NOT

- It does not contain code, assets, trademarks, or databases from any other game.
- It does not distribute real names, crests, or league licenses. That belongs to user-created Data Packs.
- It is not affiliated with any sports software game or company.

## Principles

1. **Determinism:** same _seed_ + same version = same result.
2. **Pure core:** functions take state and return new state, with no hidden I/O.
3. **Agnostic kernel:** no "goal" or "line-up" in the kernel; it speaks in participants, scores, and fixtures.
4. **Transparency:** model formulas are documented under `docs/`.
5. **Data-driven calibration:** every model change is validated by batch simulation.
6. **Clean-room:** code written from scratch, with no reverse engineering of third-party software.

## Getting started (Milestone 1 goal)

```bash
git clone <repo-url>
cd stadion-engine
pnpm install
pnpm sim --sport football --seed 42 --teams 20
# table after N seasons:
pnpm sim --sport football --seed 42 --teams 10 --seasons 20
```

## Structure

```text
apps/
  desktop/         # Tauri 2 + React (table, line-up, tactics, results)
packages/
  kernel/          # RNG, calendar, competitions, progression, finances (agnostic)
  sports/
    football/      # match engine, attributes, tactics, positions for football
  data/            # Data Pack schemas and validators
  persist/         # SQLite save repository (node:sqlite)
  i18n/            # i18next + locales (en, pt) for presentation layers
  cli/             # terminal runner and calibration reports
docs/              # architecture, math models, ADRs
```

Desktop (browser UI or Tauri shell):

```bash
pnpm desktop:dev          # Vite at http://localhost:1420
pnpm desktop:tauri dev    # native window (needs Rust + WebKitGTK on Linux)
```

npm packages (pnpm workspaces) are planned under the `@stadion-engine/*` scope (e.g. `@stadion-engine/kernel`, `@stadion-engine/football`).

## License

- **Code:** [GNU AGPL-3.0-or-later](LICENSE)
- **Official fictional universe and Data Packs:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Support the project

There is no donation campaign yet. When a playable milestone lands, the project will open GitHub Sponsors and/or Open Collective with public accountability. Donations support maintenance and **do not create obligations for deadlines or features**.
