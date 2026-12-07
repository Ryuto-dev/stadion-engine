# ADR 0001: Nome do projeto

> **Português** | [English](0001-project-name.en.md)

**Status:** proposto
**Data:** 2026-12-07

## Contexto

Buscamos um nome neutro (não restrito ao futebol), curto e com boa sonoridade para um motor de simulação esportiva open-source.

## Decisão

Adotar **Stadion Engine**. "Stadion" remete ao estádio e à prova original da Grécia antiga, e "Engine" deixa clara a natureza de motor, não de jogo.

## Riscos conhecidos

- Existe uma empresa de tecnologia esportiva chamada Stadion (pacotes npm sob `@stadionhq`) que atua em engajamento de torcedores. Há risco de confusão de marca.
- "Stadion" é palavra comum ("estádio" em alemão, holandês e polonês), o que dificulta buscas.
- Existe um pacote Python `stadion` no PyPI (área diferente).

## Mitigações

- Usar sempre o nome composto "Stadion Engine" e o escopo `@stadion-engine`.
- Identidade visual distinta da empresa homônima.
- Consultar INPI/WIPO antes de qualquer monetização ou divulgação ampla.
- Se a checagem apontar conflito real, renomear antes do Marco 2 (abertura pública).

## Pendências

- [ ] Confirmar disponibilidade de GitHub, npm e domínio.
- [ ] Consulta de marca.
