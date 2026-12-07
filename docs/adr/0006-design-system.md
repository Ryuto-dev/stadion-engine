# ADR 0006: Design system (tokens CSS no desktop)

> **Português** | [English](0006-design-system.en.md)

**Status:** aceito  
**Data:** 2026-12-07

## Contexto

O desktop (`apps/desktop`) já tem uma identidade informal — campo escuro, chalk, accent lima, IBM Plex + Archivo Narrow — concentrada em `styles.css`. Antes de polir a UI, precisamos congelar a fundação visual sem over-engineering (ainda há uma única superfície de UI).

## Decisão

Adotar um **design system documentado + CSS custom properties** em `apps/desktop/src/styles.css`:

- Doc canônica: [`docs/design-system.md`](../design-system.md)
- Tokens de cor (pitch/chalk), aliases semânticos (`--color-*`), espaço, radius e pitch viz
- Primitivos CSS existentes (`.btn`, `.panel`, `.tab`, `.field`, `.table`, …) como contrato visual
- **Não** extrair `packages/ui` nem primitives React nesta fase

## Alternativas rejeitadas

- **Tailwind agora:** muda a stack CSS sem ganho claro com uma única app desktop e tokens já nomeados
- **Extrair `packages/ui` cedo:** sem segunda superfície UI, o pacote seria especulativo
- **Redesign de marca:** a identidade pitch/chalk já diferencia o produto; polish vem depois da fundação

## Consequências

- Novos estilos do desktop devem usar tokens; hex soltos fora de `:root` são anti-padrão
- Polish de layout/hierarquia pode seguir sem reabrir a paleta
- React components / pacote compartilhado só quando surgir outra superfície (ex.: web) ou o desktop crescer o suficiente
