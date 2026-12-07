// SPDX-License-Identifier: AGPL-3.0-or-later
import type { SaveGame, SaveGameRepository, SaveMeta } from "@stadion-engine/kernel";

const INDEX_KEY = "stadion-engine:saves:index";
const ENTRY_PREFIX = "stadion-engine:saves:entry:";

function entryKey(id: string): string {
  return `${ENTRY_PREFIX}${id}`;
}

/**
 * Browser-local adapter of SaveGameRepository (Vite / webview).
 * SQLite via Tauri can replace this later behind the same port.
 */
export class LocalSaveGameRepository implements SaveGameRepository {
  constructor(private readonly storage: Storage = globalThis.localStorage) {}

  list(): SaveMeta[] {
    const ids = this.readIndex();
    const metas: SaveMeta[] = [];
    for (const id of ids) {
      const game = this.load(id);
      if (game) metas.push(game.meta);
    }
    return metas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  load<TPayload = unknown>(id: string): SaveGame<TPayload> | null {
    const raw = this.storage.getItem(entryKey(id));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as SaveGame<TPayload>;
    } catch {
      return null;
    }
  }

  save<TPayload = unknown>(game: SaveGame<TPayload>): void {
    this.storage.setItem(entryKey(game.meta.id), JSON.stringify(game));
    const ids = this.readIndex().filter((id) => id !== game.meta.id);
    ids.unshift(game.meta.id);
    this.writeIndex(ids);
  }

  delete(id: string): boolean {
    const key = entryKey(id);
    const existed = this.storage.getItem(key) !== null;
    this.storage.removeItem(key);
    this.writeIndex(this.readIndex().filter((entryId) => entryId !== id));
    return existed;
  }

  private readIndex(): string[] {
    const raw = this.storage.getItem(INDEX_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  }

  private writeIndex(ids: string[]): void {
    this.storage.setItem(INDEX_KEY, JSON.stringify(ids));
  }
}

/** In-memory Storage for unit tests. */
export class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}
