// SPDX-License-Identifier: AGPL-3.0-or-later
import type { FootballSavePayload } from "@stadion-engine/football";
import type { SaveGame } from "@stadion-engine/kernel";
import { getStadionSaveKey } from "./stadionKey";

export const STADION_MAGIC = new TextEncoder().encode("STAD");
export const STADION_FORMAT_VERSION = 1;
export const STADION_IV_LENGTH = 12;
export const STADION_HEADER_LENGTH = 4 + 2 + STADION_IV_LENGTH;

const INVALID_SAVE = "save corrupto ou inválido";

function requireCrypto(): Crypto {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto is required for .stadion files");
  }
  return globalThis.crypto;
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! | (bytes[offset + 1]! << 8);
}

function writeUint16LE(view: Uint8Array, offset: number, value: number): void {
  view[offset] = value & 0xff;
  view[offset + 1] = (value >> 8) & 0xff;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function magicMatches(bytes: Uint8Array): boolean {
  if (bytes.length < STADION_MAGIC.length) return false;
  return STADION_MAGIC.every((value, index) => bytes[index] === value);
}

/** Encrypt a SaveGame into the proprietary `.stadion` binary format. */
export async function encodeStadionSave(
  game: SaveGame<FootballSavePayload>,
): Promise<Uint8Array> {
  const cryptoApi = requireCrypto();
  const key = await getStadionSaveKey(cryptoApi.subtle);
  const iv = cryptoApi.getRandomValues(new Uint8Array(STADION_IV_LENGTH));
  const plaintext = new TextEncoder().encode(JSON.stringify(game));
  const ciphertext = new Uint8Array(
    await cryptoApi.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext),
  );

  const header = new Uint8Array(STADION_HEADER_LENGTH);
  header.set(STADION_MAGIC, 0);
  writeUint16LE(header, 4, STADION_FORMAT_VERSION);
  header.set(iv, 6);
  return concatBytes([header, ciphertext]);
}

/** Decrypt and validate a `.stadion` file back into a SaveGame. */
export async function decodeStadionSave(
  bytes: Uint8Array,
): Promise<SaveGame<FootballSavePayload>> {
  const cryptoApi = requireCrypto();
  if (!magicMatches(bytes)) {
    throw new Error(INVALID_SAVE);
  }
  if (bytes.length < STADION_HEADER_LENGTH + 16) {
    throw new Error(INVALID_SAVE);
  }

  const version = readUint16LE(bytes, 4);
  if (version !== STADION_FORMAT_VERSION) {
    throw new Error(`versão de save não suportada: ${version}`);
  }

  const iv = bytes.slice(6, 6 + STADION_IV_LENGTH);
  const ciphertext = bytes.slice(STADION_HEADER_LENGTH);
  const key = await getStadionSaveKey(cryptoApi.subtle);

  let plaintext: ArrayBuffer;
  try {
    plaintext = await cryptoApi.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  } catch (error) {
    throw new Error(INVALID_SAVE, { cause: error });
  }

  try {
    const parsed = JSON.parse(new TextDecoder().decode(plaintext)) as SaveGame<FootballSavePayload>;
    if (!parsed?.meta?.id || !parsed.payload?.universe) {
      throw new Error(INVALID_SAVE);
    }
    return parsed;
  } catch (error) {
    if (error instanceof Error && error.message === INVALID_SAVE) throw error;
    throw new Error(INVALID_SAVE, { cause: error });
  }
}

export function stadionDownloadName(game: SaveGame<FootballSavePayload>): string {
  const label = game.meta.label?.trim();
  if (label) {
    const safe = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    if (safe) return `${safe}.stadion`;
  }
  return `stadion-seed-${game.meta.seed}.stadion`;
}
