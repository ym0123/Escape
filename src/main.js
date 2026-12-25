import { MinigameRegistry } from "./core/minigame-registry.js";
import { GameSession } from "./core/game-session.js";
import { SaveManager } from "./core/save-manager.js";
import { demoGame } from "./games/demo-game.js";
import { createCodeLock } from "./minigames/code-lock.js";

const registry = new MinigameRegistry();
registry.register("code-lock", createCodeLock());

class GameApp {
  constructor(root, games) {
    this.root = root;
    this.games = games;
    try {
      this.saveManager = new SaveManager(window.localStorage);
    } catch (error) {
      this.storageError = error;
    }
    this.root.addEventListener("keydown", (event) => event.preventDefault());
    document.addEventListener("fullscreenchange", () => this.updateFullscreenButton());
    this.renderSelection();
  }

  createButton(label, className, onClick, disabled = false) {
    const button = document.createElement("button");
    button.className = className;
    button.type = "button";
    button.tabIndex = -1;
    button.textContent = label;
    button.disabled = disabled;
    button.addEventListener("click", onClick);
    return button;
  }

  renderSelection() {
    this.root.className = "selection-screen";
    const header = document.createElement("header");
    header.className = "game-header";
    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "ESCAPE ROOM";
    const title = document.createElement("h1");
    title.textContent = "ゲーム選択";
    header.append(eyebrow, title);

    const list = document.createElement("section");
    list.className = "game-selection";
    this.selectionStatus = document.createElement("p");
    this.selectionStatus.className = "status";
    this.selectionStatus.setAttribute("role", "status");
    this.selectionStatus.setAttribute("aria-live", "polite");

    for (const game of this.games) {
      const card = document.createElement("article");
      card.className = "game-choice";
      const gameTitle = document.createElement("h2");
      gameTitle.textContent = game.title;

      const autoSave = this.readSaveForSelection(game, "auto");
      const manualSave = this.readSaveForSelection(game, "manual");
      const details = document.createElement("p");
      details.className = "save-summary";
      details.textContent = [
        `オートセーブ: ${this.describeSave(game, autoSave)}`,
        `手動セーブ: ${this.describeSave(game, manualSave)}`,
      ].join(" / ");

      const actions = document.createElement("div");
      actions.className = "game-choice-actions";
      actions.append(
        this.createButton("最初から", "button button-primary", () => this.startGame(game, "new")),
        this.createButton(
          "続きから",
          "button",
          () => this.startGame(game, "auto"),
          !autoSave,
        ),
        this.createButton(
          "手動セーブから",
          "button",
          () => this.startGame(game, "manual"),
          !manualSave,
        ),
      );
      card.append(gameTitle, details, actions);
      list.append(card);
    }

    this.root.replaceChildren(header, list, this.selectionStatus);
  }

  readSaveForSelection(game, slot) {
    if (this.storageError) {
      this.selectionStatus.textContent = `ブラウザーのセーブ領域を利用できません: ${this.storageError.message}`;
      return null;
    }
    try {
      return this.saveManager.load(game, slot);
    } catch (error) {
      this.selectionStatus.textContent = `セーブデータを読み込めません (${game.title}, ${slot}): ${error.message}`;
      return null;
    }
  }

  describeSave(game, record) {
    if (!record) {
      return "なし";
    }
    const room = game.rooms.find((candidate) => candidate.id === record.state.currentRoomId);
    const date = new Date(record.savedAt).toLocaleString("ja-JP");
    return `${date}${room ? `・${room.name}` : ""}`;
  }

  startGame(game, mode) {
    try {
      if (mode === "new") {
        this.session = new GameSession(game);
      } else {
        const record = this.saveManager.load(game, mode);
        if (!record) {
          throw new Error("セーブデータがありません。");
        }
        this.session = new GameSession(game, record.state);
      }
      this.game = game;
      this.renderGame();
      if (mode === "new" || mode === "manual") {
        this.saveAuto(mode === "new" ? "ゲームを開始しました。" : "手動セーブから再開しました。");
      } else {
        this.setStatus("前回の続きから再開しました。");
      }
    } catch (error) {
      this.selectionStatus.textContent = `ゲームを開始できませんでした: ${error.message}`;
    }
  }

