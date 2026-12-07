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
- [x] Branch protection na `main` (ruleset `main-protection`: PR obrigatório, code owners `@adrianoanschau`, CI `test`, sem force-push/delete; admin pode mergear o próprio trabalho)
- [x] Publicar issues `good first issue` (ver lista abaixo)
- [x] SemVer + Changesets + GitHub Releases (sem npm publish por enquanto)
- [ ] (Opcional) GitHub Sponsors / Open Collective

## Good first issues (paralelas ao desenvolvimento principal)

Escopo deliberadamente longe do core (engine L2/L3, desktop de produto, mercado). Preferir docs, fixtures e testes em arquivos novos.

1. [#3](https://github.com/stadion-engine/stadion-engine/issues/3) — Fixture Data Pack fictícia extra
2. [#4](https://github.com/stadion-engine/stadion-engine/issues/4) — Alinhar um par docs PT/EN
3. [#5](https://github.com/stadion-engine/stadion-engine/issues/5) — Teste CLI de reprodutibilidade
4. [#6](https://github.com/stadion-engine/stadion-engine/issues/6) — Mensagens de validação do Data Pack
5. [#7](https://github.com/stadion-engine/stadion-engine/issues/7) — Expandir guia de testes / CI local

**Fora de GFI por agora:** i18n desktop, football L2/L3, mercado, basketball engine, congelar schema.
