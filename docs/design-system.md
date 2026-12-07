# Design System — Stadion Engine

> **Português** | [English](design-system.en.md)

Fundação visual do desktop (`apps/desktop`). Sem pacote `packages/ui` nesta fase — ver [ADR 0006](adr/0006-design-system.md).

## Princípios

1. **Campo-first:** o fundo evoca gramado noturno; a UI é um sports-manager, não um dashboard genérico.
2. **Chalk on turf:** texto claro (`chalk`) sobre verde profundo (`pitch` / `pitch-deep`).
3. **Accent só quando importa:** lima (`accent`) para CTA, tab ativa, destaques numéricos e estado selecionado — não para decoração.
4. **Números tabulares:** tabelas e placares usam `font-variant-numeric: tabular-nums`.
5. **Marca composta:** sempre “Stadion Engine” (ADR 0001), em tipografia display uppercase no brand bar.
6. **Novos estilos só via tokens:** classes novas referenciam variáveis CSS; sem hex soltos fora de `:root`.

## Onde vivem os tokens

Fonte da verdade: [`apps/desktop/src/styles.css`](../apps/desktop/src/styles.css) (`:root`).

Fontes carregadas em [`apps/desktop/index.html`](../apps/desktop/index.html).

## Marca / canal

Canal YouTube: **Stadion TV** — frase de apoio: **Stadion Engine**.

Marca aprovada (avatar / logo): [`design/logo-youtube-channel.jpg`](../design/logo-youtube-channel.jpg)

Banner do canal: [`design/banner-youtubechannel.jpg`](../design/banner-youtubechannel.jpg) — **2560×1440**; lockup inteiro dentro da safe area central (~1546×423, “visível em todos os dispositivos”).

Marca d’água (PNG transparente):

- Lockup: [`watermark-stadion-tv.png`](../design/watermark-stadion-tv.png) (512) / [`-256`](../design/watermark-stadion-tv-256.png) / [`-128`](../design/watermark-stadion-tv-128.png)
- Só ícone: [`watermark-icon.png`](../design/watermark-icon.png) (melhor canto do vídeo / brand do YouTube)
- Soft 70%: [`watermark-stadion-tv-soft.png`](../design/watermark-stadion-tv-soft.png)

- Ícone: bowl de estádio abstrato (2 arcos chalk + trapézio lima no centro) — **multi-esporte**, sem campo de futebol, sem bola
- Wordmark: `STADION TV` condensado uppercase em chalk
- Apoio: `Stadion Engine` menor, tracking aberto, tom mute
- Fundo: pitch-deep sólido; accent só no ponto de ênfase do ícone

## Paleta

| Token          | Hex / valor                 | Uso                              |
| :------------- | :-------------------------- | :------------------------------- |
| `--pitch`      | `#0f241c`                   | Base verde-escuro                |
| `--pitch-deep` | `#0a1813`                   | Fundo profundo, inputs           |
| `--turf`       | `#1f6b45`                   | Verde médio (nome de identidade) |
| `--chalk`      | `#e8f0e4`                   | Texto primário                   |
| `--mute`       | `#9bb3a6`                   | Texto secundário, labels         |
| `--accent`     | `#d2f26b`                   | CTA, ativo, destaque             |
| `--line`       | `rgba(232, 240, 228, 0.14)` | Bordas                           |
| `--danger`     | `#ff8f7a`                   | Erros / status crítico           |
| `--panel`      | `rgba(14, 32, 26, 0.92)`    | Superfícies de painel            |

Aliases semânticos (mesmos valores): `--color-bg` → pitch-deep, `--color-fg` → chalk, `--color-muted` → mute, `--color-accent` → accent, `--color-border` → line, `--color-danger` → danger, `--color-surface` → panel.

### Pitch (visualizador L3)

| Token           | Hex       | Uso                  |
| :-------------- | :-------- | :------------------- |
| `--pitch-grass` | `#1f6b3a` | Gramado SVG          |
| `--pitch-home`  | `#f4d35e` | Marcadores mandante  |
| `--pitch-away`  | `#4cc9f0` | Marcadores visitante |

