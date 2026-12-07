// SPDX-License-Identifier: AGPL-3.0-or-later
import { formatSkinIssues, validateSkinFromContents } from "./validate.js";
import type { SkinPackV1 } from "./types.js";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function normalizePath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\.\//, "");
}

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

async function readDirectoryAsFileMap(directory: string): Promise<Map<string, string>> {
  const { join } = await import("@tauri-apps/api/path");
  const { readDir, readTextFile } = await import("@tauri-apps/plugin-fs");
  const map = new Map<string, string>();

  async function walk(current: string, relative: string): Promise<void> {
    const entries = await readDir(current);
    for (const entry of entries) {
      if (!entry.name || entry.name.startsWith(".")) continue;
      const absolute = await join(current, entry.name);
      const rel = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory) {
        await walk(absolute, rel);
        continue;
      }
      map.set(rel, await readTextFile(absolute));
    }
  }

  await walk(directory, "");
  return map;
}

export function skinPackFromFileMap(files: ReadonlyMap<string, string>): SkinPackV1 {
  const normalized = normalizeRelativePaths(files);
  const manifestText = normalized.get("manifest.json");
  if (manifestText === undefined) {
    throw new Error("manifest.json not found in selected files");
  }

  let manifestRaw: unknown;
  try {
    manifestRaw = JSON.parse(manifestText);
  } catch (error) {
    throw new Error(
      `Could not parse manifest.json (${error instanceof Error ? error.message : String(error)})`,
      { cause: error },
    );
  }

  const filesField =
    manifestRaw && typeof manifestRaw === "object"
      ? (manifestRaw as { files?: { tokens?: string } }).files?.tokens
      : undefined;
  const tokensPath = normalizePath(filesField ?? "tokens.css");
  const tokensText = normalized.get(tokensPath);
  if (tokensText === undefined) {
    throw new Error(`Missing tokens file: ${tokensPath}`);
  }

  const tokensFormat = tokensPath.toLowerCase().endsWith(".json") ? "json" : "css";
  let result;
  try {
    result = validateSkinFromContents({
      manifestRaw,
      tokensText,
      tokensFormat,
    });
  } catch (error) {
    throw new Error(
      `Invalid tokens file (${error instanceof Error ? error.message : String(error)})`,
      { cause: error },
    );
  }

  if (!result.ok) {
    throw new Error(formatSkinIssues(result.errors) || "Invalid skin pack");
  }
  return result.pack;
}

/** Native folder picker (Tauri). Returns null if cancelled. */
export async function pickSkinFolder(): Promise<SkinPackV1 | null> {
  if (!isTauriRuntime()) {
    throw new Error(
      "Folder picker needs the Tauri app. Run with `pnpm desktop:tauri dev`, or select skin files manually.",
    );
  }

  const { open } = await import("@tauri-apps/plugin-dialog");
  const selected = await open({
    directory: true,
    recursive: true,
    multiple: false,
    title: "Select skin pack folder",
  });
  if (selected === null) return null;
  const directory = Array.isArray(selected) ? selected[0] : selected;
  if (!directory) return null;

  const map = await readDirectoryAsFileMap(directory);
  return skinPackFromFileMap(map);
}

export async function skinPackFromFileList(fileList: FileList): Promise<SkinPackV1> {
  const map = new Map<string, string>();
  for (const file of fileList) {
    const relative =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    map.set(relative, await file.text());
  }
  return skinPackFromFileMap(map);
}

export { isTauriRuntime };
