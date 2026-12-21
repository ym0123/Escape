const SAVE_VERSION = 1;
const VALID_SLOTS = new Set(["auto", "manual"]);

export class SaveManager {
  constructor(storage) {
    if (!storage) {
      throw new Error("Browser storage is not available");
    }
    this.storage = storage;
  }

  save(game, slot, state) {
    const key = this.getKey(game.id, slot);
    const record = {
      version: SAVE_VERSION,
      gameId: game.id,
      savedAt: new Date().toISOString(),
      state,
    };
    this.storage.setItem(key, JSON.stringify(record));
    return record;
  }

  load(game, slot) {
    const raw = this.storage.getItem(this.getKey(game.id, slot));
    if (raw === null) {
      return null;
    }

    let record;
    try {
      record = JSON.parse(raw);
    } catch (error) {
      throw new Error(`The ${slot} save for ${game.id} is not valid JSON: ${error.message}`);
    }
    if (!record || record.version !== SAVE_VERSION || record.gameId !== game.id ||
        typeof record.savedAt !== "string" || Number.isNaN(Date.parse(record.savedAt)) ||
        !record.state || typeof record.state !== "object") {
      throw new Error(`The ${slot} save for ${game.id} has an unsupported format`);
    }
    return record;
  }

  getKey(gameId, slot) {
    if (typeof gameId !== "string" || gameId.length === 0 || !VALID_SLOTS.has(slot)) {
      throw new Error(`Invalid save slot: ${slot}`);
    }
    return `escape-game:${gameId}:${slot}`;
  }
}
