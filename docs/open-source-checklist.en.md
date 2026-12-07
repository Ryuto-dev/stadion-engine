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
- [ ] Branch protection on `main` (PR required; merge only `@adrianoanschau`; CI required)
- [ ] Publish 3–5 `good first issue` tickets (see list below)
- [ ] (Optional) GitHub Sponsors / Open Collective

## Good first issues (parallel to main development)

Deliberately away from the core (L2/L3 engine, product desktop, market). Prefer docs, fixtures, and tests in new files.

1. Extra fictional Data Pack fixture (new folder under `packages/data/fixtures/`).
2. Sync one PT/EN doc pair (e.g. SETUP or ARCHITECTURE).
3. CLI reproducibility test (**new** test file under `packages/cli`).
4. More actionable Data Pack validation messages (`packages/data` + docs).
5. Expand `docs/testing.md` / local CI guide.

**Out of GFI for now:** desktop i18n, football L2/L3, market, basketball engine, schema freeze.