## Tipografia

| Papel           | Família                 | Token            | Uso                                 |
| :-------------- | :---------------------- | :--------------- | :---------------------------------- |
| Body / UI       | IBM Plex Sans           | `--font-ui`      | Texto, controles, tabelas           |
| Display / brand | Archivo Narrow          | `--font-display` | Brand bar, posições (`.pos`)        |
| Label           | UI, uppercase, ~0.75rem | —                | Labels de field e headers de tabela |
| Numeric         | UI + tabular-nums       | —                | Placar, P/W/D/L, CA                 |

## Espaçamento e radius

| Token         | Valor            |
| :------------ | :--------------- |
| `--space-1`   | `0.25rem` (4px)  |
| `--space-2`   | `0.5rem` (8px)   |
| `--space-3`   | `0.75rem` (12px) |
| `--space-4`   | `1rem` (16px)    |
| `--space-5`   | `1.5rem` (24px)  |
| `--radius-sm` | `0.25rem`        |
| `--radius-md` | `0.4rem`         |

## Primitivos CSS (contrato visual)

Classes em `styles.css` — **não** são componentes React ainda:

| Classe                                          | Papel                                                |
| :---------------------------------------------- | :--------------------------------------------------- |
| `.btn`                                          | CTA primário (fundo accent)                          |
| `.panel`                                        | Superfície com borda e padding                       |
| `.tab` / `.tabs` / `.sub-nav`                   | Navegação por abas (pill, accent quando selecionada) |
| `.field`                                        | Label + input/select                                 |
| `.table`                                        | Tabela de classificação / dados                      |
| `.brand-bar`                                    | Cabeçalho com marca (lobby / legado)                 |
| `.controls`                                     | Faixa de simulação (lobby setup)                     |
| `.status` / `.status.error`                     | Feedback de progresso ou erro                        |
| `.app-shell` / `.shell-main` / `.shell-content` | Layout FM do jogo (sidebar + main)                   |
| `.sidebar` / `.sidebar-link`                    | Nav lateral do observador                            |
| `.title-bar`                                    | Contexto de temporada + Continue / Save              |
| `.screen-title`                                 | Título display de cada tela                          |
| `.inbox-row` / `.inbox-detail`                  | Lista e detalhe de notícias                          |
| `.home-panel` / `.home-grid`                    | Blocos densos da Home                                |

Ao polir a UI, reutilizar essas classes (ou estendê-las) em vez de inventar novas superfícies.

## Skins / plugins

Skins **não** trocam layout React — só sobrescrevem tokens CSS allowlisted. Contrato e ameaças: [ADR 0007](adr/0007-skin-plugins.md).

Pack v1:

```text
my-skin/
  manifest.json
  tokens.css    # ou tokens.json
```

Allowlist (nomes): `--pitch`, `--pitch-deep`, `--turf`, `--chalk`, `--mute`, `--accent`, `--line`, `--danger`, `--panel`, `--color-*`, `--pitch-grass`, `--pitch-home`, `--pitch-away`, `--font-ui`, `--font-display`, `--space-*`, `--radius-*`.

O desktop aplica via `#stadion-skin` em `:root` e pode persistir o CSS validado em `localStorage`. Editor externo futuro exporta o mesmo schema.

## Anti-padrões

- Tema roxo / glow / glassmorphism genérico de “AI UI”
- Light mode nesta fase (`color-scheme: dark` fixo)
- Cards decorativos sem interação
- Badges flutuantes / overlays no visualizador de pitch
- Hex literais em regras de componente (exceto definição em `:root`)
- Tipografia system/Inter/Roboto como default de produto

## Próximos passos (fora desta fundação)

- Extrair primitivos React ou `packages/ui` só quando existir segunda superfície UI
- Polish de layout das tabs / hierarquia visual
- i18n do desktop
