import test from "node:test";
import assert from "node:assert/strict";
import { GameSession } from "../src/core/game-session.js";
import { SaveManager } from "../src/core/save-manager.js";
import { demoGame } from "../src/games/demo-game.js";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test("auto and manual slots store separate resumable states", () => {
  const storage = createMemoryStorage();
  const saves = new SaveManager(storage);
  const session = new GameSession(demoGame);
  saves.save(demoGame, "manual", session.exportState());
  session.completePuzzle("desk-code");
  session.toggleSelectedItem("brass-key");
  session.interact("hallway-door");

  saves.save(demoGame, "auto", session.exportState());
  const autoSave = saves.load(demoGame, "auto");
  assert.equal(saves.load(demoGame, "manual").state.currentRoomId, "study");

  const resumed = new GameSession(demoGame, autoSave.state);
  assert.equal(resumed.getCurrentRoom().id, "hall");
  assert.equal(resumed.selectedItemId, "brass-key");
  assert.deepEqual(resumed.getInventory().map((item) => item.id), ["brass-key"]);
});

test("corrupt saves are reported", () => {
  const storage = createMemoryStorage();
  const saves = new SaveManager(storage);
  storage.setItem("escape-game:quiet-study:auto", "{");

  assert.throws(() => saves.load(demoGame, "auto"), /not valid JSON/);
});
