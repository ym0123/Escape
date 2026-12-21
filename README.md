# 脱出ゲーム・フレームワーク

ゲームのシナリオと、再利用できる謎解きミニゲームを分離したブラウザー向けの土台です。サンプル「静かな書斎」から「廊下」へ移動し、鍵を選択して出口を開けられます。

ゲーム操作はマウスまたはタッチ向けです。部屋のホットスポット名は画面に表示せず、カレンダーや小箱をタップすると拡大表示します。小箱はダイヤルを回して解きます。

## 起動とテスト

Node.js 20以降を用意し、プロジェクトのルートで実行します。

```sh
npm test
```

`index.html` をローカルWebサーバーで開いてください。ES Modulesを使うため、`file://` ではなくHTTP経由での起動が必要です。例: `npx serve .`

## 構成と拡張

- `src/games/`: 部屋、アイテム、ホットスポット、謎のデータ
- `src/art/`: 部屋やアイテムのイラスト（SVG）
- `src/core/game-session.js`: 部屋移動、選択中アイテム、謎の進行状態を管理するゲーム共通処理
- `src/core/save-manager.js`: ブラウザー内のオート／手動セーブを管理
- `src/core/minigame-registry.js`: ミニゲーム種別と実装の登録
- `src/minigames/`: 個別ミニゲームUI。`render(puzzle, { onSolve, onClose })` を実装
- `tests/`: Node.js標準テストによる進行ロジックの確認

新しい謎解きは `src/minigames/` に実装し、`src/main.js` で `registry.register("type", plugin)` として登録します。ゲームデータの謎に同じ `type` を指定すれば、別の部屋でも再利用できます。ゲームデータの `rooms` に部屋を追加し、ホットスポットの `navigate` アクションで部屋間を移動できます。部屋にはイラストの `art` と `sceneAlt` を指定し、各ホットスポットに `sceneArea`（イラスト上の左・上・幅・高さを百分率で指定）を設定します。アイテムには `icon` を指定し、選択アイテムが必要な場所には `requiredItemId` を設定します。進行ロジックに必要な報酬タイプは `GameSession.completePuzzle` に追加してください。

ゲーム選択画面から最初から／オートセーブ／手動セーブを選択できます。オートセーブは部屋移動、アイテム選択、謎のクリアなどの進行時に更新され、手動セーブはゲーム画面の「手動セーブ」ボタンで保存します。データは同じブラウザーの`localStorage`にゲームごとに保存されます。

## GitHub Actions / Pages

Pull Requestと`main`へのpushでテストを実行し、テストに成功した`main`のpushをGitHub Pagesへデプロイします。GitHubリポジトリ作成後、Settings → Pages → Build and deployment でSourceを「GitHub Actions」に設定してください。
