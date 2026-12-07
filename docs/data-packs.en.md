# Data Packs (schema v1)

> [Português](data-packs.md) | **English**

Status: Milestone 5 — initial creator format. The schema **may still evolve** until it stabilizes.

Example fixtures: `packages/data/fixtures/sample-fictional` (football) and `packages/data/fixtures/sample-basketball` (basketball).

## What it is

A Data Pack is a directory (or extracted `.zip`) with clubs, athletes, and competitions. The engine validates the pack and, for football, converts it into a playable universe.

Official fictional sample: `packages/data/fixtures/sample-fictional/`.

## Layout

```text
my-pack/
  manifest.json
  teams.csv
  athletes.csv
  competitions.json
```

### `manifest.json`

| Field                | Required | Notes                                |
| :------------------- | :------- | :----------------------------------- |
| `schemaVersion`      | yes      | `1`                                  |
| `id`                 | yes      | stable slug                          |
| `name`               | yes      | display name                         |
| `sport`              | yes      | e.g. `football`                      |
| `license`            | yes      | e.g. `CC-BY-SA-4.0` (official packs) |
| `author`             | yes      |                                      |
| `description`        | no       |                                      |
| `files.teams`        | yes      | CSV path                             |
| `files.athletes`     | yes      | CSV path                             |
| `files.competitions` | yes      | JSON path                            |

### `teams.csv`

Columns: `id,name,reputation,balance,transferBudget,wageBudget,strategyId`

### `athletes.csv`

Fixed columns: `id,teamId,name,birthDate,positions,currentAbility,potentialAbility,wage,contractExpires`

- `positions`: pipe-separated (e.g. `mf|fw`)
- Extra numeric columns become sport-pack attributes (football: `finishing`, `shooting`, …)

### `competitions.json`

Array of objects with `id`, `name`, `format` (`roundRobin`), `legs` (`1` or `2`), `teamIds`, `tieBreakers`.

## Commands

```bash
# validate
pnpm sim --validate-pack packages/data/fixtures/sample-fictional

# simulate a season from the pack
pnpm sim --sport football --pack packages/data/fixtures/sample-fictional --seed 42
```

## Official pack license

ADR 0002 proposal: **CC BY-SA 4.0**. The manifest `license` field should reflect that.
