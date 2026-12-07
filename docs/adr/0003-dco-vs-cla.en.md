# ADR 0003: DCO vs CLA

> [Português](0003-dco-vs-cla.md) | **English**

**Status:** proposed  
**Date:** 2026-12-07

## Context

We need to define how external contributions transfer or affirm copyright. Two common options are the Developer Certificate of Origin (DCO) and a Contributor License Agreement (CLA).

## Proposed decision

Adopt **DCO** by default (`Signed-off-by` on commits), as described in `CONTRIBUTING.md`. A CLA would only be considered if relicensing becomes necessary later.

## Open items

- [ ] Enable DCO checking in CI when the repository goes public
- [ ] Revisit CLA only if the licensing strategy changes
