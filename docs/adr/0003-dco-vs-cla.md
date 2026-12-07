# ADR 0003: DCO vs CLA

> **Português** | [English](0003-dco-vs-cla.en.md)

**Status:** proposto
**Data:** 2026-12-07

## Contexto

É preciso definir como contribuições externas transferem/confirmam direitos autorais. Duas opções comuns: Developer Certificate of Origin (DCO) ou Contributor License Agreement (CLA).

## Decisão proposta

Adotar **DCO** por padrão (`Signed-off-by` nos commits), conforme `CONTRIBUTING.md`. Um CLA só seria considerado se no futuro houver necessidade de relicenciar.

## Pendências

- [ ] Habilitar checagem de DCO no CI quando o repositório for público
- [ ] Reavaliar CLA apenas se a estratégia de licenciamento mudar
