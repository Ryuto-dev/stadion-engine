// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Engine-side material for `.stadion` file encryption.
 * Deterrence only — not a security boundary; the key ships with the client.
 */
const STADION_SAVE_SECRET = "stadion-engine:save-v1:pitch-chalk-lime";

let cachedKey: CryptoKey | null = null;

export async function getStadionSaveKey(
  subtle: SubtleCrypto = globalThis.crypto.subtle,
): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  const digest = await subtle.digest(
    "SHA-256",
    new TextEncoder().encode(STADION_SAVE_SECRET),
  );
  cachedKey = await subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
  return cachedKey;
}

/** Test helper — clear cached key between suites if needed. */
export function resetStadionSaveKeyCache(): void {
  cachedKey = null;
}
