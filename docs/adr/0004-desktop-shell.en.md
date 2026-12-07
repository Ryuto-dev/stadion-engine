# ADR 0004: Desktop shell (Tauri vs Electron)

> [Português](0004-desktop-shell.md) | **English**

**Status:** accepted  
**Date:** 2026-12-07

## Context

At Milestone 3 the project gains a desktop UI. The main candidates were Tauri and Electron.

## Decision

Adopt **Tauri 2** + React (Vite) as the desktop shell.

## Reasons

- Smaller binary and memory footprint than Electron
- Standard web frontend (React/TypeScript), fits the monorepo
- Clear IPC boundary keeping the headless core free of UI concerns
- Good fit for an open-source simulation engine without bundling a full Chromium

## Consequences

- Contributors building the desktop app need a Rust toolchain
- UI lives in `apps/desktop`; the core never depends on Tauri
- Simulation runs in a frontend Worker Thread so the UI stays responsive

## Open items

- [x] Record the decision
- [x] Document system deps (WebKitGTK on Linux) in CONTRIBUTING
