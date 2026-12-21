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
    const header = document.createElement("header");
    header.className = "game-header";
    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "ESCAPE ROOM";
    const title = document.createElement("h1");
    title.textContent = "ゲームを選択";
    const intro = document.createElement("p");
    intro.className = "introduction";
    intro.textContent = "プレイするゲームと開始方法を選んでください。";
    header.append(eyebrow, title, intro);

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
      const description = document.createElement("p");
      description.textContent = game.introduction;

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
        this.createButton("最初から開始", "button button-primary", () => this.startGame(game, "new")),
        this.createButton(
          "前回の続きから開始",
          "button",
          () => this.startGame(game, "auto"),
          !autoSave,
        ),
        this.createButton(
          "セーブした場所から開始",
          "button",
          () => this.startGame(game, "manual"),
          !manualSave,
        ),
      );
      card.append(gameTitle, description, details, actions);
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
        this.saveAuto(mode === "new" ? "新しいゲームを開始しました。" : "手動セーブから再開しました。");
      } else {
        this.setStatus("前回の続きから再開しました。");
      }
    } catch (error) {
      this.selectionStatus.textContent = `ゲームを開始できませんでした: ${error.message}`;
    }
  }

  renderGame() {
    this.status = document.createElement("p");
    this.status.className = "status";
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");

    const header = document.createElement("header");
    header.className = "game-header";
    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "ESCAPE ROOM · 01";
    const title = document.createElement("h1");
    title.textContent = this.game.title;
    const intro = document.createElement("p");
    intro.className = "introduction";
    intro.textContent = this.game.introduction;
    header.append(eyebrow, title, intro);

    const controls = document.createElement("nav");
    controls.className = "game-controls";
    controls.setAttribute("aria-label", "ゲームメニュー");
    controls.append(
      this.createButton("手動セーブ", "button button-primary", () => this.saveManual()),
      this.createButton("ゲーム選択へ戻る", "button", () => this.renderSelection()),
    );

    const layout = document.createElement("div");
    layout.className = "game-layout";
    this.scene = document.createElement("section");
    this.scene.className = "scene-card";
    this.scene.setAttribute("aria-label", "部屋");
    this.inventory = document.createElement("aside");
    this.inventory.className = "inventory-card";
    this.inventory.setAttribute("aria-label", "持ち物");
    layout.append(this.scene, this.inventory);

    this.dialog = document.createElement("dialog");
    this.dialog.className = "puzzle-dialog";
    this.dialog.setAttribute("aria-labelledby", "puzzle-title");
    this.dialog.addEventListener("cancel", (event) => event.preventDefault());
    this.root.replaceChildren(header, controls, layout, this.status, this.dialog);
    this.render();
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
      this.setStatus("手動セーブしました。");
    } catch (error) {
      this.setStatus(`手動セーブに失敗しました: ${error.message}`);
    }
  }

  render() {
    const room = this.session.getCurrentRoom();
    const sceneTitle = document.createElement("h2");
    sceneTitle.textContent = room.name;
    const sceneDescription = document.createElement("p");
    sceneDescription.className = "scene-description";
    sceneDescription.textContent = room.scene;
    const illustration = document.createElement("div");
    illustration.className = "scene-illustration";
    const image = document.createElement("img");
    image.src = room.art;
    image.alt = room.sceneAlt;
    image.draggable = false;
    illustration.append(image);

    for (const hotspot of room.hotspots) {
      const button = document.createElement("button");
      if (!hotspot.sceneArea) {
        throw new Error(`Missing scene position for hotspot: ${hotspot.id}`);
      }
      button.className = "scene-hotspot";
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("aria-label", hotspot.label);
      button.style.left = `${hotspot.sceneArea.left}%`;
      button.style.top = `${hotspot.sceneArea.top}%`;
      button.style.width = `${hotspot.sceneArea.width}%`;
      button.style.height = `${hotspot.sceneArea.height}%`;
      button.addEventListener("click", () => this.interact(hotspot));
      illustration.append(button);
    }

    this.scene.replaceChildren(sceneTitle, sceneDescription, illustration);

    const inventoryTitle = document.createElement("h2");
    inventoryTitle.textContent = "持ち物";
    const items = this.session.getInventory();
    const itemButtons = document.createElement("div");
    itemButtons.className = "inventory-items";
    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "inventory-empty";
      empty.textContent = "まだ何も持っていない";
      itemButtons.append(empty);
    } else {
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
        const name = document.createElement("span");
        name.textContent = item.name;
        button.append(icon, name);
        button.addEventListener("click", () => {
          const selectedItemId = this.session.toggleSelectedItem(item.id);
          this.render();
          this.saveAuto(
            selectedItemId
              ? `${item.name}を選択中。使いたい場所をタップしてください。`
              : `${item.name}の選択を解除しました。`,
          );
        });
        itemButtons.append(button);
      }
    }
    const itemDetail = document.createElement("div");
    itemDetail.className = "item-detail";
    const selectedItem = items.find((item) => item.id === this.session.selectedItemId);
    if (selectedItem) {
      const detailName = document.createElement("h3");
      detailName.textContent = selectedItem.name;
      const detailDescription = document.createElement("p");
      detailDescription.textContent = selectedItem.description;
      const usageHint = document.createElement("p");
      usageHint.className = "item-usage-hint";
      usageHint.textContent = "選択中です。使いたい場所をタップしてください。";
      itemDetail.append(detailName, detailDescription, usageHint);
    } else {
      const hint = document.createElement("p");
      hint.textContent = "アイコンを選ぶと説明が表示されます。";
      itemDetail.append(hint);
    }
    this.inventory.replaceChildren(inventoryTitle, itemButtons, itemDetail);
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
      this.render();
      this.saveAuto(`「${result.room.name}」へ移動した。`);
    } else if (result.type === "escaped") {
      this.render();
      this.saveAuto("扉が開いた。脱出した！");
    } else {
      this.setStatus("ここからはもう脱出できない。");
    }
  }

  createZoomView(room, zoomArea) {
    if (!zoomArea) {
      throw new Error(`Missing zoom area for room: ${room.id}`);
    }

    const view = document.createElement("div");
    view.className = "zoom-view";
    view.style.aspectRatio = `${zoomArea.width} / ${zoomArea.height}`;

    const image = document.createElement("img");
    image.src = room.art;
    image.alt = "";
    image.draggable = false;
    image.style.width = `${(960 / zoomArea.width) * 100}%`;
    image.style.height = `${(580 / zoomArea.height) * 100}%`;
    image.style.left = `${(-zoomArea.x / zoomArea.width) * 100}%`;
    image.style.top = `${(-zoomArea.y / zoomArea.height) * 100}%`;
    view.append(image);
    return view;
  }

  openZoom(hotspot, room) {
    const title = document.createElement("h2");
    title.id = "puzzle-title";
    title.textContent = "拡大表示";

    const close = document.createElement("button");
    close.className = "button button-quiet";
    close.type = "button";
    close.tabIndex = -1;
    close.textContent = "閉じる";
    close.addEventListener("click", () => this.dialog.close());

    const description = document.createElement("p");
    description.className = "zoom-description";
    description.textContent = hotspot.description;
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    actions.append(close);
    this.dialog.replaceChildren(title, this.createZoomView(room, hotspot.zoomArea), description, actions);
    this.dialog.showModal();
  }

  openPuzzle(puzzle, hotspot, room) {
    const plugin = registry.get(puzzle.type);
    const title = document.createElement("h2");
    title.id = "puzzle-title";
    title.textContent = puzzle.title;
    const content = plugin.render(puzzle, {
      onSolve: () => {
        this.session.completePuzzle(puzzle.id);
        this.dialog.close();
        this.render();
        this.saveAuto(puzzle.solvedMessage);
      },
      onClose: () => this.dialog.close(),
    });
    this.dialog.replaceChildren(title, this.createZoomView(room, hotspot.zoomArea), content);
    this.dialog.showModal();
  }

  setStatus(message) {
    this.status.textContent = message;
  }
}

new GameApp(document.querySelector("#app"), [demoGame]);
