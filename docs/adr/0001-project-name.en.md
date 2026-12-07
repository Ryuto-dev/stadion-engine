# ADR 0001: Project name

> [Português](0001-nome-do-projeto.md) | **English**

**Status:** proposed  
**Date:** 2026-12-07

## Context

We want a neutral name (not football-only), short, and pleasant-sounding for an open-source sports simulation engine.

## Decision

Adopt **Stadion Engine**. "Stadion" evokes the stadium and the ancient Greek footrace, and "Engine" makes clear it is a simulation engine, not a finished game.

## Known risks

- There is a sports technology company named Stadion (npm packages under `@stadionhq`) focused on fan engagement. Brand confusion is possible.
- "Stadion" is a common word ("stadium" in German, Dutch, and Polish), which hurts searchability.
- There is a Python package `stadion` on PyPI (different domain).

## Mitigations

- Always use the compound name "Stadion Engine" and the `@stadion-engine` scope.
- Distinct visual identity from the similarly named company.
- Check INPI/WIPO before any monetization or wide publicity.
- If the check shows a real conflict, rename before Milestone 2 (public launch).

## Open items

- [ ] Confirm GitHub, npm, and domain availability.
- [ ] Trademark search.
