# Checklist for opening the repository

> [Português](open-source-checklist.md) | **English**

Before / when making the GitHub repo public:

- [x] LICENSE (AGPL-3.0-or-later)
- [x] CODE_OF_CONDUCT.md
- [x] CONTRIBUTING.md (DCO, Conventional Commits, i18n)
- [x] CI (lint, typecheck, test)
- [x] Bilingual README with real commands
- [x] ROADMAP with milestones 0–7 matching the code
- [x] ADRs under `docs/adr/`
- [x] Issue templates (bug / feature / good first issue)
- [x] GitHub org/repo: [stadion-engine/stadion-engine](https://github.com/stadion-engine/stadion-engine)
- [x] Branch protection on `main` (ruleset `main-protection`: PR required, code owners `@adrianoanschau`, CI `test`, no force-push/delete; admin may merge their own work)
- [x] Publish `good first issue` tickets (see list below)
- [x] SemVer + Changesets + GitHub Releases (no npm publish for now)
- [ ] (Optional) GitHub Sponsors / Open Collective

## Good first issues (parallel to main development)

Deliberately away from the core (L2/L3 engine, product desktop, market). Prefer docs, fixtures, and tests in new files.

1. [#3](https://github.com/stadion-engine/stadion-engine/issues/3) — Extra fictional Data Pack fixture
2. [#4](https://github.com/stadion-engine/stadion-engine/issues/4) — Sync one PT/EN doc pair
3. [#5](https://github.com/stadion-engine/stadion-engine/issues/5) — CLI reproducibility test
4. [#6](https://github.com/stadion-engine/stadion-engine/issues/6) — Actionable Data Pack validation messages
5. [#7](https://github.com/stadion-engine/stadion-engine/issues/7) — Expand testing / local CI guide

**Out of GFI for now:** desktop i18n, football L2/L3, market, basketball engine, schema freeze.
