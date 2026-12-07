# Basketball match model (Level 1)

> [Português](basketball-match-model.md) | **English**

Status: Milestone 6 — lean engine to validate the `SportPack`.

## Idea

1. Derive `offense` / `defense` from the five starters (attributes + form/fatigue).
2. Expected points:

```text
λ_home = baseline * H * (off_home / def_away)
λ_away = baseline * (off_away / def_home)
```

3. Sample the score as a sum of smaller Poissons (high mean, deterministic).
4. If regulation is tied, add OT periods until there is a winner.

## Calibration

```bash
pnpm calibrate:basketball
```

Soft targets (equal teams, 10k matches):

| Metric              | Band           |
| :------------------ | :------------- |
| Total points / game | ~205–235       |
| Home win            | ~52–65%        |
| Overtime            | ~2–10%         |
| Draws               | 0% (always OT) |
