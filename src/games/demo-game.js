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
      art: "./src/art/study-portrait.svg",
      artSize: { width: 640, height: 1400 },
      sceneAlt: "窓、机、カレンダー、廊下へ続く扉がある書斎",
      hotspots: [
        {
          id: "calendar",
          label: "壁のカレンダー",
          description: "4月3日。正午を示す時計の針。その横に「4312」と書かれている。",
          sceneArea: { left: 64, top: 26.4, width: 23, height: 14.3 },
          zoomArea: { x: 388, y: 324, width: 176, height: 205 },
          action: { type: "inspect" },
        },
        {
          id: "desk",
          label: "机の小箱",
          description: "4桁のダイヤル錠が付いている。",
          sceneArea: { left: 44, top: 52.1, width: 20, height: 10.7 },
          zoomArea: { x: 256, y: 690, width: 190, height: 150 },
          action: { type: "puzzle", puzzleId: "desk-code" },
        },
        {
          id: "hallway-door",
          label: "廊下へ",
          description: "扉の先に廊下が続いている。",
          sceneArea: { left: 77, top: 39.3, width: 20, height: 22.1 },
          action: { type: "navigate", roomId: "hall" },
        },
      ],
    },
    {
      id: "hall",
      name: "廊下",
      art: "./src/art/hall-portrait.svg",
      artSize: { width: 640, height: 1400 },
      sceneAlt: "書斎へ戻る扉と、廊下の奥にある出口",
      hotspots: [
        {
          id: "study-door",
          label: "書斎へ戻る",
          description: "書斎へ戻る。",
          sceneArea: { left: 6, top: 38.6, width: 25, height: 30.7 },
          action: { type: "navigate", roomId: "study" },
        },
        {
          id: "final-exit",
          label: "出口",
          description: "扉には鍵穴がある。持ち物から鍵を選んで使おう。",
          requiredItemId: "brass-key",
          sceneArea: { left: 36, top: 25, width: 29, height: 34.3 },
          action: { type: "escape" },
        },
      ],
    },
  ],
};
