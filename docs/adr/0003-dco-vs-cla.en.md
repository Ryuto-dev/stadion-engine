# ADR 0003: DCO vs CLA

> [Português](0003-dco-vs-cla.md) | **English**

**Status:** accepted  
**Date:** 2026-12-07  
**Updated:** 2026-12-08

## Context

We need to define how external contributions affirm rights and give the project license flexibility. Two common options are the Developer Certificate of Origin (DCO) and a Contributor License Agreement (CLA).

## Decision

Adopt a **CLA** (binding text in [`docs/CLA.md`](../CLA.md); Portuguese summary in [`docs/CLA.pt.md`](../CLA.pt.md)).

Reasons:

- Lets the project relicense / dual-license contributions later without renegotiating every commit
- Avoids requiring `Signed-off-by` on every commit (less friction for GitHub UI PRs)
- Contributors keep copyright; the CLA grants a broad license to the project

DCO is no longer required. Commits do **not** need `git commit -s`.

## Consequences

- `CONTRIBUTING.md` describes the CLA, not the DCO
- External PRs should sign the CLA (bot or maintainer process) before merge
- Binding legal text stays in English; PT is a summary only

## Open items

- [x] Record the decision and publish `docs/CLA.md`
- [x] Enable automatic CLA checking on PRs (`contributor-assistant` in `.github/workflows/cla.yml`; signatures in `signatures/version1/cla.json`)
- [ ] Publish a separate Corporate CLA if/when companies contribute regularly
