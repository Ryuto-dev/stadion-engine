# Checklist para abrir o repositório

> **Português** | [English](open-source-checklist.en.md)

Antes / ao tornar o GitHub público:

- [x] LICENSE (AGPL-3.0-or-later)
- [x] CODE_OF_CONDUCT.md
- [x] CONTRIBUTING.md (DCO, Conventional Commits, i18n)
- [x] CI (lint, typecheck, test)
- [x] README bilingue com comandos reais
- [x] ROADMAP com marcos 0–7 refletindo o código
- [x] ADRs em `docs/adr/`
- [x] Templates de issue (bug / feature / good first issue)
- [x] Org/repo GitHub: [stadion-engine/stadion-engine](https://github.com/stadion-engine/stadion-engine)
- [ ] Branch protection na `main` (PR obrigatório; merge só `@adrianoanschau`; CI required)
- [ ] Publicar 3–5 issues `good first issue` (ver lista abaixo)
- [ ] (Opcional) GitHub Sponsors / Open Collective

## Good first issues (paralelas ao desenvolvimento principal)

Escopo deliberadamente longe do core (engine L2/L3, desktop de produto, mercado). Preferir docs, fixtures e testes em arquivos novos.

1. Fixture Data Pack fictícia extra (`packages/data/fixtures/` nova pasta).
2. Alinhar um par docs PT/EN (ex. SETUP ou ARCHITECTURE).
3. Teste CLI de reprodutibilidade (arquivo de teste **novo** em `packages/cli`).
4. Mensagens de validação do Data Pack mais acionáveis (`packages/data` + docs).
5. Expandir `docs/testing.md` / guia de CI local.

**Fora de GFI por agora:** i18n desktop, football L2/L3, mercado, basketball engine, congelar schema.
