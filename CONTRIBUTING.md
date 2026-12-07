# Contribuindo com o Stadion Engine

Obrigado pelo interesse! O projeto está em pré-alfa, então mudanças grandes devem ser discutidas em uma issue antes do PR.

## Como contribuir

1. Procure issues com a etiqueta `good first issue`.
2. Faça um fork e crie uma branch (`feat/...`, `fix/...`, `docs/...`).
3. Instale as dependências com `pnpm install` (use pnpm, não npm nem yarn) e rode localmente: `pnpm lint && pnpm typecheck && pnpm test`.
4. Abra o PR descrevendo **o que mudou e por quê**.

## Regras do núcleo

- Sem `Math.random()`: use o `Rng` injetado.
- Sem I/O dentro de `packages/kernel` ou `packages/sports/*`.
- **O kernel não pode importar sport packs** nem usar vocabulário de um esporte específico.
- Toda mudança em fórmulas exige atualizar o documento do modelo correspondente e anexar o relatório de calibração (antes e depois).
- Testes são obrigatórios para lógica nova.

## Criando ou estendendo um sport pack

- Implemente a interface `SportPack` e coloque o código em `packages/sports/<esporte>/`.
- Inclua um script de calibração e um documento `docs/<esporte>-match-model.md`.
- Não proponha mudanças no kernel só para atender a um esporte sem uma issue explicando o motivo.

## Clean-room

Não envie código, assets, tabelas ou dados extraídos de outros jogos ou de engenharia reversa. Referências conceituais públicas são bem-vindas, desde que citadas e reescritas com suas próprias palavras.

## Direitos sobre contribuições

Contribuições são licenciadas sob a **AGPL-3.0-or-later**, a mesma do projeto. Os commits devem conter `Signed-off-by` (DCO: `git commit -s`), confirmando que você tem o direito de enviar o código.

## Conduta

Seja respeitoso. Veja o `CODE_OF_CONDUCT.md`.
