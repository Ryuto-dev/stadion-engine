# Data Packs (schema v1)

> **Português** | [English](data-packs.en.md)

Status: Marco 5 — formato inicial para criadores. O schema **ainda pode evoluir** até estabilizar.

Fixtures de exemplo: `packages/data/fixtures/sample-fictional` (futebol) e `packages/data/fixtures/sample-basketball` (basquete).

## O que é

Um Data Pack é um diretório (ou `.zip` extraído) com dados de clubes, atletas e competições. O motor valida o pack e, no futebol, converte para um universo jogável.

Exemplo oficial fictício: `packages/data/fixtures/sample-fictional/`.

## Layout

```text
meu-pack/
  manifest.json
  teams.csv
  athletes.csv
  competitions.json
```

### `manifest.json`

| Campo                | Obrigatório | Notas                                |
| :------------------- | :---------- | :----------------------------------- |
| `schemaVersion`      | sim         | `1`                                  |
| `id`                 | sim         | slug estável                         |
| `name`               | sim         | nome legível                         |
| `sport`              | sim         | ex.: `football`                      |
| `license`            | sim         | ex.: `CC-BY-SA-4.0` (packs oficiais) |
| `author`             | sim         |                                      |
| `description`        | não         |                                      |
| `files.teams`        | sim         | caminho CSV                          |
| `files.athletes`     | sim         | caminho CSV                          |
| `files.competitions` | sim         | caminho JSON                         |

### `teams.csv`

Colunas: `id,name,reputation,balance,transferBudget,wageBudget,strategyId`

### `athletes.csv`

Colunas fixas: `id,teamId,name,birthDate,positions,currentAbility,potentialAbility,wage,contractExpires`

- `positions`: valores separados por `|` (ex.: `mf|fw`)
- Colunas extras numéricas viram atributos do sport pack (no futebol: `finishing`, `shooting`, …)

### `competitions.json`

Array de objetos com `id`, `name`, `format` (`roundRobin`), `legs` (`1` ou `2`), `teamIds`, `tieBreakers`.

## Comandos

```bash
# validar
pnpm sim --validate-pack packages/data/fixtures/sample-fictional

# simular temporada a partir do pack
pnpm sim --sport football --pack packages/data/fixtures/sample-fictional --seed 42
```

## Licença dos packs oficiais

Sugestão registrada no ADR 0002: **CC BY-SA 4.0**. O campo `license` do manifesto deve refletir isso.
