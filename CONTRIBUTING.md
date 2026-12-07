# Contributing to Stadion Engine

Thanks for your interest! The project is pre-alpha, so large changes should be discussed in an issue before opening a PR.

## Language

- **Source code** (identifiers, comments, tests, log keys): **English only**.
- **Git commits**: [Conventional Commits](https://www.conventionalcommits.org/) in **English only** (enforced by commitlint + husky).
- **User-facing strings**: go through `@stadion-engine/i18n` (never hard-code in kernel or sport packs).
- **Docs**: Portuguese originals plus English counterparts (`*.en.md`). Keep both in sync when you change either.

### Commit format

```text
type(scope)?: subject

optional body

optional footer
```

Rules (strict):

- `type` must be one of: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
- subject in lower case, no trailing period, max 72 chars in the header
- ASCII English only (non-ASCII rejected, except trailers such as `Signed-off-by:`)
- Always sign off (DCO): `git commit -s`

Examples:

```text
feat(kernel): add deterministic rng with seed
fix(football): correct home advantage factor
docs: clarify sport pack boundaries
```

## How to contribute

1. Look for issues labeled `good first issue` (ideas in `docs/open-source-checklist.en.md`).
2. Fork and create a branch (`feat/...`, `fix/...`, `docs/...`).
3. Install with `pnpm install` (pnpm only) and run: `pnpm lint && pnpm typecheck && pnpm test`.
4. If the PR changes user-facing behavior or a package API, add a Changeset: `pnpm changeset` (pick `patch` / `minor` / `major`, English summary). Commit the file under `.changeset/`. Conventional Commits alone do **not** bump versions.
5. Open a **pull request targeting `main` only**. Direct pushes to `main` are blocked.
6. The maintainer (`@adrianoanschau`) reviews and merges. Do not expect self-merge.
7. Sign off every commit (`git commit -s`) for the DCO.

Husky runs `lint-staged` then full `pnpm lint` on pre-commit (commit is blocked if lint fails), and `commitlint` on commit-msg.

## Releases (SemVer)

- Versioning uses [Changesets](https://github.com/changesets/changesets) with a **fixed** SemVer across the monorepo.
- Merging to `main` with pending changesets opens a **Version Packages** PR. Merging that PR tags `vX.Y.Z` and creates a **GitHub Release** (changelog). There is **no npm publish** yet; packages stay `private`.

## Desktop app (Tauri)

- UI: `apps/desktop` (React + Vite). Simulation runs in a **Worker Thread**.
- Dev without native shell: `pnpm desktop:dev` (browser on port 1420).
- Native window: `pnpm desktop:tauri dev` (needs Rust + OS WebView deps).
- Linux prerequisites: see [Tauri Linux prerequisites](https://tauri.app/start/prerequisites/) (WebKitGTK 4.1, rsvg2, etc.).
- Decision record: `docs/adr/0004-desktop-shell.md`.

## Core rules

- No `Math.random()`: use the injected `Rng`.
- No I/O inside `packages/kernel` or `packages/sports/*`.
- **The kernel must not import sport packs** or use sport-specific vocabulary.
- Formula changes require updating the matching model doc and attaching a calibration report (before and after).
- Tests are required for new logic.

## Internationalization (i18n)

- Package: `@stadion-engine/i18n` (i18next), default locale `en`, also `pt`.
- Add keys under `packages/i18n/src/locales/<locale>/`.
- Presentation layers (CLI, future UI) call `createI18n()` / `t(...)`.
- Kernel and sport packs remain string-free regarding UI copy.

## Creating or extending a sport pack

- Implement the `SportPack` interface under `packages/sports/<sport>/`.
- Include a calibration script and `docs/<sport>-match-model.md`.
- Do not change the kernel only to serve one sport without an issue explaining why.

## Clean-room

Do not submit code, assets, tables, or data extracted from other games or reverse engineering. Public conceptual references are welcome when cited and rewritten in your own words.

## Contribution rights

Contributions are licensed under **AGPL-3.0-or-later**. Commits must include `Signed-off-by` (DCO: `git commit -s`).

## Conduct

Be respectful. See `CODE_OF_CONDUCT.md`.
