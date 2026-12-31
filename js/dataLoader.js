// キャッシュ対策（v1.0.32）：JSONにも版数クエリを付ける。
// リリースのたびに index.html の importmap と合わせて ?v= を新バージョンへ上げること。
const DATA_VERSION = "1.2.00";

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
      // B-30：JSON破損時にどのファイルか分かるようURLを付けて投げ直す。
      let json;
      try {
        json = await res.json();
      } catch (err) {
        throw new Error(`データ読み込み失敗: ${url}（JSONとして読めません: ${err.message}）`);
      }
      // B-30：形の最低限の検証（配列であること・ID欠損なし・ID重複なし）。
      // 壊れたデータで静かに後勝ち上書きや "undefined" キーを作らない。
      if (!Array.isArray(json)) {
        throw new Error(`データ読み込み失敗: ${url}（配列ではありません）`);
      }
      const seenIds = new Set();
      for (const item of json) {
        if (!item || typeof item.id !== "string" || !item.id) {
          throw new Error(`データ読み込み失敗: ${url}（idの無いレコードがあります）`);
        }
        if (seenIds.has(item.id)) {
          throw new Error(`データ読み込み失敗: ${url}（id重複: ${item.id}）`);
        }
        seenIds.add(item.id);
      }
      return [key, json];
    })
  );

  const raw = Object.fromEntries(entries);
  const toMap = (arr) => Object.fromEntries(arr.map((item) => [item.id, item]));

  return {
    ...raw,
    mainJobs: raw.skillLines.filter((l) => l.category === "main"),
    // サブ一覧は通常サブを先に、極意ラインを一番下に並べる（v1.1.01）
    subLines: raw.skillLines.filter((l) => l.category === "sub")
      .sort((a, b) => (a.id.startsWith("sub_mastery_") ? 1 : 0) - (b.id.startsWith("sub_mastery_") ? 1 : 0)),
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
