# Repository setup checklist

> [Português](SETUP-REPOSITORIO.md) | **English**

## 0. Reserve the name (before anything else)

- [ ] GitHub organization: `stadion-engine`
- [ ] npm scope: `@stadion-engine`
- [ ] Domain: `stadion-engine.org` / `.dev` (or similar)
- [ ] Trademark search at INPI (classes 9, 41, and 42) and, optionally, WIPO
- [ ] Check whether the name overlaps with the sports technology company Stadion (see ADR 0001)

## 1. Create and configure

Prerequisites: Node.js 22+ and pnpm (via Corepack: `corepack enable`).

```bash
mkdir stadion-engine && cd stadion-engine
git init
corepack enable
pnpm init
mkdir -p packages/{kernel,data,cli}/src packages/sports/football/src docs/adr
```

Create `pnpm-workspace.yaml` at the root:

```yaml
packages:
  - "packages/*"
  - "packages/sports/*"
```

Adjust the root `package.json`:

```json
{
  "name": "stadion-engine",
  "private": true,
  "packageManager": "pnpm@<installed-version>",
  "engines": { "node": ">=22" },
  "scripts": {
    "lint": "eslint .",
    "typecheck": "pnpm -r typecheck",
    "test": "vitest run",
    "sim": "pnpm --filter @stadion-engine/cli exec tsx src/index.ts"
  }
}
```

(Discover the version with `pnpm -v` and pin it in `packageManager` so CI and contributors share the same one.)

Install root development tools:

```bash
pnpm add -Dw typescript vitest eslint prettier tsx @types/node
pnpm exec tsc --init --strict
```

In each package, create a `package.json` with the scoped name:
`@stadion-engine/kernel`, `@stadion-engine/football`, `@stadion-engine/data`, `@stadion-engine/cli`.

Internal dependencies use the workspace protocol, for example in `football`:

```json
{ "dependencies": { "@stadion-engine/kernel": "workspace:*" } }
```

Also create a root `.npmrc` (reproducibility and strict dependency handling):

```ini
engine-strict=true
auto-install-peers=true
```

Useful commands:

```bash
pnpm install                                  # install everything
pnpm -r test                                  # tests in all packages
pnpm --filter @stadion-engine/kernel test     # one package only
pnpm add -D <pkg> --filter @stadion-engine/kernel
```

## 2. Root files

- Copy `README.md`, `ROADMAP.md`, `CONTRIBUTING.md`
- Move `ARCHITECTURE.md` and `docs/adr/` into `docs/`
- Download the official AGPL-3.0 text into `LICENSE` (https://www.gnu.org/licenses/agpl-3.0.txt)
- Add `CODE_OF_CONDUCT.md` (Contributor Covenant)
- `.gitignore` (node_modules, dist, local saves); **do not** ignore `pnpm-lock.yaml`

## 3. SPDX header in source files

```ts
// SPDX-License-Identifier: AGPL-3.0-or-later
```

## 4. Minimal CI (`.github/workflows/ci.yml`)

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4 # uses the "packageManager" version
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
```

Commit `pnpm-lock.yaml` to Git.

## 5. Suggested first commits

1. `chore: scaffold monorepo`
2. `feat(kernel): add deterministic rng with seed`
3. `feat(kernel): add agnostic base types`
4. `feat(kernel): add SportPack and MatchEngine interfaces`
5. `feat(football): add level 1 match engine`
6. `feat(cli): add batch calibration report`

## 6. First concrete task

Implement `createRng(seed)` in `packages/kernel/src/rng.ts` with tests: same seed yields the same sequence; different seeds diverge; approximately uniform distribution over 100k samples.

## 7. Tips for working with AI agents

- One small task at a time, with interface and tests defined first.
- Bound the scope: "do not change files outside `packages/sports/football/src/match/`".
- Forbid kernel imports of `sports/*` (use an ESLint rule to enforce it).
- Review the diff and run calibration before accepting formula changes.

## 8. Pending decisions (record as ADRs)

- License for official Data Packs (CC BY-SA 4.0 suggested)
- DCO vs CLA (DCO adopted by default; CLA would allow relicensing later)
- Tauri vs Electron (decide only at Milestone 3)
- Second sport (decide at Milestone 6)
