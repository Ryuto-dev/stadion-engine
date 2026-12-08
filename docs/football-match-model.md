# Modelo de partida — futebol Nível 1

> **Português** | [English](football-match-model.en.md)

Status: implementado em `@stadion-engine/football` (`football-level-1` v0.1.0).

## Visão geral

O Nível 1 estima gols esperados a partir da força ofensiva/defensiva dos titulares, amostra placares com Poisson e gera uma linha do tempo de eventos (chances, chutes, gols, cartões) nos 90 minutos.

## Atributos e setores

Atributos (escala 1–20, média ≈ 10): `finishing`, `shooting`, `passing`, `tackling`, `positioning`, `pace`, `stamina`.

Posições: `gk`, `df`, `mf`, `fw`, com pesos de setor para ataque e defesa (ver `ATTACK_SECTOR_WEIGHT` / `DEFENSE_SECTOR_WEIGHT`).

Para cada titular:

```text
attack_raw  = 0.45*finishing + 0.35*shooting + 0.20*passing
defense_raw = 0.45*tackling  + 0.40*positioning + 0.15*pace
```

A força do time é a média ponderada pelo setor e pela forma (`form`, padrão 1):

```text
atk = Σ(attack_raw  * w_atk(pos) * form) / Σ w_atk(pos)
def = Σ(defense_raw * w_def(pos) * form) / Σ w_def(pos)
```

## Gols esperados

```text
λ_casa = G_base * exp(k * (atk_casa - def_fora)) * H
λ_fora = G_base * exp(k * (atk_fora - def_casa)) / H
```

Parâmetros padrão (`DEFAULT_LEVEL1_PARAMS`):

| Símbolo  | Valor | Papel                              |
| :------- | ----: | :--------------------------------- |
| `G_base` |   1.3 | Média base de gols por time        |
| `k`      |  0.18 | Sensibilidade à diferença de força |
| `H`      |  1.12 | Vantagem de mandante               |

Os gols de cada time são amostrados de `Poisson(λ)` com o `Rng` injetado (algoritmo de Knuth).

## Eventos

1. Um evento `goal` por gol, com minuto amostrado por pesos (mais peso no fim do 1º tempo e nos minutos finais).
2. Chutes e chances extras via Poisson em cima dos gols.
3. Cartões amarelos/vermelhos com médias baixas independentes do placar.
4. Lista ordenada por minuto (e tipo como desempate estável).

## Calibração

```bash
pnpm calibrate:football
```

Critérios do Marco 1 (times iguais, 10 mil partidas, seed 42):

- média ≈ **2,6–2,8** gols/jogo
- mandante ≈ **42–46%**
- empates ≈ **24–28%**
- determinismo preservado

Medição de referência com os parâmetros padrão: ~2,617 gols/jogo, ~44,7% mandante, ~26,3% empates.

## Nível 2 — táticas

Eixos 0–100 (50 = equilibrado): `mentality`, `pressing`, `defensiveLine`, `width`.

Presets: `balanced`, `attacking`, `defensive`, `counter` (`tacticsFromStrategyId`).

Fatores multiplicativos modestos em `atk`/`def` (`computeTacticalModifiers`) antes do Poisson. O sport pack padrão usa `football-level-2` (versão `0.2.0`).

Além do λ de gols:

- Volume de chances/chutes e cartões responde aos eixos (`computeEventRateModifiers` em `events.ts`): mentalidade/amplitude sobem volume; pressão e linha alta sobem faltas/cartões; linha adversária alta concede mais.
- Forma e fadiga dos titulares entram em `computeTeamStrength` e amortecem o volume de eventos (`averageLineupReadiness`). O calendário dia a dia faz o descanso importar entre rodadas.
- Atributos ocultos `consistency` / `bigGame` (gerados 25–85) ajustam readiness; em jogos de alta “ocasião” (`computeMatchOccasion`) quem tem `bigGame` alto sobe e quem tem baixo cai. Consistência alta reduz a deriva diária de forma.
- Pressing alto também aumenta fadiga dos titulares após a partida.
- Mudar o preset do clube na UI (Club → Tactics) altera `defaultStrategyId` e vale para as próximas partidas.

Calibração:

```bash
pnpm calibrate:football      # nível 1
pnpm calibrate:football:l2   # nível 2 (balanced + attacking-vs-defensive)
```

Referência L2 balanced (5k–10k partidas, seed 42, times iguais):

- gols ≈ **2,5–2,8** / jogo (ainda nas bandas do Marco 1)
- chutes ≈ **8–10** / jogo; chances ≈ **11–13** / jogo
- amarelos ≈ **3,5–4,5** / jogo; vermelhos ≈ **0,1–0,2** / jogo
- casa atacante vs casa defensiva: mais chutes/chances do mandante; pressing alto → mais amarelos do mandante
- lineup cansado (fadiga alta / forma baixa) reduz volume de chutes e tende a mais amarelos

## Nível 3 — ticks 2D

`createFootballLevel3Engine` (v0.3.0): 90 ticks (1/minuto) em campo 105×68 com fases de posse:

1. **buildup** — próprio terço, avanço curto
2. **progress** — meio-campo, avanço maior (mentalidade/amplitude)
3. **final** — terço ofensivo; escada chance → chute → gol

Turnovers respondem a pressing adversário vs capacidade de retenção. Readiness (forma/fadiga/traits) e ocasião entram na força e na taxa de chances. Frames incluem `phase` para o visualizador (`PitchView`).

## Extensão

Novos níveis continuam como novas implementações de `MatchEngine`, sem alterar o contrato do kernel.
