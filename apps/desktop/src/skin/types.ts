// SPDX-License-Identifier: AGPL-3.0-or-later

export const SKIN_SCHEMA_VERSION = 1 as const;

export const SKIN_STYLE_ELEMENT_ID = "stadion-skin";

export const SKIN_STORAGE_KEY = "stadion.skin.v1";

export interface SkinManifestV1 {
  schemaVersion: typeof SKIN_SCHEMA_VERSION;
  id: string;
  name: string;
  author: string;
  license: string;
  engineMinVersion?: string;
  description?: string;
  files: {
    tokens: string;
  };
}

export interface SkinPackV1 {
  manifest: SkinManifestV1;
  /** Validated CSS custom properties as a map. */
  tokens: Record<string, string>;
}

export interface StoredSkinV1 {
  manifest: SkinManifestV1;
  /** Serialized `:root { ... }` block already validated. */
  cssText: string;
}

export interface SkinValidationIssue {
  path: string;
  code: string;
  message: string;
}

export type SkinValidationResult =
  | { ok: true; pack: SkinPackV1; warnings: SkinValidationIssue[] }
  | { ok: false; errors: SkinValidationIssue[]; warnings: SkinValidationIssue[] };
