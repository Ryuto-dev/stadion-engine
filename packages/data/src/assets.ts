// SPDX-License-Identifier: AGPL-3.0-or-later

const IMAGE_EXT = /\.(png|jpe?g|webp|gif)$/i;
const SVG_EXT = /\.svg$/i;

export function isImageAssetPath(path: string): boolean {
  return IMAGE_EXT.test(path);
}

export function isSvgAssetPath(path: string): boolean {
  return SVG_EXT.test(path);
}

/** MIME type for a pack-relative asset path, or null if unknown. */
export function mimeForAssetPath(path: string): string | null {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return null;
}

/** Encode raw bytes as a `data:` URL (browser + Node safe). */
export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  const chunk = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : ((
          globalThis as { Buffer?: { from(data: Uint8Array): { toString(enc: string): string } } }
        ).Buffer?.from(bytes).toString("base64") ?? "");
  if (!base64) {
    throw new Error("Unable to base64-encode image bytes in this runtime");
  }
  return `data:${mime};base64,${base64}`;
}

export function looksLikeDataUrl(value: string): boolean {
  return value.startsWith("data:");
}

export function looksLikeSvgMarkup(value: string): boolean {
  const trimmed = value.trimStart();
  return trimmed.startsWith("<svg") || trimmed.startsWith("<?xml");
}