  renderGame() {
    this.root.className = "game-screen";
    this.scene = document.createElement("section");
    this.scene.className = "scene-illustration";
    this.scene.setAttribute("aria-label", "部屋");

    this.hud = document.createElement("header");
    this.hud.className = "top-hud";
    this.menuButton = this.createButton("☰", "menu-trigger", () => this.openMenu());
    this.menuButton.setAttribute("aria-label", "メニュー");
    this.fullscreenButton = this.createButton("⛶", "fullscreen-trigger", () => this.toggleFullscreen());
    this.fullscreenButton.setAttribute("aria-label", "全画面表示");
    this.fullscreenButton.setAttribute("aria-pressed", "false");
    this.fullscreenButton.title = "全画面表示";
    this.hud.append(this.menuButton);
    this.inventory = document.createElement("div");
    this.inventory.className = "inventory-items";
    this.inventory.setAttribute("aria-label", "持ち物");
    this.hud.append(this.inventory, this.fullscreenButton);

    this.status = document.createElement("p");
    this.status.className = "game-message";
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");

    this.menuDialog = document.createElement("dialog");
    this.menuDialog.className = "menu-dialog";
    this.menuDialog.setAttribute("aria-labelledby", "menu-title");
    this.menuDialog.addEventListener("cancel", (event) => event.preventDefault());

    this.puzzleDialog = document.createElement("dialog");
    this.puzzleDialog.className = "puzzle-dialog";
    this.puzzleDialog.setAttribute("aria-labelledby", "puzzle-title");
    this.puzzleDialog.addEventListener("cancel", (event) => event.preventDefault());

    this.root.replaceChildren(this.scene, this.menuDialog, this.puzzleDialog);
    this.renderScene();
    this.renderInventory();
    this.updateFullscreenButton();
  }

  renderScene() {
    const room = this.session.getCurrentRoom();
    const artwork = document.createElement("div");
    artwork.className = "scene-artwork";
    if (!room.artSize) {
      throw new Error(`Missing artwork dimensions for room: ${room.id}`);
    }
    artwork.style.setProperty("--art-ratio", String(room.artSize.width / room.artSize.height));

    const image = document.createElement("img");
    image.src = room.art;
    image.alt = room.sceneAlt;
    image.draggable = false;
    artwork.append(image);
    this.scene.replaceChildren(artwork);

    for (const hotspot of room.hotspots) {
      if (!hotspot.sceneArea) {
        throw new Error(`Missing scene position for hotspot: ${hotspot.id}`);
      }
      const button = document.createElement("button");
      button.className = "scene-hotspot";
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("aria-label", hotspot.label);
      button.style.left = `${hotspot.sceneArea.left}%`;
      button.style.top = `${hotspot.sceneArea.top}%`;
      button.style.width = `${hotspot.sceneArea.width}%`;
      button.style.height = `${hotspot.sceneArea.height}%`;
      button.addEventListener("click", () => this.interact(hotspot));
      artwork.append(button);
    }
    artwork.append(this.hud, this.status);
  }

  renderInventory() {
    const items = this.session.getInventory();
    const menuButton = this.menuButton;
    const fragment = document.createDocumentFragment();
    for (const item of items) {
      const button = document.createElement("button");
      button.className = "inventory-item-button";
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("aria-label", item.name);
      button.setAttribute("aria-pressed", String(this.session.selectedItemId === item.id));
      button.title = item.name;
      const icon = document.createElement("img");
      icon.src = item.icon;
      icon.alt = "";
      button.append(icon);
      button.addEventListener("click", () => {
        const selectedItemId = this.session.toggleSelectedItem(item.id);
        this.renderInventory();
        this.saveAuto(
          selectedItemId
            ? `${item.name}：${item.description} 使う場所をタップしてください。`
            : `${item.name}の選択を解除しました。`,
        );
      });
      fragment.append(button);
    }
    this.inventory.replaceChildren(fragment);
    if (!menuButton.isConnected) {
      throw new Error("The game menu button was removed unexpectedly");
    }
  }

  renderMenu() {
    const heading = document.createElement("h2");
    heading.id = "menu-title";
    heading.textContent = "メニュー";
    const actions = document.createElement("div");
    actions.className = "menu-actions";
    const autoSave = this.readSaveForSelection(this.game, "auto");
    const manualSave = this.readSaveForSelection(this.game, "manual");
    actions.append(
      this.createButton("手動セーブ", "button button-primary", () => this.saveManual()),
      this.createButton(
        "オートセーブからロード",
        "button",
        () => this.loadGame("auto"),
        !autoSave,
      ),
      this.createButton(
        "手動セーブからロード",
        "button",
        () => this.loadGame("manual"),
        !manualSave,
      ),
      this.createButton("タイトルに戻る", "button", () => {
        this.menuDialog.close();
        this.renderSelection();
      }),
      this.createButton("閉じる", "button button-quiet", () => this.menuDialog.close()),
    );
    this.menuDialog.replaceChildren(heading, actions);
  }

  openMenu() {
    this.renderMenu();
    this.menuDialog.showModal();
  }

  async toggleFullscreen() {
    try {
      if (document.fullscreenElement === this.root) {
        if (typeof document.exitFullscreen !== "function") {
          throw new Error("このブラウザーでは全画面表示を終了できません。");
        }
        await document.exitFullscreen();
      } else {
        if (typeof this.root.requestFullscreen !== "function") {
          throw new Error("このブラウザーでは全画面表示を利用できません。");
        }
        await this.root.requestFullscreen();
      }
    } catch (error) {
      this.setStatus(`全画面表示を切り替えられませんでした: ${error.message}`);
    }
  }

