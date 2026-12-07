# Stadion Engine

> **Português** | [English](README.en.md)

Motor open-source de **simulação de gerenciamento esportivo**: determinístico, headless e extensível por _sport packs_. O futebol é a primeira modalidade.

> **Status:** pré-alfa. Ainda sem versão jogável. Veja o [ROADMAP](ROADMAP.md).

## O que é

- Um **kernel** agnóstico de esporte (RNG com seed, calendário, competições, progressão, finanças, mercado).
- **Sport packs**: módulos de modalidade (partida, atributos, táticas, posições). O primeiro é `football`.
- Um **universo fictício procedural** (clubes, atletas e competições gerados por _seed_).
- Um formato aberto de **Data Packs** para a comunidade criar e compartilhar bases de dados.

## O que NÃO é

- Não contém código, assets, marcas ou bases de dados de nenhum outro jogo.
- Não distribui nomes reais, escudos ou licenças de ligas. Isso fica por conta dos Data Packs criados pelos usuários.
- Não é afiliado a nenhum jogo ou empresa de software esportivo.

## Princípios

1. **Determinismo:** mesma _seed_ + mesma versão = mesmo resultado.
2. **Núcleo puro:** funções que recebem estado e retornam novo estado, sem I/O escondido.
3. **Kernel agnóstico:** nada de "gol" ou "escalação" no kernel; ele fala em participantes, pontuação e partidas.
4. **Transparência:** as fórmulas dos modelos são documentadas em `docs/`.
5. **Calibração por dados:** toda mudança em um modelo é validada por simulação em lote.
6. **Clean-room:** código escrito do zero, sem engenharia reversa de software de terceiros.

## Começando (meta do Marco 1)

```bash
git clone <url-do-repo>
cd stadion-engine
pnpm install
pnpm sim --sport football --seed 42 --teams 20
# tabela após N temporadas:
pnpm sim --sport football --seed 42 --teams 10 --seasons 20
```

## Estrutura

```text
apps/
  desktop/         # Tauri 2 + React (tabela, escalação, táticas, resultados)
packages/
  kernel/          # RNG, calendário, competições, progressão, finanças (agnóstico)
  sports/
    football/      # match engine, atributos, táticas, posições do futebol
  data/            # schemas e validadores de Data Packs
  persist/         # repositório SQLite de saves (node:sqlite)
  i18n/            # i18next + locales (en, pt) para camadas de apresentação
  cli/             # runner de terminal e relatórios de calibração
docs/              # arquitetura, modelos matemáticos, ADRs
```

Desktop (UI no browser ou shell Tauri):

```bash
pnpm desktop:dev          # Vite em http://localhost:1420
pnpm desktop:tauri dev    # janela nativa (requer Rust + WebKitGTK no Linux)
```

Pacotes npm (gerenciados com pnpm workspaces) planejados sob o escopo `@stadion-engine/*` (ex.: `@stadion-engine/kernel`, `@stadion-engine/football`).

## Licença

- **Código:** [GNU AGPL-3.0-or-later](LICENSE)
- **Universo fictício e Data Packs oficiais:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Apoie o projeto

Ainda não há campanha de doações. Quando houver um marco jogável, o projeto abrirá GitHub Sponsors e/ou Open Collective, com prestação de contas pública. Doações apoiam a manutenção e **não criam obrigação de prazos ou funcionalidades**.
