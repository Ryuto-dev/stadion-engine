# Visão de UX e Princípios da Interface

Motor de Simulação de Futebol · Documento 1 de 6 · Versão 0.1 (rascunho)

```

```

## 1. Propósito do documento

Este documento define **o que a interface precisa ser** e **por que**, antes de definir como será construída. Ele é a referência para decisões de design e para os agentes de código: quando houver dúvida em qualquer tela, widget ou atalho, a resposta deve estar aqui ou ser derivável daqui.

Os próximos documentos (arquitetura de informação, design system, catálogo de widgets, contrato UI ↔ Núcleo e roadmap de migração) detalham e operacionalizam estes princípios.

**Contexto atual:** o projeto está em pré-alfa, com motor funcional, arquitetura em três camadas (Apresentação, Núcleo de Simulação headless, Persistência) e interface em **Tauri**. A reformulação da interface não deve exigir mudanças no Núcleo além de contratos de consulta bem definidos.

## 2. Visão em uma frase

> Uma interface de gerenciamento de futebol **densa, rápida e totalmente operável pelo teclado**, montada a partir de **widgets reutilizáveis** e **personalizável por skins**, que transforma muita informação em decisões ágeis.

## 3. Público-alvo

| Perfil                           | O que valoriza                                        | Implicação para a interface                                              |
| :------------------------------- | :---------------------------------------------------- | :----------------------------------------------------------------------- |
| **Veterano de simulação**        | Velocidade, atalhos, densidade de dados, saves longos | Teclado em tudo, tabelas ricas, zero cliques desnecessários              |
| **Entusiasta de dados**          | Atributos, estatísticas, comparações, filtros         | Tabelas configuráveis, ordenação e filtros poderosos, exportação         |
| **Criador de conteúdo (modder)** | Personalizar, compartilhar, importar                  | Skins editáveis, layouts salváveis, _data packs_ de interface            |
| **Jogador casual de FM-like**    | Clareza, orientação, não se perder                    | Caixa de entrada guiada, paleta de comandos com busca, dicas contextuais |

O perfil primário é o **veterano**. O casual é atendido por clareza e descoberta, nunca por simplificar a ponto de esconder informação.

## 3.1 O que "inspirado no Football Manager" significa aqui

A inspiração é de **filosofia e ergonomia**, não de aparência copiada.

**O que adotamos (convenções do gênero, não protegidas):**

- Navegação lateral por áreas de gestão (Caixa de Entrada, Elenco, Tática, Calendário, Transferências, Finanças, Competições, Staff, Olheiros).
- Telas compostas por painéis de informação densa.
- Tabelas de jogadores como elemento central, com colunas configuráveis.
- Atributos em escala de 1 a 20 com gradiente de cor.
- Fluxo de jogo orientado a um botão sempre presente de "Continuar/Avançar".
- Caixa de entrada como centro de eventos e decisões.

**O que NÃO copiamos (alinhado à estratégia _clean-room_):**

- Ícones, logotipos, fontes, texturas, imagens ou qualquer asset de terceiros.
- Layout pixel a pixel, nomes de telas proprietários ou marca "Football Manager" em qualquer lugar visível.
- Textos, mensagens e microcopy de outro produto.

**O que fazemos diferente (diferenciais):**

- Interface por **widgets** recombináveis, não telas fixas.
- **Teclado em primeiro lugar**, com paleta de comandos universal.
- **Skins editáveis** pelo usuário, com tokens documentados.
- Desempenho percebido como requisito de produto: nada trava enquanto o universo simula.

## 4. Princípios de design

Cada princípio tem uma regra prática e um teste de aceitação, para que possa ser verificado em revisão de código e de design.

### P1. Densidade com hierarquia

Mostrar muita informação, mas sempre com ordem clara de importância.

- **Regra:** cada widget tem no máximo um elemento de destaque principal; o restante usa pesos tipográficos e cores secundárias.
- **Teste:** em 3 segundos, um usuário consegue dizer qual é a informação mais importante do widget.

### P2. Teclado primeiro, mouse sempre possível

Toda ação possível com o mouse deve ser possível com o teclado, e vice-versa.

