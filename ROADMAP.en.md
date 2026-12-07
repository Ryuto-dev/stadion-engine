# Roadmap

> [Português](ROADMAP.md) | **English**

Estimates assume part-time solo development and are a reference, not a promise.

**Strategy:** build football first, with the `kernel` / `sports/*` boundary designed from day one. Only extract real abstractions when the second sport arrives (Milestone 6).

## Milestone 0: Foundation (week 1)

- [ ] Monorepo (pnpm workspaces): `kernel`, `sports/football`, `data`, `cli`
- [ ] Strict TypeScript, ESLint, Prettier, Vitest
- [ ] GitHub Actions CI (lint, typecheck, tests)
- [ ] `LICENSE` (AGPL-3.0), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`
- [ ] Reserve names: GitHub org, npm scope `@stadion-engine`, domain
- [ ] Seeded PRNG (`mulberry32` or PCG) in the kernel + reproducibility tests
- [ ] Agnostic kernel types: `Participant`, `Athlete`, `Fixture`, `Competition`
- [ ] `SportPack` and `MatchEngine` interfaces (see `ARCHITECTURE.en.md`)

## Milestone 1: Football match engine, Level 1 (weeks 2–3)

- [ ] Offensive/defensive strength derived from attributes and line-up
- [ ] Expected goals with home adjustment, Poisson-style sampling
- [ ] Events distributed across 90 minutes (chances, shots, goals, cards)
- [ ] **Batch calibration** script (10k matches): average goals, home win %, scoreline distribution
- [ ] `docs/football-match-model.md` with the formulas

**Done when:** ~2.6–2.8 goals/game on average, home wins ~42–46%, draws ~24–28%, without breaking determinism.

## Milestone 2: Universe and season (weeks 4–6)

- [ ] Procedural generator for names, athletes (age curve, CA/PA, positions), and clubs
- [ ] Round-robin calendar and table with tie-breakers (in the kernel)
- [ ] Athlete development and decline, simple fatigue and injuries
- [ ] CLI: `pnpm sim --sport football --seed 42` prints the final table

**Done when:** 20 seasons run in seconds with no attribute inflation or "immortal" clubs.

> **Open the repository to the public when Milestone 2 is complete** (README, issues, and good first issues ready).

## Milestone 3: Persistence and minimal UI

- [ ] SQLite saves via a repository layer
- [ ] Simple UI (Tauri or Electron + React): table, line-up, tactics, results
- [ ] Core runs on a Worker Thread so the UI stays responsive

## Milestone 4: AI clubs, market, and finances

- [ ] Contracts, budgets, transfer windows
- [ ] Club decision AI (buy, sell, renew)

## Milestone 5: Data Packs v1

- [x] Versioned schema (JSON/CSV) and validator with clear messages
- [x] Import/export and documentation for creators
- [ ] Freeze the schema only after Milestones 2 and 3 are stable

## Milestone 6: Second sport (abstraction proof)

- [x] Pick a sport quite different from football (suggestion: basketball, for possession and high scores)
- [x] Implement `sports/basketball` using only the `SportPack` interface
- [x] Record in an ADR everything that had to change in the kernel
- [x] Refactor the kernel based on what the second sport revealed
- [x] Document the "How to create a sport pack" guide

## Milestone 7: Football tactical fidelity (optional)

- [x] Level 2: tactical modifiers (press, line, width, mentality)
- [x] Level 3: discrete ticks with 2D positions and a visualizer

## Sustainability

- [ ] After Milestone 2/3: GitHub Sponsors / Open Collective with spending transparency
- [ ] Public roadmap and decisions (ADRs under `docs/adr/`)
