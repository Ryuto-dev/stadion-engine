# Match model — football Level 1

> [Português](football-match-model.md) | **English**

Status: implemented in `@stadion-engine/football` (`football-level-1` v0.1.0).

## Overview

Level 1 estimates expected goals from starter attack/defense strength, samples scorelines with Poisson, and builds a 90-minute event timeline (chances, shots, goals, cards).

## Attributes and sectors

Attributes (1–20 scale, average ≈ 10): `finishing`, `shooting`, `passing`, `tackling`, `positioning`, `pace`, `stamina`.

Positions: `gk`, `df`, `mf`, `fw`, with sector weights for attack and defense (see `ATTACK_SECTOR_WEIGHT` / `DEFENSE_SECTOR_WEIGHT`).

For each starter:

```text
attack_raw  = 0.45*finishing + 0.35*shooting + 0.20*passing
defense_raw = 0.45*tackling  + 0.40*positioning + 0.15*pace
```

Team strength is the sector- and form-weighted average (`form`, default 1):

```text
atk = Σ(attack_raw  * w_atk(pos) * form) / Σ w_atk(pos)
def = Σ(defense_raw * w_def(pos) * form) / Σ w_def(pos)
```

## Expected goals

```text
λ_home = G_base * exp(k * (atk_home - def_away)) * H
λ_away = G_base * exp(k * (atk_away - def_home)) / H
```

Default parameters (`DEFAULT_LEVEL1_PARAMS`):

| Symbol   | Value | Role                               |
| :------- | ----: | :--------------------------------- |
| `G_base` |   1.3 | Baseline expected goals per team   |
| `k`      |  0.18 | Sensitivity to strength difference |
| `H`      |  1.12 | Home advantage                     |

Each team's goals are sampled from `Poisson(λ)` via the injected `Rng` (Knuth algorithm).

## Events

1. One `goal` event per scored goal, with minutes sampled from weighted buckets (late first half and final minutes weighted higher).
2. Extra shots and chances via Poisson on top of goals.
3. Yellow/red cards from low independent means.
4. Timeline sorted by minute (and kind as a stable tie-break).

## Calibration

```bash
pnpm calibrate:football
```

Milestone 1 targets (equal teams, 10k matches, seed 42):

- average ≈ **2.6–2.8** goals/game
- home wins ≈ **42–46%**
- draws ≈ **24–28%**
- determinism preserved

Reference measurement with the default parameters: ~2.617 goals/game, ~44.7% home wins, ~26.3% draws.

## Level 2 — tactics

Axes 0–100 (50 = balanced): `mentality`, `pressing`, `defensiveLine`, `width`.

Presets: `balanced`, `attacking`, `defensive`, `counter` (`tacticsFromStrategyId`).

Modest multiplicative factors on `atk`/`def` (`computeTacticalModifiers`) before Poisson. The default sport pack uses `football-level-2` (version `0.2.0`).

Beyond goal λ:

- Chance/shot/card volume responds to axes (`computeEventRateModifiers` in `events.ts`): mentality/width raise volume; pressing and a high line raise fouls/cards; an opponent high line concedes more.
- Starter form and fatigue feed `computeTeamStrength` and dampen event volume (`averageLineupReadiness`). The day calendar makes rest between matchdays matter.
- Hidden `consistency` / `bigGame` traits (rolled 25–85) adjust readiness; on high-occasion fixtures (`computeMatchOccasion`) high `bigGame` rises and low sinks. High consistency slows daily form drift.
- High pressing also increases starter fatigue after the match.
- Changing the club preset in the UI (Club → Tactics) updates `defaultStrategyId` for upcoming fixtures.

Calibration:

```bash
pnpm calibrate:football      # level 1
pnpm calibrate:football:l2   # level 2 (balanced + attacking-vs-defensive)
```

Level-2 balanced reference (5k–10k matches, seed 42, equal teams):

- goals ≈ **2.5–2.8** / match (still within Milestone 1 bands)
- shots ≈ **8–10** / match; chances ≈ **11–13** / match
- yellows ≈ **3.5–4.5** / match; reds ≈ **0.1–0.2** / match
- attacking home vs defensive home: more home shots/chances; high pressing → more home yellows
- fatigued lineup (high fatigue / low form) lowers shot volume and tends to more yellows

## Level 3 — 2D ticks

`createFootballLevel3Engine` (v0.3.0): 90 ticks (1/minute) on a 105×68 pitch with possession phases:

1. **buildup** — own third, short advances
2. **progress** — midfield, larger carries (mentality/width)
3. **final** — attacking third; chance → shot → goal ladder

Turnovers respond to opponent pressing vs hold strength. Readiness (form/fatigue/traits) and occasion feed strength and chance rates. Frames include `phase` for the desktop visualizer (`PitchView`).

## Extension

Newer fidelity levels remain new `MatchEngine` implementations without changing the kernel contract.