- **Regra:** nenhuma ação existe sem um **Command ID**. Atalho é apenas um apelido para o comando. Botões, menus e a paleta de comandos disparam o mesmo comando.
- **Teste:** é possível completar o ciclo "avançar → ler caixa de entrada → ajustar escalação → avançar" sem tocar no mouse.

### P3. Tudo é um widget

Telas são apenas composições de widgets em uma grade.

- **Regra:** nenhuma tela contém lógica de apresentação própria que não possa ser um widget. Widgets não conhecem a tela que os hospeda.
- **Teste:** um widget pode ser movido de uma tela para outra, sem alterar seu código.

### P4. A interface nunca trava

A simulação é assíncrona; a interface reage a ela, e não espera por ela.

- **Regra:** nenhuma consulta ao Núcleo bloqueia a renderização. Todo widget tem estados explícitos de carregamento, vazio e erro.
- **Teste:** durante a simulação de várias semanas, o usuário ainda navega, abre a paleta de comandos e vê progresso real.

### P5. Informação nunca depende só de cor

Cor reforça significado, não o carrega sozinha.

- **Regra:** atributos, status e alertas sempre incluem número, ícone ou texto, além de cor.
- **Teste:** a interface continua totalmente compreensível em escala de cinza.

### P6. Consistência acima de novidade

O mesmo conceito é sempre apresentado do mesmo jeito.

- **Regra:** um jogador, um clube ou um atributo tem uma única representação canônica reutilizada em todo o produto (ex.: Chip de Jogador, Badge de Atributo).
- **Teste:** dois widgets diferentes que mostram o mesmo dado usam o mesmo componente.

### P7. Descobrível, não óbvio demais

O veterano não deve ser atrapalhado, e o novato não deve ficar perdido.

- **Regra:** todo atalho aparece em tooltip e na ajuda (`?`); a paleta de comandos (`Ctrl+K`) é o plano de resgate universal.
- **Teste:** um usuário novo encontra qualquer ação pela paleta em menos de 10 segundos.

### P8. Personalização sem quebrar a identidade

O usuário pode mudar aparência e disposição, mas dentro de limites seguros.

- **Regra:** skins só alteram **tokens**; layouts só reorganizam **widgets**. Nenhum dos dois altera comportamento.
- **Teste:** qualquer skin válida mantém contraste mínimo e legibilidade de dados.

## 5. Identidade visual

### 5.1 Direção estética

A paleta padrão é **Azul Prancheta**: neutra, limpa e voltada à análise, evocando uma prancheta tática e uma sala de análise de desempenho. O tema **escuro** é o principal; o claro é derivado dos mesmos tokens.

| Papel                    | Token          | Valor padrão (escuro) |
| :----------------------- | :------------- | :-------------------- |
| Fundo da aplicação       | `--bg-app`     | `#0F1722`             |
| Superfície de widget     | `--bg-surface` | `#182436`             |
| Destaque (ação primária) | `--accent`     | `#3B9EFF`             |
| Positivo                 | `--positive`   | `#34D399`             |
| Negativo                 | `--negative`   | `#F87171`             |
| Alerta                   | `--warning`    | `#FBBF24`             |

Os valores completos (superfícies intermediárias, bordas, textos, estados de foco e hover) ficam no documento de **Design System**.

### 5.2 Skins editáveis pelo usuário

O projeto já possui um sistema de skins com cores editáveis. Esta visão estabelece as regras para que ele continue seguro e consistente:

1. **Tudo é token.** Nenhum componente usa cor literal; todos consomem tokens semânticos (`--accent`, `--bg-surface`, `--positive`), nunca nomes de cor (como "azul").
2. **Tokens semânticos, não decorativos.** O usuário edita _papéis_ ("cor de destaque"), e não elementos soltos ("cor do botão da tela de finanças").
3. **Skin é um arquivo de dados.** Formato JSON versionado, importável e exportável, para compartilhamento pela comunidade.
4. **Validação de acessibilidade na edição.** O editor de skins avisa quando um par de tokens não atinge contraste mínimo (referência: WCAG AA, 4.5:1 para texto normal) e oferece correção automática opcional.
5. **Skin padrão sempre disponível.** O usuário pode restaurar o Azul Prancheta a qualquer momento.
6. **Cores de significado têm proteção.** Positivo, negativo e alerta podem ser alterados, mas o editor impede que dois deles fiquem indistinguíveis entre si.

