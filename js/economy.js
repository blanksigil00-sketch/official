// v1.1.00 経済再スケール（案D＋案B）。
// 収入（敵金・依頼金）は章スケールで圧縮し、支出（食事・消耗品）は
// 「現在到達している章」で、強化費は装備tierでスケールさせる。
// 表示金額と実際の獲得・支払い額は、必ずこのモジュールの関数を通して一致させる。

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

// 現在到達している章（1〜10）。支出価格スケールの基準。
// 章ボス撃破で次章へ進んだものとみなし、踏破マップ数でも補完する（既得権を奪わない）。
export function reachedChapter(player) {
  if (!player) return 1;
  let chapter = 1;
  CHAPTER_BOSS_IDS.forEach((bossId, i) => {
    if ((player.defeatedEnemies?.[bossId] || 0) > 0) chapter = Math.max(chapter, i + 2);
  });
  const cleared = Array.isArray(player.clearedMaps) ? player.clearedMaps.length : 0;
  if (cleared > 0) chapter = Math.max(chapter, Math.floor(cleared / 5) + 1);
  return clampChapter(chapter);
}

// 依頼の所属章。rank 1〜3 が1章、以降 rank-2 が章番号（データの並びに一致）。
export function questChapter(quest) {
  const rank = Math.floor(Number(quest?.rank) || 1);
  return clampChapter(rank <= 3 ? 1 : rank - 2);
}

// 納品品の換金単価。章スケールの1.6倍まで（1章は等倍で頭打ち）。
// v1.0.26 換金品（kind:"valuable" / fixedSellPrice）は章スケールを掛けず全章固定額面。
export function deliverySellPrice(item, act) {
  if (!item) return 0;
  if (item.kind === "valuable" || item.fixedSellPrice) return Math.max(1, Math.round(item.sellPrice || 0));
  const mult = Math.min(1, chapterGoldScale(act) * 1.6);
  return Math.max(1, Math.round((item.sellPrice || 0) * mult));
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
    const cap = Math.round(deliverySellPrice(item, act) * (quest.required || 1) * 1.5);
    gold = Math.min(gold, cap);
  }
  return Math.max(1, gold);
}

// 食事価格（v1.0.05）：定義値をそのまま使う（最低500Gの階段価格へ再設定済み。
// 章スケールを重ねると肉シチュー等が想定帯を超えるため、食事は一律価格）。
export function mealPrice(meal, player) {
  if (!meal) return 0;
  return Math.round(meal.price);
}

// 消耗品の買値：定義値 × (1 + 0.25×(到達章-1))。売値は買値の半額（切り捨て）。
export function consumableBuyPrice(item, player) {
  if (!item) return 0;
  const act = reachedChapter(player);
  return Math.max(1, Math.round(item.price * (1 + 0.25 * (act - 1))));
}

export function consumableSellPriceFor(item, player) {
  return Math.max(1, Math.floor(consumableBuyPrice(item, player) / 2));
}

// 強化費のtierスケール：×(0.6 + 0.2×tier)
export function enhanceGoldCost(baseCost, tier) {
  const t = Math.max(0, Math.floor(Number(tier) || 0));
  return Math.round(baseCost * (0.6 + 0.2 * t));
}