  updateFullscreenButton() {
    if (!this.fullscreenButton || !this.fullscreenButton.isConnected) {
      return;
    }
    const isFullscreen = document.fullscreenElement === this.root;
    const label = isFullscreen ? "全画面表示を終了" : "全画面表示";
    this.fullscreenButton.setAttribute("aria-label", label);
    this.fullscreenButton.setAttribute("aria-pressed", String(isFullscreen));
    this.fullscreenButton.title = label;
  }

  loadGame(slot) {
    try {
      const record = this.saveManager.load(this.game, slot);
      if (!record) {
        throw new Error("セーブデータがありません。");
      }
      this.session = new GameSession(this.game, record.state);
      this.menuDialog.close();
      this.renderScene();
      this.renderInventory();
      this.setStatus(slot === "auto" ? "オートセーブから再開しました。" : "手動セーブから再開しました。");
    } catch (error) {
      this.setStatus(`ロードに失敗しました: ${error.message}`);
      this.menuDialog.close();
    }
  }

  saveAuto(message) {
    try {
      if (!this.saveManager) {
        throw this.storageError ?? new Error("Browser storage is not available");
      }
      this.saveManager.save(this.game, "auto", this.session.exportState());
      this.setStatus(message);
    } catch (error) {
      this.setStatus(`オートセーブに失敗しました: ${error.message}`);
    }
  }

  saveManual() {
    try {
      if (!this.saveManager) {
        throw this.storageError ?? new Error("Browser storage is not available");
      }
      this.saveManager.save(this.game, "manual", this.session.exportState());
      this.menuDialog.close();
      this.setStatus("手動セーブしました。");
    } catch (error) {
      this.setStatus(`手動セーブに失敗しました: ${error.message}`);
    }
  }

  interact(hotspot) {
    const result = this.session.interact(hotspot.id);
    if (result.type === "locked") {
      this.setStatus(`まだ開かない。${result.description}`);
    } else if (result.type === "examined") {
      this.openZoom(hotspot, this.session.getCurrentRoom());
    } else if (result.type === "already-solved") {
      this.setStatus("小箱はすでに開いている。");
    } else if (result.type === "puzzle") {
      this.openPuzzle(result.puzzle, hotspot, this.session.getCurrentRoom());
    } else if (result.type === "navigated") {
      this.renderScene();
      this.saveAuto(`「${result.room.name}」へ移動した。`);
    } else if (result.type === "escaped") {
      this.renderScene();
      this.saveAuto("扉が開いた。脱出した！");
    } else {
      this.setStatus("ここからはもう脱出できない。");
    }
  }

  createZoomView(room, zoomArea) {
    if (!zoomArea || !room.artSize) {
      throw new Error(`Missing zoom dimensions for room: ${room.id}`);
    }

    const view = document.createElement("div");
    view.className = "zoom-view";
    view.style.aspectRatio = `${zoomArea.width} / ${zoomArea.height}`;

    const image = document.createElement("img");
    image.src = room.art;
    image.alt = "";
    image.draggable = false;
    image.style.width = `${(room.artSize.width / zoomArea.width) * 100}%`;
    image.style.height = `${(room.artSize.height / zoomArea.height) * 100}%`;
    image.style.left = `${(-zoomArea.x / zoomArea.width) * 100}%`;
    image.style.top = `${(-zoomArea.y / zoomArea.height) * 100}%`;
    view.append(image);
    return view;
  }

  openZoom(hotspot, room) {
    const title = document.createElement("h2");
    title.id = "puzzle-title";
    title.textContent = "拡大表示";

    const close = this.createButton("閉じる", "button button-quiet", () => this.puzzleDialog.close());
    const description = document.createElement("p");
    description.className = "zoom-description";
    description.textContent = hotspot.description;
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    actions.append(close);
    this.puzzleDialog.replaceChildren(title, this.createZoomView(room, hotspot.zoomArea), description, actions);
    this.puzzleDialog.showModal();
  }

  openPuzzle(puzzle, hotspot, room) {
    const plugin = registry.get(puzzle.type);
    const title = document.createElement("h2");
    title.id = "puzzle-title";
    title.textContent = puzzle.title;
    const content = plugin.render(puzzle, {
      onSolve: () => {
        this.session.completePuzzle(puzzle.id);
        this.puzzleDialog.close();
        this.renderInventory();
        this.saveAuto(puzzle.solvedMessage);
      },
      onClose: () => this.puzzleDialog.close(),
    });
    this.puzzleDialog.replaceChildren(title, this.createZoomView(room, hotspot.zoomArea), content);
    this.puzzleDialog.showModal();
  }

  setStatus(message) {
    this.status.textContent = message;
  }
}

new GameApp(document.querySelector("#app"), [demoGame]);
