// SPDX-License-Identifier: AGPL-3.0-or-later
import { tokensToCssText } from "./validate.js";
import {
  SKIN_STORAGE_KEY,
  SKIN_STYLE_ELEMENT_ID,
  type SkinPackV1,
  type StoredSkinV1,
} from "./types.js";

export function applyCssText(cssText: string): void {
  if (typeof document === "undefined") return;
  let el = document.getElementById(SKIN_STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = SKIN_STYLE_ELEMENT_ID;
    document.head.appendChild(el);
  }
  el.textContent = cssText;
}

export function clearAppliedSkin(): void {
  if (typeof document === "undefined") return;
  document.getElementById(SKIN_STYLE_ELEMENT_ID)?.remove();
}

export function applySkinPack(pack: SkinPackV1): StoredSkinV1 {
  const cssText = tokensToCssText(pack.tokens);
  applyCssText(cssText);
  const stored: StoredSkinV1 = {
    manifest: pack.manifest,
    cssText,
  };
  persistSkin(stored);
  return stored;
}

export function persistSkin(stored: StoredSkinV1): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(SKIN_STORAGE_KEY, JSON.stringify(stored));
}

export function clearPersistedSkin(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(SKIN_STORAGE_KEY);
  clearAppliedSkin();
}

export function loadPersistedSkin(): StoredSkinV1 | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(SKIN_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSkinV1;
    if (!parsed?.manifest?.id || typeof parsed.cssText !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Re-apply skin from localStorage on app boot. */
export function restorePersistedSkin(): StoredSkinV1 | null {
  const stored = loadPersistedSkin();
  if (!stored) return null;
  applyCssText(stored.cssText);
  return stored;
}
