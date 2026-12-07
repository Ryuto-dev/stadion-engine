# Roadmap

> **Português** | [English](ROADMAP.en.md)

Estimativas assumem desenvolvimento solo em tempo parcial e servem como referência, não como promessa.

**Estratégia:** construir o futebol primeiro, com a fronteira `kernel` / `sports/*` desenhada desde o início. Só extrair abstrações de verdade quando o segundo esporte entrar (Marco 6).

## Marco 0: Fundação (semana 1)

- [ ] Monorepo (pnpm workspaces): `kernel`, `sports/football`, `data`, `cli`
- [ ] TypeScript estrito, ESLint, Prettier, Vitest
- [ ] CI no GitHub Actions (lint, typecheck, testes)
- [ ] `LICENSE` (AGPL-3.0), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`
- [ ] Reservar nomes: organização no GitHub, escopo `@stadion-engine` no npm, domínio
- [ ] PRNG com seed (`mulberry32` ou PCG) no kernel + testes de reprodutibilidade
- [ ] Tipos agnósticos no kernel: `Participant`, `Athlete`, `Fixture`, `Competition`
- [ ] Interface `SportPack` e `MatchEngine` (ver `ARCHITECTURE.md`)

## Marco 1: Match Engine de futebol, Nível 1 (semanas 2 a 3)

- [ ] Força ofensiva/defensiva derivada de atributos e escalação
- [ ] Gols esperados com ajuste de mandante, amostragem tipo Poisson
- [ ] Eventos distribuídos nos 90 min (chances, chutes, gols, cartões)
- [ ] Script de **calibração em lote** (10 mil partidas): média de gols, % mandante, distribuição de placares
- [ ] `docs/football-match-model.md` com as fórmulas

**Critério de pronto:** média de ~2,6 a 2,8 gols/jogo, mandante vencendo ~42 a 46%, empates ~24 a 28%, sem violar determinismo.

## Marco 2: Universo e temporada (semanas 4 a 6)

- [ ] Gerador procedural de nomes, atletas (curva de idade, CA/PA, posições) e clubes
- [ ] Calendário round-robin e tabela com critérios de desempate (no kernel)
- [ ] Evolução e declínio de atletas, fadiga e lesões simples
- [ ] CLI: `pnpm sim --sport football --seed 42` imprime a tabela final

**Critério de pronto:** rodar 20 temporadas em segundos sem inflação de atributos nem clubes "imortais".

> **Abrir o repositório ao público ao concluir o Marco 2** (README, issues e "good first issues" prontos).

## Marco 3: Persistência e UI mínima

- [ ] Save em SQLite via camada de repositórios
- [ ] Interface simples (Tauri ou Electron + React): tabela, escalação, tática, resultados
- [ ] Execução do núcleo em Worker Thread sem travar a UI

## Marco 4: Clubes de IA, mercado e finanças

- [ ] Contratos, orçamento, janelas de transferência
- [ ] IA de decisão de clubes (compra, venda, renovação)

## Marco 5: Data Packs v1

- [x] Schema versionado (JSON/CSV) e validador com mensagens claras
- [x] Importação/exportação e documentação para criadores
- [ ] Congelar o schema só após estabilidade dos Marcos 2 e 3

## Marco 6: Segundo esporte (prova da abstração)

- [x] Escolher uma modalidade bem diferente do futebol (sugestão: basquete, por posse de bola e placares altos)
- [x] Implementar `sports/basketball` usando apenas a interface `SportPack`
- [x] Registrar em ADR tudo o que precisou mudar no kernel
- [x] Refatorar o kernel com base no que o segundo esporte revelou
- [x] Documentar o guia "Como criar um sport pack"

## Marco 7: Fidelidade tática do futebol (opcional)

- [ ] Nível 2: modificadores táticos (pressão, linha, largura, mentalidade)
- [ ] Nível 3: ticks discretos com posições 2D e visualizador

## Sustentabilidade

- [ ] Após o Marco 2/3: GitHub Sponsors / Open Collective com transparência de gastos
- [ ] Roadmap e decisões públicas (ADRs em `docs/adr/`)
