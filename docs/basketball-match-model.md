# Modelo de partida de basquete (Nível 1)

> **Português** | [English](basketball-match-model.en.md)

Status: Marco 6 — motor enxuto para validar o `SportPack`.

## Ideia

1. Derivar `offense` / `defense` dos cinco titulares (atributos + forma/fadiga).
2. Pontos esperados:

```text
λ_casa = baseline * H * (off_casa / def_fora)
λ_fora = baseline * (off_fora / def_casa)
```

3. Amostrar placar como soma de Poissons menores (média alta, determinística).
4. Se empatar no tempo regulamentar, somar períodos de OT até haver vencedor.

## Calibração

```bash
pnpm calibrate:basketball
```

Alvos soft (times iguais, 10k partidas):

| Métrica              | Faixa          |
| :------------------- | :------------- |
| Pontos totais / jogo | ~205–235       |
| Vitória mandante     | ~52–65%        |
| Prorrogação          | ~2–10%         |
| Empates              | 0% (sempre OT) |
