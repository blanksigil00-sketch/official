// v1.1.00 経済再スケール（案D＋案B）。
// 収入（敵金・依頼金）は章スケールで圧縮し、強化費は装備tierでスケールさせる。
// 道具屋の価格（消耗品の買値・売値、納品品・換金品の売却額）と食事価格は
// v1.0.27 で全章固定にした（到達章で変動しない）。
// 表示金額と実際の獲得・支払い額は、必ずこのモジュールの関数を通して一致させる。
//
// 丸め方針（B-32）：価格・報酬・強化費・食事は四捨五入、消耗品の売値は
// 買値の半額の切り捨て、ダメージは四捨五入で最低1（calc.js）、全滅時の
// 未確定戦利品の保持は種類ごとに切り捨て（expedition.js）。方式は現行の
// 実効値を変えないため統一せず、ここに明記して仕様として固定する。
// 定義値が欠損・非有限の価格は0を返す（B-13：NaN価格や1G売却を作らない。
// 呼び出し側は0を購入不可・売却不可として扱う）。
function finitePrice(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export const CHAPTER_GOLD_SCALE = [1, 0.7, 0.45, 0.32, 0.24, 0.18, 0.14, 0.11, 0.09, 0.07];

export function clampChapter(act) {
  const n = Math.floor(Number(act) || 1);
  return Math.min(10, Math.max(1, n));
}

export function chapterGoldScale(act) {
  return CHAPTER_GOLD_SCALE[clampChapter(act) - 1];
}

// 章ボス内部ID（表示名とは別系統の旧ID。撃破記録のキーとして維持されている）
const CHAPTER_BOSS_IDS = [
  "mob_boss_halphas",
  "mob_boss_forneus",
  "mob_boss_buer",
  "mob_boss_gaap",
  "mob_boss_gremory",
  "mob_boss_andras",
  "mob_boss_asmodeus",
  "mob_boss_belial",
  "mob_boss_bael",
  "mob_boss_nameless_king",
];

// ストーリーマップID（data/maps.json の50本と一致。マップ追加時はここも足すこと）。
// B-22：clearedMaps の件数判定で未知IDを数えないための既知ID集合。
export const STORY_MAP_IDS = [
  "exp_wasteland", "exp_supply_road", "exp_carapace_trench", "exp_fortress_outer", "exp_halphas_citadel",
  "exp_salt_wharf", "exp_sunken_ship", "exp_salt_tower", "exp_fog_breakwater", "exp_undersea_engine",
  "exp_spore_path", "exp_fallen_village", "exp_poison_swamp", "exp_mycelium_corridor", "exp_great_tree_heart",
  "exp_caravan_road", "exp_buried_canal", "exp_glass_dunes", "exp_mirage_market", "exp_solar_temple",
  "exp_frozen_gate", "exp_still_market", "exp_frozen_library", "exp_palace_corridor", "exp_frozen_throne",
  "exp_lift_tower", "exp_wind_deck", "exp_engine_wing", "exp_cloud_battery", "exp_command_dome",
  "exp_pit_village", "exp_mining_rail", "exp_lava_ferry", "exp_deep_altar", "exp_earth_core",
  "exp_sleep_corridor", "exp_mirror_hall", "exp_inverted_town", "exp_dream_theater", "exp_blank_bedroom",
  "exp_office_plaza", "exp_registry_archive", "exp_peel_workshop", "exp_judgment_hall", "exp_director_office",
  "exp_name_corridor", "exp_accumulation_tower", "exp_return_hall", "exp_throne_stairs", "exp_blank_throne",
];
const STORY_MAP_ID_SET = new Set(STORY_MAP_IDS);

// 現在到達している章（1〜10）。解禁判定等の基準（価格には使わない）。
// 章ボス撃破で次章へ進んだものとみなし、踏破マップ数でも補完する（既得権を奪わない）。
// B-22：踏破数は実在するストーリーマップID（重複除去済み）だけを数える。
export function reachedChapter(player) {
  if (!player) return 1;
  let chapter = 1;
  CHAPTER_BOSS_IDS.forEach((bossId, i) => {
    if (Number(player.defeatedEnemies?.[bossId]) > 0) chapter = Math.max(chapter, i + 2);
  });
  const cleared = Array.isArray(player.clearedMaps)
    ? new Set(player.clearedMaps.filter((id) => STORY_MAP_ID_SET.has(id))).size
    : 0;
  if (cleared > 0) chapter = Math.max(chapter, Math.floor(cleared / 5) + 1);
  return clampChapter(chapter);
}

// 依頼の所属章。rank 1〜3 が1章、以降 rank-2 が章番号（データの並びに一致）。
export function questChapter(quest) {
  const rank = Math.floor(Number(quest?.rank) || 1);
  return clampChapter(rank <= 3 ? 1 : rank - 2);
}

// 納品品・換金品の売却単価。v1.0.27 で章スケールを廃止し、
// 定義値 sellPrice のまま全章固定にした。換金品の固定額面も sellPrice が
// 正であり、旧 fixedSellPrice フラグは v1.0.32 でデータから削除した（B-14）。
// B-21：到達章で価格が変わると誤読されないよう、互換引数 act は廃止した。
export function deliverySellPrice(item) {
  if (!item) return 0;
  const price = finitePrice(item.sellPrice);
  return price > 0 ? Math.max(1, Math.round(price)) : 0;
}

// 依頼報酬金。章スケール適用後、反復納品は売却換算の1.5倍を上限にする
// （売る／納めるの選択を残すため。data が無い場合は上限なし）。
export function questRewardGold(quest, data = null) {
  const base = quest?.rewards?.gold || 0;
  if (!base) return 0;
  const act = questChapter(quest);
  let gold = Math.round(base * chapterGoldScale(act));
  if (quest.repeatable && quest.type === "deliver" && data?.byId?.materials?.[quest.targetId]) {
    const item = data.byId.materials[quest.targetId];
    const cap = Math.round(deliverySellPrice(item) * (quest.required || 1) * 1.5);
    gold = Math.min(gold, cap);
  }
  return Math.max(1, gold);
}

// 食事価格（v1.0.05）：定義値をそのまま使う（最低500Gの階段価格へ再設定済み。
// 章スケールを重ねると肉シチュー等が想定帯を超えるため、食事は一律価格）。
export function mealPrice(meal) {
  if (!meal) return 0;
  const price = finitePrice(meal.price);
  return price > 0 ? Math.max(1, Math.round(price)) : 0;
}

// 消耗品の買値：v1.0.27 で到達章スケールを廃止し、定義値のまま全章固定。
// 売値は買値の半額（切り捨て）。B-21：互換引数 player は廃止した。
export function consumableBuyPrice(item) {
  if (!item) return 0;
  const price = finitePrice(item.price);
  return price > 0 ? Math.max(1, Math.round(price)) : 0;
}

export function consumableSellPriceFor(item) {
  const buy = consumableBuyPrice(item);
  return buy > 0 ? Math.max(1, Math.floor(buy / 2)) : 0;
}

// 強化費のtier倍率（v1.0.33）：基礎コスト（growth.js、旧値の3倍）に掛ける。
// 装備tierは0〜11。低tierは倍率を抑えて序盤の強化を安く保ち、
// 高tierほど高くして終盤の余剰ゴールドの吸収先にする。
// 旧式 ×(0.6 + 0.2×tier) はこのテーブルへ置き換えた（二重掛けなし）。
export const ENHANCE_TIER_MULTIPLIERS = [
  0.5, 0.65, 0.8, 0.95, 1.1, 1.25, 1.45, 1.65, 1.85, 2.05, 2.3, 2.55,
];

export function enhanceGoldCost(baseCost, tier) {
  const base = finitePrice(baseCost);
  if (base <= 0) return 0;
  const t = Math.min(
    ENHANCE_TIER_MULTIPLIERS.length - 1,
    Math.max(0, Math.floor(Number(tier) || 0)),
  );
  return Math.max(1, Math.round(base * ENHANCE_TIER_MULTIPLIERS[t]));
}
