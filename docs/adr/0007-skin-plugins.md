# ADR 0007: Skins como plugins de tokens

> **Português** | [English](0007-skin-plugins.en.md)

**Status:** aceito  
**Data:** 2026-12-07

## Contexto

A UI desktop usa tokens CSS ([ADR 0006](0006-design-system.md)). Queremos que jogadores possam trocar a identidade visual via skins, e no futuro um **editor à parte** gere esses packs — sem fork do app nem reescrita de componentes React.

## Decisão

Adotar **skins v1 = pacotes de tokens** (CSS custom properties na allowlist):

- Layout e componentes permanecem no app; a skin só sobrescreve variáveis (`--pitch`, `--accent`, fontes, spacing…).
- Formato: pasta com `manifest.json` + arquivo de tokens (`tokens.css` ou `tokens.json`).
- O desktop valida (allowlist + valores seguros) e aplica via `<style id="stadion-skin">` em `:root`.
- Persistência: cópia do CSS validado em `localStorage` para sobreviver a restart.
- Editor externo futuro consome o mesmo schema; **não** entra neste monorepo neste ciclo.

### Ameaças (CSS injection)

Tokens de usuário são tratados como não confiáveis. Em v1 rejeitamos:

- Nomes fora da allowlist
- `url(`, `expression(`, `@import`, `</`, javascript:
- Caracteres de quebra de declaração perigosos em valores

## Alternativas rejeitadas

- **Skin = swap de componentes React:** acopla o editor ao código do jogo e quebra upgrades.
- **Temas só embutidos no binário:** não atende plugins nem editor externo.
- **CSS arbitrário completo:** risco alto de XSS/injection no WebView.

## Consequências

- Novos tokens de UI devem entrar na allowlist documentada se forem skináveis.
- `@font-face` / assets de fonte ficam para v2.
- Marketplace e zip ficam para fases posteriores; pasta local basta no MVP.
