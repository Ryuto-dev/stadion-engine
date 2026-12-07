// SPDX-License-Identifier: AGPL-3.0-or-later
import type { ValidationIssue } from "./schema.js";

export function formatValidationIssues(issues: readonly ValidationIssue[]): string {
  if (issues.length === 0) return "";
  return issues.map((issue) => `[${issue.code}] ${issue.path}: ${issue.message}`).join("\n");
}
