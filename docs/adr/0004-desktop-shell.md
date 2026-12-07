# ADR 0004: Shell desktop (Tauri vs Electron)

> **Português** | [English](0004-desktop-shell.en.md)

**Status:** aceito  
**Data:** 2026-12-07

## Contexto

No Marco 3 o projeto ganha uma UI desktop. As candidatas principais eram Tauri e Electron.

## Decisão

Adotar **Tauri 2** + React (Vite) como shell desktop.

## Motivos

- Binário e uso de memória menores que Electron
- Frontend web padrão (React/TypeScript), alinhado ao monorepo
- IPC claro para isolar o núcleo headless da UI
- Adequado a um motor open-source de simulação, sem amarrar a Chromium embutido completo

## Consequências

- Requer toolchain Rust nos contribuidores que buildam o desktop
- UI vive em `apps/desktop`; o núcleo continua sem depender de Tauri
- Simulação roda em Worker Thread no frontend para não travar a interface

## Pendências

- [x] Registrar a decisão
- [ ] Publicar instruções de deps do sistema (WebKitGTK no Linux) no CONTRIBUTING
