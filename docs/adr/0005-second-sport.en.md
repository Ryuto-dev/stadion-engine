# ADR 0005: Second sport

> [Português](0005-segundo-esporte.md) | **English**

**Status:** accepted  
**Date:** 2026-12-07

## Context

The kernel design (`SportPack` / `MatchEngine` interfaces) must be validated by a second sport that differs enough from football (possession, high scores, almost no draws).

## Decision

Adopt **basketball** (`packages/sports/basketball`) as the second sport pack (Milestone 6).

## Kernel consequences

- `formatStandingsTable` and `samplePoisson` were promoted into the kernel (shared use).
- Draws remain optional: the basketball engine resolves OT and never returns `"draw"`.
- `PointsRules` supports win/loss leagues (`win: 1, draw: 0, loss: 0`) with no type change.
- Guide: [`docs/sport-packs.en.md`](../sport-packs.en.md).

## Open items

- [x] List candidates and criteria (match complexity, calendar, demand)
- [x] Use the second sport to review kernel interfaces
- [x] Data Packs + CLI save/load for basketball (minimum parity)
- [ ] Basketball market AI / desktop UI (still football-first)
