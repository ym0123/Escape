export class MinigameRegistry {
  constructor() {
    this.plugins = new Map();
  }

  register(type, plugin) {
    if (this.plugins.has(type)) {
      throw new Error(`Minigame type already registered: ${type}`);
    }
    this.plugins.set(type, plugin);
  }

  get(type) {
    const plugin = this.plugins.get(type);
    if (!plugin) {
      throw new Error(`Minigame type is not registered: ${type}`);
    }
    return plugin;
  }
}
