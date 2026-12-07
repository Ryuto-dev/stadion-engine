// SPDX-License-Identifier: AGPL-3.0-or-later
import { isAllowedTokenName, normalizeTokenName, toCssVarName } from "./allowlist.js";
import {
  SKIN_SCHEMA_VERSION,
  type SkinManifestV1,
  type SkinPackV1,
  type SkinValidationIssue,
  type SkinValidationResult,
} from "./types.js";

const ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

/** Reject CSS injection / remote loads in token values. */
const UNSAFE_VALUE = /url\s*\(|expression\s*\(|@import|javascript:|<\/|\\|`/i;

function issue(path: string, code: string, message: string): SkinValidationIssue {
  return { path, code, message };
}

function requireString(value: unknown, path: string, errors: SkinValidationIssue[]): string | null {
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(issue(path, "required_string", `Expected a non-empty string at ${path}`));
    return null;
  }
  return value.trim();
}

export function validateSkinManifest(raw: unknown): {
  manifest?: SkinManifestV1;
  errors: SkinValidationIssue[];
} {
  const errors: SkinValidationIssue[] = [];
  if (!raw || typeof raw !== "object") {
    return { errors: [issue("manifest", "invalid_object", "manifest.json must be an object")] };
  }
  const obj = raw as Record<string, unknown>;
  const schemaVersion = Number(obj.schemaVersion);
  if (!Number.isFinite(schemaVersion) || schemaVersion !== SKIN_SCHEMA_VERSION) {
    errors.push(
      issue(
        "manifest.schemaVersion",
        "unsupported_schema",
        `Unsupported schemaVersion; expected ${SKIN_SCHEMA_VERSION}`,
      ),
    );
  }

  const id = requireString(obj.id, "manifest.id", errors);
  const name = requireString(obj.name, "manifest.name", errors);
  const author = requireString(obj.author, "manifest.author", errors);
  const license = requireString(obj.license, "manifest.license", errors);

  if (id && !ID_PATTERN.test(id)) {
    errors.push(issue("manifest.id", "invalid_id", "id must be a short slug"));
  }

  const filesRaw = obj.files;
  if (!filesRaw || typeof filesRaw !== "object") {
    errors.push(issue("manifest.files", "required_object", "files must be an object"));
    return { errors };
  }
  const files = filesRaw as Record<string, unknown>;
  const tokensPath = requireString(files.tokens, "manifest.files.tokens", errors);

  if (errors.length > 0 || !id || !name || !author || !license || !tokensPath) {
    return { errors };
  }

  const manifest: SkinManifestV1 = {
    schemaVersion: SKIN_SCHEMA_VERSION,
    id,
    name,
    author,
    license,
    files: { tokens: tokensPath },
    ...(typeof obj.engineMinVersion === "string" && obj.engineMinVersion.trim()
      ? { engineMinVersion: obj.engineMinVersion.trim() }
      : {}),
    ...(typeof obj.description === "string" && obj.description.trim()
      ? { description: obj.description.trim() }
      : {}),
  };
  return { manifest, errors };
}

export function isSafeTokenValue(value: string): boolean {
  const v = value.trim();
  if (!v || v.length > 200) return false;
  if (UNSAFE_VALUE.test(v)) return false;
  if (v.includes(";") || v.includes("{") || v.includes("}")) return false;
  return true;
}

/** Parse `tokens.css` `:root { --x: y; }` or flat declarations. */
export function parseTokensCss(cssText: string): {
  tokens: Record<string, string>;
  errors: SkinValidationIssue[];
} {
  const errors: SkinValidationIssue[] = [];
  if (/@import/i.test(cssText) || /url\s*\(/i.test(cssText)) {
    return {
      tokens: {},
      errors: [issue("tokens.css", "unsafe_css", "tokens.css must not use @import or url()")],
    };
  }

  const tokens: Record<string, string> = {};
  const bodyMatch = cssText.match(/:root\s*\{([\s\S]*?)\}/);
  const body = bodyMatch?.[1] ?? cssText;
  const declRe = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
  let match: RegExpExecArray | null;
  while ((match = declRe.exec(body)) !== null) {
    const name = normalizeTokenName(match[1]!);
    const value = match[2]!.trim();
    if (!isAllowedTokenName(name)) {
      errors.push(
        issue(`tokens.${name}`, "unknown_token", `Token --${name} is not in the allowlist`),
      );
      continue;
    }
    if (!isSafeTokenValue(value)) {
      errors.push(issue(`tokens.${name}`, "unsafe_value", `Unsafe or invalid value for --${name}`));
      continue;
    }
    tokens[name] = value;
  }

  if (Object.keys(tokens).length === 0 && errors.length === 0) {
    errors.push(issue("tokens.css", "empty", "No token declarations found"));
  }
  return { tokens, errors };
}

export function parseTokensJson(raw: unknown): {
  tokens: Record<string, string>;
  errors: SkinValidationIssue[];
} {
  const errors: SkinValidationIssue[] = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      tokens: {},
      errors: [issue("tokens.json", "invalid_object", "tokens.json must be an object")],
    };
  }
  const tokens: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const name = normalizeTokenName(key);
    if (!isAllowedTokenName(name)) {
      errors.push(
        issue(`tokens.${name}`, "unknown_token", `Token --${name} is not in the allowlist`),
      );
      continue;
    }
    if (typeof value !== "string" || !isSafeTokenValue(value)) {
      errors.push(issue(`tokens.${name}`, "unsafe_value", `Unsafe or invalid value for --${name}`));
      continue;
    }
    tokens[name] = value.trim();
  }
  if (Object.keys(tokens).length === 0 && errors.length === 0) {
    errors.push(issue("tokens.json", "empty", "No tokens provided"));
  }
  return { tokens, errors };
}

export function tokensToCssText(tokens: Record<string, string>): string {
  const lines = Object.entries(tokens).map(([name, value]) => `  ${toCssVarName(name)}: ${value};`);
  return `:root {\n${lines.join("\n")}\n}\n`;
}

export function formatSkinIssues(issues: readonly SkinValidationIssue[]): string {
  if (issues.length === 0) return "";
  return issues.map((entry) => `[${entry.code}] ${entry.path}: ${entry.message}`).join("\n");
}

export function buildSkinPack(
  manifest: SkinManifestV1,
  tokens: Record<string, string>,
): SkinPackV1 {
  return { manifest, tokens };
}

export function validateSkinFromContents(input: {
  manifestRaw: unknown;
  tokensText: string;
  tokensFormat: "css" | "json";
}): SkinValidationResult {
  const warnings: SkinValidationIssue[] = [];
  const manifestResult = validateSkinManifest(input.manifestRaw);
  const errors = [...manifestResult.errors];
  if (!manifestResult.manifest) {
    return { ok: false, errors, warnings };
  }

  let parsed: { tokens: Record<string, string>; errors: SkinValidationIssue[] };
  if (input.tokensFormat === "json") {
    try {
      parsed = parseTokensJson(JSON.parse(input.tokensText) as unknown);
    } catch (error) {
      return {
        ok: false,
        errors: [
          ...errors,
          issue(
            "tokens.json",
            "parse_failed",
            `Could not parse tokens.json (${error instanceof Error ? error.message : String(error)})`,
          ),
        ],
        warnings,
      };
    }
  } else {
    parsed = parseTokensCss(input.tokensText);
  }
  errors.push(...parsed.errors);

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  return {
    ok: true,
    pack: buildSkinPack(manifestResult.manifest, parsed.tokens),
    warnings,
  };
}
