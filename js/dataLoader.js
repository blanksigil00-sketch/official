// キャッシュ対策（v1.0.09）：JSONにも版数クエリを付ける。
// リリースのたびに index.html の importmap と合わせて ?v= を新バージョンへ上げること。
const DATA_VERSION = "1.0.09";

export async function loadGameData() {
  const files = [
    ["skillLines", "./data/skill_lines.json"],
    ["skills", "./data/skills.json"],
    ["maps", "./data/maps.json"],
    ["enemies", "./data/enemies.json"],
    ["materials", "./data/materials.json"],
    ["equipments", "./data/equipments.json"],
    ["consumables", "./data/consumables.json"],
    ["quests", "./data/quests.json"],
    ["scenarios", "./data/scenarios.json"],
  ].map(([key, url]) => [key, `${url}?v=${DATA_VERSION}`]);

  const entries = await Promise.all(
    files.map(async ([key, url]) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`データ読み込み失敗: ${url} (${res.status})`);
      return [key, await res.json()];
    })
  );

  const raw = Object.fromEntries(entries);
  const toMap = (arr) => Object.fromEntries(arr.map((item) => [item.id, item]));

  return {
    ...raw,
    mainJobs: raw.skillLines.filter((l) => l.category === "main"),
    subLines: raw.skillLines.filter((l) => l.category === "sub"),
    byId: {
      skillLines: toMap(raw.skillLines),
      skills: toMap(raw.skills),
      maps: toMap(raw.maps),
      enemies: toMap(raw.enemies),
      materials: toMap(raw.materials),
      equipments: toMap(raw.equipments),
      consumables: toMap(raw.consumables),
      quests: toMap(raw.quests),
      scenarios: toMap(raw.scenarios),
    },
  };
}
