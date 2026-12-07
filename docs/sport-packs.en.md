# How to create a Sport Pack

> [Português](sport-packs.md) | **English**

A **sport pack** is a package under `packages/sports/<id>` that implements the kernel `SportPack` interface. The kernel hosts calendar, table, IDs, and generic persistence; the pack owns attributes, match simulation, and scoring rules.

## Minimum checklist

1. Create `packages/sports/<id>` with `package.json` (`@stadion-engine/<id>`) depending on `@stadion-engine/kernel`.
2. Define positions and attributes (`AthleteModel`).
3. Define the match sheet (`TSheet`) — line-up, tactics, whatever the engine needs.
4. Implement `MatchEngine.simulate(input, rng)` returning at least `MatchOutcome` (`scores` + optional `winner`).
5. Declare `competitionRules` (`points`, `tieBreakers`).
6. Export `create<Sport>SportPack()` and wire the sport in the CLI (`--sport <id>`).
7. Cover with determinism tests (same seed → same scoreline).

## What the kernel already provides

| Piece                                                    | Use                                      |
| :------------------------------------------------------- | :--------------------------------------- |
| `Rng` / `createRng`                                      | Reproducible simulation                  |
| `generateRoundRobinFixtures`                             | Calendar                                 |
| `applyFixtureResult` / `sortStandings`                   | Table                                    |
| `formatStandingsTable`                                   | ASCII output (configurable score labels) |
| `samplePoisson`                                          | Shared discrete sampling                 |
| `Athlete`, `Participant`, `Fixture`, `Competition` types | Agnostic model                           |

## Lessons from basketball (Milestone 6)

- Draws are optional: the engine may resolve overtime and never return `"draw"`.
- `PointsRules.draw` remains for sports that can draw; win/loss leagues use `win: 1, loss: 0`.
- High scores work with the agnostic `scoreFor` / `scoreAgainst` vocabulary (PF/PA in the CLI).
- Do not import `@stadion-engine/i18n` in the pack — UI strings belong in presentation layers.

## References

- Interfaces: `packages/kernel/src/sport-pack.ts`
- Mature example: `packages/sports/football`
- Lean example (abstraction proof): `packages/sports/basketball`
- ADR: `docs/adr/0005-second-sport.en.md`
