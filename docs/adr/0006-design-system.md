# ADR 0006: Design system (tokens CSS no desktop)

> **Português** | [English](0006-design-system.en.md)

**Status:** aceito  
**Data:** 2026-12-07

## Contexto

O desktop (`apps/desktop`) já tem uma identidade informal — campo escuro, chalk, accent lima, IBM Plex + Archivo Narrow — concentrada em `styles.css`. Antes de polir a UI, precisamos congelar a fundação visual sem over-engineering (ainda há uma única superfície de UI).

## Decisão

Adotar um **design system documentado + CSS custom properties** em `apps/desktop/src/styles.css`:

- Doc canônica: [`docs/design-system.md`](../design-system.md)
- Visão de produto: [`docs/Visão de UX e Princípios da Interface.md`](../Visão%20de%20UX%20e%20Princípios%20da%20Interface.md)
- Tokens **Azul Prancheta** (`--bg-app`, `--bg-surface`, `--accent`, …) + aliases legados (`--pitch`, `--chalk`, `--color-*`)
- Espaço, radius e tokens de domínio do pitch viz (L3)
- Primitivos CSS (`.btn`, `.panel`, `.control-bar`, `.widget`, …) como contrato visual
- **Não** extrair `packages/ui` nesta fase (widgets React ficam em `apps/desktop`)

## Alternativas rejeitadas

- **Tailwind agora:** muda a stack CSS sem ganho claro com uma única app desktop e tokens já nomeados
- **Extrair `packages/ui` cedo:** sem segunda superfície UI, o pacote seria especulativo
- **Manter pitch/chalk como identidade de chrome:** a visão UX define Azul Prancheta; pitch fica no visualizador L3

## Consequências

- Novos estilos do desktop devem usar tokens semânticos; hex soltos fora de `:root` são anti-padrão
- Skins só sobrescrevem tokens allowlisted (ADR 0007), incluindo papéis Azul Prancheta
- React components / pacote compartilhado só quando surgir outra superfície (ex.: web) ou o desktop crescer o suficiente
