# ADR 0003: DCO vs CLA

> **Português** | [English](0003-dco-vs-cla.en.md)

**Status:** aceito  
**Data:** 2026-12-07  
**Atualizado:** 2026-12-08

## Contexto

É preciso definir como contribuições externas confirmam direitos e dão ao projeto liberdade de manutenção de licença. Duas opções comuns: Developer Certificate of Origin (DCO) ou Contributor License Agreement (CLA).

## Decisão

Adotar um **CLA** (texto em [`docs/CLA.md`](../CLA.md); resumo em PT em [`docs/CLA.pt.md`](../CLA.pt.md)).

Motivos:

- Permite ao projeto relicenciar / dual-licenciar contribuições no futuro sem renegociar cada commit
- Evita depender de `Signed-off-by` em cada commit (menos atrito em PRs via UI do GitHub)
- Contribuintes mantêm o copyright; o CLA concede licença ampla ao projeto

O DCO deixa de ser exigido. Commits **não** precisam de `git commit -s`.

## Consequências

- `CONTRIBUTING.md` descreve o CLA, não o DCO
- PRs de externos devem assinar o CLA (bot ou processo manual do mantenedor) antes do merge
- Conteúdo legal vinculante permanece em inglês; o PT é resumo

## Pendências

- [x] Registrar a decisão e publicar `docs/CLA.md`
- [x] Habilitar verificação automática de CLA nos PRs (`contributor-assistant` em `.github/workflows/cla.yml`; assinaturas em `signatures/version1/cla.json`)
- [ ] Publicar CLA corporativo separado se/quando empresas contribuírem com frequência
