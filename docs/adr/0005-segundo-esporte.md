# ADR 0005: Segundo esporte

> **Português** | [English](0005-second-sport.en.md)

**Status:** aceito  
**Data:** 2026-12-07

## Contexto

O desenho do kernel (interfaces `SportPack` / `MatchEngine`) precisa ser validado por um segundo esporte, suficientemente diferente do futebol (posse, placares altos, pouquíssimos empates).

## Decisão

Adotar **basquete** (`packages/sports/basketball`) como segundo sport pack (Marco 6).

## Consequências no kernel

- `formatStandingsTable` e `samplePoisson` foram promovidos ao kernel (uso compartilhado).
- Empates continuam modelados como opcionais: o motor de basquete resolve OT e não devolve `"draw"`.
- `PointsRules` comporta ligas vitória/derrota (`win: 1, draw: 0, loss: 0`) sem mudança de tipo.
- Guia: [`docs/sport-packs.md`](../sport-packs.md).

## Pendências

- [x] Listar candidatas e critérios (complexidade de partida, calendário, demanda)
- [x] Usar o segundo esporte para revisar as interfaces do kernel
- [x] Data Packs + save/load na CLI para basquete (paridade mínima)
- [ ] Mercado AI / UI desktop de basquete (ainda futebol-first)
