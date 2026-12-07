# Como criar um Sport Pack

> **Português** | [English](sport-packs.en.md)

Um **sport pack** é um pacote em `packages/sports/<id>` que implementa a interface `SportPack` do kernel. O kernel hospeda calendário, tabela, IDs e persistência genérica; o pack define atributos, partida e regras de pontuação.

## Checklist mínimo

1. Criar `packages/sports/<id>` com `package.json` (`@stadion-engine/<id>`) e dependência de `@stadion-engine/kernel`.
2. Definir posições e atributos (`AthleteModel`).
3. Definir a folha de partida (`TSheet`) — escalação, tática, o que o motor precisa.
4. Implementar `MatchEngine.simulate(input, rng)` retornando ao menos `MatchOutcome` (`scores` + `winner` opcional).
5. Declarar `competitionRules` (`points`, `tieBreakers`).
6. Expor `create<Sport>SportPack()` e registrar o esporte na CLI (`--sport <id>`).
7. Cobrir com testes de determinismo (mesmo seed → mesmo placar).

## O que o kernel já oferece

| Peça                                                     | Uso                                           |
| :------------------------------------------------------- | :-------------------------------------------- |
| `Rng` / `createRng`                                      | Simulação reprodutível                        |
| `generateRoundRobinFixtures`                             | Calendário                                    |
| `applyFixtureResult` / `sortStandings`                   | Tabela                                        |
| `formatStandingsTable`                                   | Saída ASCII (rótulos de placar configuráveis) |
| `samplePoisson`                                          | Amostragem discreta compartilhada             |
| Tipos `Athlete`, `Participant`, `Fixture`, `Competition` | Modelo agnóstico                              |

## Lições do basquete (Marco 6)

- Empates são opcionais: o motor pode resolver prorrogação e nunca devolver `"draw"`.
- `PointsRules.draw` continua existindo para esportes que empatam; ligas só vitória/derrota usam `win: 1, loss: 0`.
- Placares altos funcionam com o vocabulário agnóstico `scoreFor` / `scoreAgainst` (PF/PA na CLI).
- Não importe `@stadion-engine/i18n` no pack — strings de UI ficam na camada de apresentação.

## Referências

- Interfaces: `packages/kernel/src/sport-pack.ts`
- Exemplo maduro: `packages/sports/football`
- Exemplo enxuto (prova de abstração): `packages/sports/basketball`
- ADR: `docs/adr/0005-segundo-esporte.md`
