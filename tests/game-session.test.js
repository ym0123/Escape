import test from "node:test";
import assert from "node:assert/strict";
import { GameSession } from "../src/core/game-session.js";
import { demoGame } from "../src/games/demo-game.js";

test("rooms can be traversed in both directions", () => {
  const session = new GameSession(demoGame);

  assert.equal(session.getCurrentRoom().id, "study");
  assert.equal(session.interact("hallway-door").room.id, "hall");
  assert.equal(session.getCurrentRoom().id, "hall");
  assert.equal(session.interact("study-door").room.id, "study");
  assert.equal(session.getCurrentRoom().id, "study");
});

test("the exit requires selecting the key, not just owning it", () => {
  const session = new GameSession(demoGame);

  assert.equal(session.interact("desk").type, "puzzle");
  assert.equal(session.completePuzzle("desk-code"), true);
  assert.equal(session.completePuzzle("desk-code"), false);
  assert.deepEqual(session.getInventory().map((item) => item.id), ["brass-key"]);
  assert.equal(session.interact("desk").type, "already-solved");

  session.interact("hallway-door");
  assert.equal(session.interact("final-exit").type, "locked");
  assert.equal(session.ended, false);
  assert.equal(session.toggleSelectedItem("brass-key"), "brass-key");
  assert.equal(session.interact("final-exit").type, "escaped");
  assert.equal(session.interact("final-exit").type, "ended");
});

test("unknown game data is reported instead of silently ignored", () => {
  const session = new GameSession(demoGame);

  assert.equal(session.interact("calendar").type, "examined");
  assert.throws(() => session.interact("missing"), /Unknown hotspot/);
  assert.throws(() => session.completePuzzle("missing"), /Unknown puzzle/);
  assert.throws(() => session.toggleSelectedItem("brass-key"), /not in inventory/);
});

test("invalid saved state is rejected", () => {
  assert.throws(() => new GameSession(demoGame, {
    currentRoomId: "unknown",
    inventory: [],
    selectedItemId: null,
    solvedPuzzleIds: [],
    ended: false,
  }), /Unknown room in saved game/);
});