### 5.3 Escala de atributos (1 a 20)

A escala de atributos é a assinatura visual do gênero. Regras:

- Gradiente de **frio para quente** conforme o valor, com faixas bem definidas (baixo, médio, bom, muito bom, elite).
- O **número é sempre exibido**, a cor é reforço.
- Existe um **modo alternativo para daltonismo** (por exemplo, azul para laranja), selecionável independentemente da skin.
- A escala é um conjunto de tokens próprio (`--attr-1` a `--attr-20`, ou faixas), editável dentro da skin.

### 5.4 Tipografia e ritmo

- Fonte de interface sem serifa, com **algarismos tabulares** (obrigatório para alinhar colunas numéricas).
- Escala tipográfica curta e fixa (poucos tamanhos), pensada para densidade.
- Espaçamento baseado em grade de 4 px.
- Três níveis de densidade selecionáveis: **Confortável**, **Padrão** e **Compacta**.

## 6. Modelo de interação

### 6.1 Estrutura geral da tela

```text
+----------------------------------------------------------------+
| Barra superior: contexto do clube / liga · busca (Ctrl+K)      |
+--------+-------------------------------------------------------+
|        |  Abas da área atual                                   |
| Menu   +-------------------------------------------------------+
| lateral|                                                       |
| (áreas)|   Grade de widgets (slots, redimensionáveis)          |
|        |                                                       |
+--------+-------------------------------------------------------+
| Barra de controle: DATA · fase/status    …  [sec.] [Avançar ►] |
+----------------------------------------------------------------+
```

**Barra de controle (rodapé):** data do jogo em evidência à esquerda; ações secundárias e **Avançar** (CTA primário) à direita. Status curto de simulação/atalhos vive na zona esquerda da mesma faixa (sem barra de status separada nesta fase).

### 6.2 Widgets como peças

Um widget é uma unidade autocontida com contrato declarativo:

- **Identidade:** ID único, nome, descrição.
- **Dados:** qual _view model_ consome do Núcleo.
- **Tamanho:** mínimo, máximo e preferido, em unidades da grade.
- **Estados:** carregando, vazio, erro, normal.
- **Ações:** lista de comandos que expõe, cada um com Command ID.
- **Foco:** como recebe e devolve foco do teclado.

Uma tela é um **layout**: uma grade com widgets posicionados. Layouts são dados, portanto salváveis, duplicáveis e compartilháveis.

### 6.3 Teclado em tudo

| Camada                            | Comportamento                                                                      |
| :-------------------------------- | :--------------------------------------------------------------------------------- |
| **Paleta de comandos** (`Ctrl+K`) | Busca difusa por telas, jogadores, clubes, widgets e ações                         |
| **Navegação global**              | `G` seguido de uma letra, ou `Alt+1..9`, leva às áreas principais                  |
| **Abas**                          | `Ctrl+[` e `Ctrl+]`, ou `Tab` nas abas quando focadas                              |
| **Foco entre widgets**            | Setas ou `H J K L`; `Enter` entra no widget, `Esc` sai                             |
| **Tabelas**                       | Setas por linha, tecla para ordenar coluna, `/` para filtrar, `Enter` abre detalhe |
| **Avançar o jogo**                | `Espaço` ou `Ctrl+Enter`, consistente em todas as telas                            |
| **Ajuda**                         | `?` mostra atalhos da tela atual                                                   |

Regras de projeto:

1. **Registro central de comandos**: comando → ação → atalho padrão, tudo como dados.
2. **Remapeamento** pelo usuário, com detecção de conflitos.
3. **Foco sempre visível**: o indicador de foco é parte do design system e não pode ser removido por skin.
4. **Sem armadilhas de foco**: `Esc` sempre permite sair do contexto atual.
5. **Atalhos contextuais** têm prioridade sobre globais apenas dentro do widget focado, e isso é documentado.

### 6.4 Feedback da simulação

- Progresso de simulação sempre visível na barra de status, com possibilidade de cancelar ou pausar.
- Eventos que exigem decisão aparecem na Caixa de Entrada, e não como interrupções modais, exceto os realmente bloqueantes (por exemplo, partida a ser jogada).
- Alterações feitas pelo usuário têm confirmação visual imediata e, quando possível, são desfazíveis.

