# Checklist para iniciar o repositório

> **Português** | [English](SETUP-REPOSITORY.en.md)

## 0. Reservar o nome (antes de tudo)

- [ ] Organização no GitHub: `stadion-engine`
- [ ] Escopo no npm: `@stadion-engine`
- [ ] Domínio: `stadion-engine.org` / `.dev` (ou similar)
- [ ] Consulta de marca no INPI (classes 9, 41 e 42) e, se desejar, na WIPO
- [ ] Verificar se o uso do nome se sobrepõe à atividade da empresa de tecnologia esportiva Stadion (ver ADR 0001)

## 1. Criar e configurar

Pré-requisitos: Node.js 22+ e pnpm (via Corepack: `corepack enable`).

```bash
mkdir stadion-engine && cd stadion-engine
git init
corepack enable
pnpm init
mkdir -p packages/{kernel,data,cli}/src packages/sports/football/src docs/adr
```

Crie `pnpm-workspace.yaml` na raiz:

```yaml
packages:
  - "packages/*"
  - "packages/sports/*"
```

Ajuste o `package.json` da raiz:

```json
{
  "name": "stadion-engine",
  "private": true,
  "packageManager": "pnpm@<versão-instalada>",
  "engines": { "node": ">=22" },
  "scripts": {
    "lint": "eslint .",
    "typecheck": "pnpm -r typecheck",
    "test": "vitest run",
    "sim": "pnpm --filter @stadion-engine/cli exec tsx src/index.ts"
  }
}
```

(Descubra a versão com `pnpm -v` e fixe-a em `packageManager` para o CI e os contribuidores usarem a mesma.)

Instale as ferramentas de desenvolvimento na raiz:

```bash
pnpm add -Dw typescript vitest eslint prettier tsx @types/node
pnpm exec tsc --init --strict
```

Em cada pacote, crie um `package.json` com o nome do escopo:
`@stadion-engine/kernel`, `@stadion-engine/football`, `@stadion-engine/data`, `@stadion-engine/cli`.

Dependências internas usam o protocolo de workspace, por exemplo no `football`:

```json
{ "dependencies": { "@stadion-engine/kernel": "workspace:*" } }
```

Crie também um `.npmrc` na raiz (reprodutibilidade e rigor com dependências):

```ini
engine-strict=true
auto-install-peers=true
```

Comandos úteis:

```bash
pnpm install                                  # instala tudo
pnpm -r test                                  # testes em todos os pacotes
pnpm --filter @stadion-engine/kernel test     # só um pacote
pnpm add -D <pkg> --filter @stadion-engine/kernel
```

## 2. Arquivos da raiz

- Copiar `README.md`, `ROADMAP.md`, `CONTRIBUTING.md`
- Mover `ARCHITECTURE.md` e `docs/adr/` para `docs/`
- Baixar o texto oficial da AGPL-3.0 em `LICENSE` (https://www.gnu.org/licenses/agpl-3.0.txt)
- Adicionar `CODE_OF_CONDUCT.md` (Contributor Covenant)
- `.gitignore` (node_modules, dist, saves locais); **não** ignore o `pnpm-lock.yaml`

## 3. Cabeçalho SPDX nos arquivos de código

```ts
// SPDX-License-Identifier: AGPL-3.0-or-later
```

## 4. CI mínimo (`.github/workflows/ci.yml`)

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4 # usa a versão de "packageManager"
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
```

Versione o `pnpm-lock.yaml` no Git.

## 5. Primeiros commits sugeridos

1. `chore: scaffold monorepo`
2. `feat(kernel): rng determinístico com seed`
3. `feat(kernel): tipos base agnósticos`
4. `feat(kernel): interfaces SportPack e MatchEngine`
5. `feat(football): match engine nível 1`
6. `feat(cli): relatório de calibração em lote`

## 6. Primeira tarefa concreta

Implementar `createRng(seed)` em `packages/kernel/src/rng.ts` com testes: mesma seed gera a mesma sequência; seeds diferentes divergem; distribuição aproximadamente uniforme em 100 mil amostras.

## 7. Dicas para trabalhar com agentes de IA

- Uma tarefa pequena por vez, sempre com interface e testes definidos antes.
- Delimite o escopo: "não altere arquivos fora de `packages/sports/football/src/match/`".
- Proíba imports do kernel para `sports/*` (use uma regra de ESLint para garantir).
- Revise o diff e rode a calibração antes de aceitar mudanças em fórmulas.

## 8. Decisões pendentes (registrar como ADRs)

- Licença dos Data Packs oficiais (CC BY-SA 4.0 sugerida)
- DCO vs CLA (DCO adotado por padrão; CLA permitiria relicenciar no futuro)
- Tauri vs Electron (decidir só no Marco 3)
- Segundo esporte (decidir no Marco 6)
