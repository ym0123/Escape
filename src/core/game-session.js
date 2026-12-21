export class GameSession {
  constructor(game, savedState = null) {
    this.game = game;
    this.currentRoomId = game.startingRoomId;
    this.inventory = new Set();
    this.selectedItemId = null;
    this.solvedPuzzles = new Set();
    this.ended = false;
    if (savedState) {
      this.restoreState(savedState);
    }
    this.getCurrentRoom();
  }

  exportState() {
    return {
      currentRoomId: this.currentRoomId,
      inventory: [...this.inventory],
      selectedItemId: this.selectedItemId,
      solvedPuzzleIds: [...this.solvedPuzzles],
      ended: this.ended,
    };
  }

  restoreState(state) {
    if (!state || typeof state !== "object") {
      throw new Error("Invalid saved game state");
    }
    if (typeof state.currentRoomId !== "string" ||
        !this.game.rooms.some((room) => room.id === state.currentRoomId)) {
      throw new Error(`Unknown room in saved game: ${state.currentRoomId}`);
    }
    if (!Array.isArray(state.inventory) ||
        state.inventory.some((id) => typeof id !== "string" || !this.game.items.some((item) => item.id === id))) {
      throw new Error("Invalid inventory in saved game");
    }
    if (!Array.isArray(state.solvedPuzzleIds) ||
        state.solvedPuzzleIds.some((id) => typeof id !== "string" || !this.game.puzzles.some((puzzle) => puzzle.id === id))) {
      throw new Error("Invalid solved puzzles in saved game");
    }
    if (state.selectedItemId !== null &&
        (typeof state.selectedItemId !== "string" || !state.inventory.includes(state.selectedItemId))) {
      throw new Error("Invalid selected item in saved game");
    }
    if (typeof state.ended !== "boolean") {
      throw new Error("Invalid ending state in saved game");
    }

    this.currentRoomId = state.currentRoomId;
    this.inventory = new Set(state.inventory);
    this.selectedItemId = state.selectedItemId;
    this.solvedPuzzles = new Set(state.solvedPuzzleIds);
    this.ended = state.ended;
  }

  getCurrentRoom() {
    const room = this.game.rooms.find((candidate) => candidate.id === this.currentRoomId);
    if (!room) {
      throw new Error(`Unknown room: ${this.currentRoomId}`);
    }
    return room;
  }

  toggleSelectedItem(itemId) {
    if (!this.inventory.has(itemId)) {
      throw new Error(`Cannot select item not in inventory: ${itemId}`);
    }
    this.selectedItemId = this.selectedItemId === itemId ? null : itemId;
    return this.selectedItemId;
  }

  getInventory() {
    return [...this.inventory].map((itemId) => {
      const item = this.game.items.find((candidate) => candidate.id === itemId);
      if (!item) {
        throw new Error(`Unknown inventory item: ${itemId}`);
      }
      return item;
    });
  }

  interact(hotspotId) {
    const room = this.getCurrentRoom();
    const hotspot = room.hotspots.find((candidate) => candidate.id === hotspotId);
    if (!hotspot) {
      throw new Error(`Unknown hotspot: ${hotspotId}`);
    }
    if (this.ended) {
      return { type: "ended" };
    }

    if (hotspot.requiredItemId && this.selectedItemId !== hotspot.requiredItemId) {
      return { type: "locked", description: hotspot.description };
    }

    if (hotspot.action.type === "puzzle") {
      if (this.solvedPuzzles.has(hotspot.action.puzzleId)) {
        return { type: "already-solved" };
      }
      const puzzle = this.game.puzzles.find((candidate) => candidate.id === hotspot.action.puzzleId);
      if (!puzzle) {
        throw new Error(`Unknown puzzle: ${hotspot.action.puzzleId}`);
      }
      return { type: "puzzle", puzzle };
    }

    if (hotspot.action.type === "inspect") {
      return { type: "examined", description: hotspot.description };
    }

    if (hotspot.action.type === "navigate") {
      const destination = this.game.rooms.find((candidate) => candidate.id === hotspot.action.roomId);
      if (!destination) {
        throw new Error(`Unknown destination room: ${hotspot.action.roomId}`);
      }
      this.currentRoomId = destination.id;
      return { type: "navigated", room: destination };
    }

    if (hotspot.action.type === "escape") {
      this.ended = true;
      return { type: "escaped" };
    }

    throw new Error(`Unknown hotspot action: ${hotspot.action.type}`);
  }

  completePuzzle(puzzleId) {
    const puzzle = this.game.puzzles.find((candidate) => candidate.id === puzzleId);
    if (!puzzle) {
      throw new Error(`Unknown puzzle: ${puzzleId}`);
    }
    if (this.solvedPuzzles.has(puzzleId)) {
      return false;
    }

    for (const reward of puzzle.rewards ?? []) {
      if (reward.type === "add-item") {
        const itemExists = this.game.items.some((item) => item.id === reward.itemId);
        if (!itemExists) {
          throw new Error(`Unknown reward item: ${reward.itemId}`);
        }
        this.inventory.add(reward.itemId);
      } else {
        throw new Error(`Unknown puzzle reward: ${reward.type}`);
      }
    }

    this.solvedPuzzles.add(puzzleId);
    return true;
  }
}
