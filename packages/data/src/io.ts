// SPDX-License-Identifier: AGPL-3.0-or-later
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { toCsv } from "./csv.js";
import { formatValidationIssues } from "./format.js";
import { loadDataPackFromContents } from "./load-contents.js";
import { validateManifest } from "./validate.js";
import type { DataPackV1, ValidateDataPackResult, ValidationIssue } from "./schema.js";

export { formatValidationIssues };

/** Loads and validates a Data Pack from a directory containing manifest.json. */
export function loadDataPackFromDirectory(directory: string): ValidateDataPackResult {
  const warnings: ValidationIssue[] = [];

  let manifestRaw: unknown;
  try {
    manifestRaw = JSON.parse(readFileSync(join(directory, "manifest.json"), "utf8"));
  } catch (error) {
    return {
      ok: false,
      errors: [
        {
          path: "manifest.json",
          code: "read_failed",
          message: `Could not read manifest.json (${error instanceof Error ? error.message : String(error)})`,
        },
      ],
      warnings,
    };
  }

  const manifestResult = validateManifest(manifestRaw);
  if (!manifestResult.manifest) {
    return { ok: false, errors: [...manifestResult.errors], warnings };
  }
  const manifest = manifestResult.manifest;

  let teamsCsv: string;
  let athletesCsv: string;
  let competitionsRaw: unknown;
  try {
    teamsCsv = readFileSync(join(directory, manifest.files.teams), "utf8");
    athletesCsv = readFileSync(join(directory, manifest.files.athletes), "utf8");
    competitionsRaw = JSON.parse(
      readFileSync(join(directory, manifest.files.competitions), "utf8"),
    );
  } catch (error) {
    return {
      ok: false,
      errors: [
        ...manifestResult.errors,
        {
          path: "files",
          code: "read_failed",
          message: `Could not read pack files (${error instanceof Error ? error.message : String(error)})`,
        },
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

/** Writes a validated Data Pack directory (manifest + CSV/JSON files). */
export function exportDataPackToDirectory(pack: DataPackV1, directory: string): void {
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    join(directory, "manifest.json"),
    `${JSON.stringify(pack.manifest, null, 2)}\n`,
    "utf8",
  );

  const teamHeaders = [
    "id",
    "name",
    "reputation",
    "balance",
    "transferBudget",
    "wageBudget",
    "strategyId",
  ];
  writeFileSync(
    join(directory, pack.manifest.files.teams),
    toCsv(
      teamHeaders,
      pack.teams.map((team) => ({ ...team })),
    ),
    "utf8",
  );

  const attributeKeys = [
    ...new Set(pack.athletes.flatMap((athlete) => Object.keys(athlete.attributes))),
  ].sort();
  const athleteHeaders = [
    "id",
    "teamId",
    "name",
    "birthDate",
    "positions",
    "currentAbility",
    "potentialAbility",
    "wage",
    "contractExpires",
    ...attributeKeys,
  ];
  writeFileSync(
    join(directory, pack.manifest.files.athletes),
    toCsv(
      athleteHeaders,
      pack.athletes.map((athlete) => ({
        id: athlete.id,
        teamId: athlete.teamId,
        name: athlete.name,
        birthDate: athlete.birthDate,
        positions: athlete.positions.join("|"),
        currentAbility: athlete.currentAbility,
        potentialAbility: athlete.potentialAbility,
        wage: athlete.wage,
        contractExpires: athlete.contractExpires,
        ...athlete.attributes,
      })),
    ),
    "utf8",
  );

  const competitionsPath = join(directory, pack.manifest.files.competitions);
  mkdirSync(dirname(competitionsPath), { recursive: true });
  writeFileSync(competitionsPath, `${JSON.stringify(pack.competitions, null, 2)}\n`, "utf8");
}