## 7. Acessibilidade e inclusão

- **Contraste:** mínimo WCAG AA em todas as skins oficiais.
- **Daltonismo:** modo alternativo da escala de atributos e de cores de estado.
- **Escala de interface:** ajuste de zoom de 80% a 150% sem quebrar layouts.
- **Teclado:** conformidade com navegação completa, que é também requisito de acessibilidade.
- **Movimento:** animações mínimas e respeitando a preferência do sistema por movimento reduzido.
- **Idioma:** interface preparada para internacionalização desde o início (textos em arquivos de tradução, nunca fixos no código), com o português do Brasil como idioma de referência.

## 8. Desempenho como requisito de UX

Os números abaixo são metas iniciais, a serem validadas no pré-alfa:

| Cenário                                  | Meta                      |
| :--------------------------------------- | :------------------------ |
| Resposta a atalho de teclado             | Menos de 50 ms            |
| Troca de tela (layout com até 8 widgets) | Menos de 150 ms           |
| Rolagem de tabela com 10.000+ linhas     | Fluida, com virtualização |
| Abertura da paleta de comandos           | Menos de 100 ms           |
| Interface durante simulação longa        | Sempre responsiva         |

Implicações: tabelas virtualizadas, paginação no Núcleo, consultas com cancelamento e cache por widget.

## 9. Fora de escopo (por enquanto)

Para manter o foco da reformulação:

- Visualizador 3D de partidas.
- Editor de dados completo dentro do jogo (será tratado como fase própria).
- Sistema de mods de **comportamento** de widgets (apenas skins e layouts são extensíveis nesta fase).
- Versão mobile.
- Multijogador.

## 10. Critérios de sucesso

A reformulação será considerada bem-sucedida quando:

1. Todas as telas principais forem composições de widgets do catálogo, sem exceções.
2. Todo comando existente tiver Command ID e puder ser acionado pela paleta.
3. O ciclo básico de jogo puder ser jogado **inteiramente pelo teclado**.
4. Skins puderem ser criadas, exportadas, importadas e validadas sem editar código.
5. A interface permanecer responsiva durante simulações longas.
6. Nenhum asset, marca ou texto de terceiros estiver presente na interface.

## 11. Riscos e decisões em aberto

| Risco ou questão                                                          | Impacto | Encaminhamento                                                                     |
| :------------------------------------------------------------------------ | :------ | :--------------------------------------------------------------------------------- |
| Conflito entre atalhos de teclas únicas (`G`, `/`, `?`) e campos de texto | Médio   | Definir regra de contexto de foco no documento de arquitetura de informação        |
| Layouts livres demais geram telas quebradas                               | Médio   | Limitar redimensionamento a mínimo e máximo do widget e validar layouts importados |
| Skins com baixo contraste                                                 | Alto    | Validação automática no editor de skins                                            |
| Atalhos em teclados não QWERTY (ABNT2, outros)                            | Médio   | Usar códigos físicos de tecla quando possível e permitir remapeamento              |
| Crescimento do catálogo sem padrão                                        | Médio   | Contrato de widget obrigatório e revisão no catálogo                               |
| Quantos layouts padrão entregar por tela                                  | Baixo   | Decidir no documento de especificação por tela                                     |

## 12. Glossário

- **Widget:** peça autocontida de interface, com contrato declarativo de dados, tamanho, estados e ações.
- **Layout:** composição de widgets em uma grade; define uma tela.
- **Skin:** arquivo de dados com o conjunto de tokens visuais.
- **Token:** variável semântica de design (cor, espaçamento, tipografia).
- **Command ID:** identificador único de uma ação; atalhos, botões e a paleta apenas o invocam.
- **View model:** estrutura de dados que o Núcleo entrega pronta para a interface exibir.
- **Paleta de comandos:** busca universal acionada por `Ctrl+K`.

## 13. Próximos documentos

1. **Catálogo de widgets** (recomendado em seguida, por ser o que mais guia os agentes de código).
2. Arquitetura de informação e navegação.
3. Design system (tokens completos, claro e escuro).
4. Especificação por tela.
5. Contrato UI ↔ Núcleo.
6. Roadmap de migração.
