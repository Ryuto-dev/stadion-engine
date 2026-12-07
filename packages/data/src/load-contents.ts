// SPDX-License-Identifier: AGPL-3.0-or-later
import { parseCsv } from "./csv.js";
import type { ValidateDataPackResult, ValidationIssue } from "./schema.js";
import {
  parseAthleteRows,
  parseCompetitions,
  parseTeamRows,
  validateDataPack,
  validateManifest,
} from "./validate.js";

function issue(path: string, code: string, message: string): ValidationIssue {
  return { path, code, message };
}

/** Validates a Data Pack from already-read text/JSON contents (browser-safe). */
export function loadDataPackFromContents(input: {
  manifestRaw: unknown;
  teamsCsv: string;
  athletesCsv: string;
  competitionsRaw: unknown;
}): ValidateDataPackResult {
  const warnings: ValidationIssue[] = [];
  const manifestResult = validateManifest(input.manifestRaw);
  const errors: ValidationIssue[] = [...manifestResult.errors];
  if (!manifestResult.manifest) {
    return { ok: false, errors, warnings };
  }
  const manifest = manifestResult.manifest;

  const teamsParsed = parseTeamRows(parseCsv(input.teamsCsv).rows);
  const athletesParsed = parseAthleteRows(parseCsv(input.athletesCsv).rows);
  const competitionsParsed = parseCompetitions(input.competitionsRaw);
  errors.push(...teamsParsed.errors, ...athletesParsed.errors, ...competitionsParsed.errors);

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  return validateDataPack({
    manifest,
    teams: teamsParsed.teams,
    athletes: athletesParsed.athletes,
    competitions: competitionsParsed.competitions,
  });
}

/**
 * Loads a pack from a map of relative paths → file text.
 * Paths may include a single shared root folder (e.g. from a directory file picker).
 */
export function loadDataPackFromFileMap(
  files: ReadonlyMap<string, string>,
): ValidateDataPackResult {
  const warnings: ValidationIssue[] = [];
  const normalized = normalizeRelativePaths(files);

  const manifestText = normalized.get("manifest.json");
  if (manifestText === undefined) {
    return {
      ok: false,
      errors: [issue("manifest.json", "missing_file", "manifest.json not found in selected files")],
      warnings,
    };
  }

  let manifestRaw: unknown;
  try {
    manifestRaw = JSON.parse(manifestText);
  } catch (error) {
    return {
      ok: false,
      errors: [
        issue(
          "manifest.json",
          "parse_failed",
          `Could not parse manifest.json (${error instanceof Error ? error.message : String(error)})`,
        ),
      ],
      warnings,
    };
  }

  const manifestResult = validateManifest(manifestRaw);
  if (!manifestResult.manifest) {
    return { ok: false, errors: [...manifestResult.errors], warnings };
  }
  const manifest = manifestResult.manifest;

  const teamsCsv = normalized.get(normalizePath(manifest.files.teams));
  const athletesCsv = normalized.get(normalizePath(manifest.files.athletes));
  const competitionsText = normalized.get(normalizePath(manifest.files.competitions));

  if (teamsCsv === undefined || athletesCsv === undefined || competitionsText === undefined) {
    const missing = [
      teamsCsv === undefined ? manifest.files.teams : null,
      athletesCsv === undefined ? manifest.files.athletes : null,
      competitionsText === undefined ? manifest.files.competitions : null,
    ].filter(Boolean);
    return {
      ok: false,
      errors: [
        ...manifestResult.errors,
        issue("files", "missing_file", `Missing pack files: ${missing.join(", ")}`),
      ],
      warnings,
    };
  }

  let competitionsRaw: unknown;
  try {
    competitionsRaw = JSON.parse(competitionsText);
  } catch (error) {
    return {
      ok: false,
      errors: [
        issue(
          manifest.files.competitions,
          "parse_failed",
          `Could not parse competitions (${error instanceof Error ? error.message : String(error)})`,
        ),
      ],
      warnings,
    };
  }

  return loadDataPackFromContents({
    manifestRaw,
    teamsCsv,
    athletesCsv,
    competitionsRaw,
  });
}

function normalizePath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\.\//, "");
}

/** Strip a shared root folder so `Pack/manifest.json` becomes `manifest.json`. */
function normalizeRelativePaths(files: ReadonlyMap<string, string>): Map<string, string> {
  const entries = [...files.entries()].map(([path, text]) => [normalizePath(path), text] as const);
  if (entries.length === 0) return new Map();

  const segments = entries.map(([path]) => path.split("/").filter(Boolean));
  const first = segments[0]!;
  let shared = 0;
  while (first.length > shared + 1 && segments.every((parts) => parts[shared] === first[shared])) {
    shared += 1;
  }

  const out = new Map<string, string>();
  for (const [path, text] of entries) {
    const parts = path.split("/").filter(Boolean);
    const relative = parts.slice(shared).join("/");
    if (relative) out.set(relative, text);
  }
  return out;
}
