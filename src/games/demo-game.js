export const demoGame = {
  id: "quiet-study",
  title: "静かな書斎",
  introduction: "目を覚ますと、古い書斎に閉じ込められていた。部屋を調べて出口を探そう。",
  startingRoomId: "study",
  items: [
    {
      id: "brass-key",
      name: "真鍮の鍵",
      description: "古びた真鍮の鍵。廊下の出口を開けられそうだ。",
      icon: "./src/art/brass-key.svg",
    },
  ],
  puzzles: [
    {
      id: "desk-code",
      type: "code-lock",
      title: "ダイヤル錠",
      prompt: "4つのダイヤルを合わせる。",
      answer: "4312",
      solvedMessage: "カチリ。小箱が開き、中から真鍮の鍵が見つかった。",
      rewards: [{ type: "add-item", itemId: "brass-key" }],
    },
  ],
  rooms: [
    {
      id: "study",
      name: "書斎",
      scene: "机の上には数字を入力する小さな箱がある。壁のカレンダーも気になる。",
      art: "./src/art/first-room.svg",
      sceneAlt: "窓、机、カレンダー、廊下へ続く扉がある書斎",
      hotspots: [
        {
          id: "calendar",
          label: "壁のカレンダー",
          description: "4月3日。正午を示す時計の針。その横に「4312」と書かれている。",
          sceneArea: { left: 65, top: 13, width: 12, height: 28 },
          zoomArea: { x: 590, y: 45, width: 220, height: 250 },
          action: { type: "inspect" },
        },
        {
          id: "desk",
          label: "机の小箱",
          description: "4桁のダイヤル錠が付いている。",
          sceneArea: { left: 42, top: 49, width: 12, height: 16 },
          zoomArea: { x: 375, y: 250, width: 220, height: 155 },
          action: { type: "puzzle", puzzleId: "desk-code" },
        },
        {
          id: "hallway-door",
          label: "廊下へ",
          description: "扉の先に廊下が続いている。",
          sceneArea: { left: 81, top: 20, width: 13, height: 57 },
          action: { type: "navigate", roomId: "hall" },
        },
      ],
    },
    {
      id: "hall",
      name: "廊下",
      scene: "静かな廊下の先に、外へ続く扉が見える。後ろの扉から書斎へ戻れる。",
      art: "./src/art/hallway.svg",
      sceneAlt: "書斎へ戻る扉と、廊下の奥にある出口",
      hotspots: [
        {
          id: "study-door",
          label: "書斎へ戻る",
          description: "書斎へ戻る。",
          sceneArea: { left: 6, top: 28, width: 18, height: 43 },
          action: { type: "navigate", roomId: "study" },
        },
        {
          id: "final-exit",
          label: "出口",
          description: "扉には鍵穴がある。持ち物から鍵を選んで使おう。",
          requiredItemId: "brass-key",
          sceneArea: { left: 41, top: 16, width: 18, height: 47 },
          action: { type: "escape" },
        },
      ],
    },
  ],
};
