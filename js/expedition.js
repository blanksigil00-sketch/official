import { computePlayerBuild } from "./growth.js";
import { addSigilInstance, recordQuestDeliverGain, recordQuestGather, sanitizePouch } from "./state.js";
import { mealPrice } from "./economy.js";

export { mealPrice };

// 戦場飯（街の食事処で1種だけ注文・注文時に支払い、次回探索開始で自動適用され消費される。
// 効果はその探索の終了まで有効。出発画面では購入できない）
export const MEAL_DEFS = [
  {
    id: "meal_stew",
    category: "defense",
    name: "荒野の干し肉スープ",
    price: 600,
    desc: "探索中、最大HP+12%・全被ダメ-6%",
    flavor: "干し肉を煮戻しただけの汁。腹の底が温まる",
    icon: "assets/items/food_21_dried_meat_soup.webp",
    effects: { maxHpRate: 0.12, allMitFlat: 0.06 },
  },
  {
    id: "meal_grill",
    category: "attack",
    name: "香辛料の鉄板焼き",
    price: 800,
    desc: "探索中、攻撃+10%・魔力+10%",
    flavor: "香辛料で誤魔化した肉。誤魔化しきれていない",
    icon: "assets/items/food_22_spiced_grill.webp",
    effects: { atkRate: 0.1, magRate: 0.1 },
  },
  {
    id: "meal_tea",
    category: "drop",
    name: "解体屋の強壮茶",
    price: 1000,
    desc: "探索中、ドロップ率+15%・行動MP回復+2",
    flavor: "濃く煎じた茶。目利きが冴える気がする",
    icon: "assets/items/food_20_concentrated_tonic_tea.webp",
    effects: { dropRateMult: 0.15, mpRegenBonus: 2 },
  },
  {
    id: "meal_marrow_soup",
    category: "defense",
    name: "解体屋の骨髄スープ",
    price: 900,
    desc: "探索中、防御+12%・物理被ダメ-5%",
    flavor: "解体した獣の骨を割って髄を啜る。脂が喉を焼き、体の芯が重くなる",
    icon: "assets/items/food_06_bone_marrow_soup.webp",
    effects: { defRate: 0.12, physMitFlat: 0.05 },
  },
  {
    id: "meal_venison_skewers",
    category: "speed",
    name: "鹿肉の串焼き",
    price: 900,
    desc: "探索中、素早さ+12%・回避率+4%",
    flavor: "霧雨の森で獲れた鹿の串。焼き加減は雑だが、足が軽くなる気がする",
    icon: "assets/items/food_05_venison_skewers.webp",
    effects: { spdRate: 0.12, evadeFlat: 0.04 },
  },
  {
    id: "meal_ash_bird",
    category: "attack",
    name: "灰塩の焼き鳥",
    price: 700,
    desc: "探索中、会心率+6%・技+8%",
    flavor: "灰塩をまぶして焼いた小鳥。骨まで噛める。目が冴える",
    icon: "assets/items/food_32_ash_salt_grilled_bird.webp",
    effects: { critBonus: 0.06, tecRate: 0.08 },
  },
  {
    id: "meal_mist_fish",
    category: "attack",
    name: "霧雨の焼き魚",
    price: 1100,
    desc: "探索中、状態異常の付与率+12%・命中率+5%",
    flavor: "塩水の魚を竈の縁で焼いた。身は痩せているが、舌が痺れるほど塩辛い",
    icon: "assets/items/food_04_roasted_fish.webp",
    effects: { statusRateBonus: 0.12, accBonus: 0.05 },
  },
  {
    id: "meal_smoked_meat",
    category: "drop",
    name: "燻製肉の切り落とし",
    price: 1200,
    desc: "探索中、追加ドロップ抽選+10%",
    flavor: "解体屋が吊るしていた燻製の端切れ。煙の匂いが服に残り、獣が寄ってくるという",
    icon: "assets/items/food_07_smoked_sausage.webp",
    effects: { extraDropBonus: 0.10 },
  },
  {
    id: "meal_travel_rations",
    category: "drop",
    name: "解体屋の携帯糧食",
    price: 500,
    desc: "敗北時、未確定戦利品の減少が半減ではなく25%減になる",
    flavor: "干し肉と黒パンを布で包んだ携帯糧食。逃げ帰る足を止めないための飯",
    icon: "assets/items/food_11_travel_rations.webp",
    effects: { defeatKeepRate: 0.75 },
  },
  {
    id: "meal_ash_stew",
    category: "defense",
    name: "灰の竈特製・肉シチュー",
    price: 4000,
    desc: "探索中、最大HP+15%・全被ダメ-8%・行動MP回復+2",
    flavor: "灰の竈が本気で作るシチュー。肉は解体屋の上物、煮込みは半日。値段には理由がある",
    icon: "assets/items/food_02_meat_stew_cauldron.webp",
    unlockBossId: "mob_boss_andras", // 6章ボス（書記官フォルネウス）撃破で解禁
    unlockMapId: "exp_command_dome",
    effects: { maxHpRate: 0.15, allMitFlat: 0.08, mpRegenBonus: 2 },
  },
];

export function getMealDef(mealId) {
  return MEAL_DEFS.find((m) => m.id === mealId) || null;
}

// 章解禁の献立（肉シチューは6章クリア後）。未解禁は注文できない。
// 旧セーブで注文済みだった場合は、支払い済みとして消費・取消は従来どおり通す。
export function isMealUnlocked(meal, player) {
  if (!meal?.unlockBossId) return true;
  if (!player) return false;
  if ((player.defeatedEnemies?.[meal.unlockBossId] || 0) > 0) return true;
  if (meal.unlockMapId && (player.clearedMaps || []).includes(meal.unlockMapId)) return true;
  return false;
}

// 注文済み献立の支払い済み額。価格スケール導入前の注文は定義値で返金する。
export function orderedMealPaidPrice(player) {
  const current = getOrderedMeal(player);
  if (!current) return 0;
  if (player.nextMealPaidPrice == null) return current.price;
  const paid = Number(player.nextMealPaidPrice);
  return Number.isFinite(paid) && paid >= 0 ? Math.round(paid) : current.price;
}

// --- 食事処の注文（player.nextMealId に保持。旧セーブは migrate で null になる） ---
export function getOrderedMeal(player) {
  return getMealDef(player?.nextMealId);
}

// 注文する。既存の注文があれば全額返金してから新規注文する（変更）。
// 返金込みでも代金に届かない場合は、既存の注文を残したまま失敗する。
export function orderMeal(player, mealId) {
  const meal = getMealDef(mealId);
  if (!player || !meal) return { ok: false, msg: "その献立は見つかりません" };
  if (!isMealUnlocked(meal, player)) return { ok: false, msg: "その献立はまだ出せない（6章クリアで解禁）" };
  const current = getOrderedMeal(player);
  if (current && current.id === meal.id) {
    return { ok: false, msg: `「${meal.name}」は注文済みです` };
  }
  const refund = orderedMealPaidPrice(player);
  const price = mealPrice(meal);
  if ((player.gold || 0) + refund < price) {
    return { ok: false, msg: `ゴールドが足りません（必要 ${price}G）` };
  }
  player.gold = (player.gold || 0) + refund - price;
  player.nextMealId = meal.id;
  player.nextMealPaidPrice = price;
  return { ok: true, meal, refunded: refund, paid: price, changed: Boolean(current) };
}

// 注文を取り消し、全額返金する（出発前のみ。探索開始で消費済みの注文は戻らない）。
export function cancelMealOrder(player) {
  const current = getOrderedMeal(player);
  if (!player || !current) {
    if (player) { player.nextMealId = null; player.nextMealPaidPrice = null; } // 不明なIDの注文は注文なしとして片付ける
    return { ok: false, msg: "注文中の食事はありません" };
  }
  const refund = orderedMealPaidPrice(player);
  player.gold = (player.gold || 0) + refund;
  player.nextMealId = null;
  player.nextMealPaidPrice = null;
  return { ok: true, meal: current, refunded: refund };
}

// 探索開始時に注文を消費して食事IDを返す。課金は注文時に済んでいるため、
// ここでは一切引かない（二重課金防止）。不明なIDは注文なしとして片付ける。
export function consumeOrderedMeal(player) {
  if (!player) return null;
  const meal = getOrderedMeal(player);
  player.nextMealId = null;
  player.nextMealPaidPrice = null;
  return meal ? meal.id : null;
}

// ストーリーダンジョンの進行順と、各マップの踏破判定に使う最終敵。
// 既存セーブは撃破記録から到達済み範囲が解放される（締め出し防止）。
export const STORY_MAP_ORDER = [
  { mapId: "exp_wasteland", finalEnemyId: "mob_carapace_beetle" },
  { mapId: "exp_supply_road", finalEnemyId: "mob_armored_transport" },
  { mapId: "exp_carapace_trench", finalEnemyId: "mob_crimson_carapace" },
  { mapId: "exp_fortress_outer", finalEnemyId: "mob_siege_turret" },
  { mapId: "exp_halphas_citadel", finalEnemyId: "mob_boss_halphas" },
  { mapId: "exp_salt_wharf", finalEnemyId: "mob_cargo_carapace" },
  { mapId: "exp_sunken_ship", finalEnemyId: "mob_drowned_mage" },
  { mapId: "exp_salt_tower", finalEnemyId: "mob_foghorn_warden" },
  { mapId: "exp_fog_breakwater", finalEnemyId: "mob_rust_auto_gun" },
  { mapId: "exp_undersea_engine", finalEnemyId: "mob_boss_forneus" },
  { mapId: "exp_spore_path", finalEnemyId: "mob_mycelium_brute" },
  { mapId: "exp_fallen_village", finalEnemyId: "mob_parasitized_elder" },
  { mapId: "exp_poison_swamp", finalEnemyId: "mob_swamp_ferryman" },
  { mapId: "exp_mycelium_corridor", finalEnemyId: "mob_mycelium_queen" },
  { mapId: "exp_great_tree_heart", finalEnemyId: "mob_boss_buer" },
  { mapId: "exp_caravan_road", finalEnemyId: "mob_dune_warden" },
  { mapId: "exp_buried_canal", finalEnemyId: "mob_canal_keeper" },
  { mapId: "exp_glass_dunes", finalEnemyId: "mob_glass_golem" },
  { mapId: "exp_mirage_market", finalEnemyId: "mob_market_phantom" },
  { mapId: "exp_solar_temple", finalEnemyId: "mob_boss_gaap" },
  { mapId: "exp_frozen_gate", finalEnemyId: "mob_gate_ice_statue" },
  { mapId: "exp_still_market", finalEnemyId: "mob_still_market_master" },
  { mapId: "exp_frozen_library", finalEnemyId: "mob_librarian_golem" },
  { mapId: "exp_palace_corridor", finalEnemyId: "mob_palace_knight" },
  { mapId: "exp_frozen_throne", finalEnemyId: "mob_boss_gremory" },
  { mapId: "exp_lift_tower", finalEnemyId: "mob_lift_warden" },
  { mapId: "exp_wind_deck", finalEnemyId: "mob_deck_captain" },
  { mapId: "exp_engine_wing", finalEnemyId: "mob_engine_guardian" },
  { mapId: "exp_cloud_battery", finalEnemyId: "mob_cloud_cannon" },
  { mapId: "exp_command_dome", finalEnemyId: "mob_boss_andras" },
  { mapId: "exp_pit_village", finalEnemyId: "mob_pit_gatekeeper" },
  { mapId: "exp_mining_rail", finalEnemyId: "mob_rail_driller" },
  { mapId: "exp_lava_ferry", finalEnemyId: "mob_lava_ferryman" },
  { mapId: "exp_deep_altar", finalEnemyId: "mob_soot_priest" },
  { mapId: "exp_earth_core", finalEnemyId: "mob_boss_asmodeus" },
  { mapId: "exp_sleep_corridor", finalEnemyId: "mob_corridor_warden" },
  { mapId: "exp_mirror_hall", finalEnemyId: "mob_mirror_knight" },
  { mapId: "exp_inverted_town", finalEnemyId: "mob_inverted_mayor" },
  { mapId: "exp_dream_theater", finalEnemyId: "mob_theater_director" },
  { mapId: "exp_blank_bedroom", finalEnemyId: "mob_boss_belial" },
  { mapId: "exp_office_plaza", finalEnemyId: "mob_law_enforcer" },
  { mapId: "exp_registry_archive", finalEnemyId: "mob_archive_keeper" },
  { mapId: "exp_peel_workshop", finalEnemyId: "mob_peel_chief" },
  { mapId: "exp_judgment_hall", finalEnemyId: "mob_chief_judge" },
  { mapId: "exp_director_office", finalEnemyId: "mob_boss_bael" },
  { mapId: "exp_name_corridor", finalEnemyId: "mob_corridor_keeper" },
  { mapId: "exp_accumulation_tower", finalEnemyId: "mob_tower_keeper" },
  { mapId: "exp_return_hall", finalEnemyId: "mob_return_priest" },
  { mapId: "exp_throne_stairs", finalEnemyId: "mob_throne_guardian" },
  { mapId: "exp_blank_throne", finalEnemyId: "mob_boss_nameless_king" },
];

export function isMapCleared(mapDef, player) {
  if (!mapDef || !player) return false;
  if ((player.clearedMaps || []).includes(mapDef.id)) return true;
  const entry = STORY_MAP_ORDER.find((s) => s.mapId === mapDef.id);
  if (entry && (player.defeatedEnemies?.[entry.finalEnemyId] || 0) > 0) return true;
  return false;
}

// 旧セーブのマイグレーション補完：各ダンジョン最終戦の敵を撃破済みなら
// clearedMaps へ登録する（[CLEAR]表示と解放判定の実績を揃える）。
export function completeClearedMapsFromDefeated(player) {
  if (!player) return [];
  if (!Array.isArray(player.clearedMaps)) player.clearedMaps = [];
  const added = [];
  for (const entry of STORY_MAP_ORDER) {
    if ((player.defeatedEnemies?.[entry.finalEnemyId] || 0) > 0 && !player.clearedMaps.includes(entry.mapId)) {
      player.clearedMaps.push(entry.mapId);
      added.push(entry.mapId);
    }
  }
  return added;
}

function pickWeighted(list, rng = Math.random) {
  const total = list.reduce((s, it) => s + (it.weight || 1), 0);
  let r = rng() * total;
  for (const it of list) {
    r -= it.weight || 1;
    if (r <= 0) return it;
  }
  return list[list.length - 1];
}

export const COURSE_DEFS = {
  3: { battles: 3, label: "短期偵察", rewardMult: 1.0, opBoost: 0 },
  5: { battles: 5, label: "標準踏破", rewardMult: 1.15, opBoost: 0.06 },
  10: { battles: 10, label: "深部強行", rewardMult: 1.35, opBoost: 0.16 },
};

export function normalizeCourse(course) {
  const n = Number(course);
  return COURSE_DEFS[n] ? n : 3;
}

function cleanStepLabel(label) {
  return String(label || "")
    .replace(/\(BOSS:\s*/g, "（魔将：")
    .replace(/BOSS/g, "魔将")
    .replace(/\(中ボス\)/g, "（中ボス）");
}

// 宝箱の出現抽選：最終戦以外の各戦闘後に抽選し、1探索に最大1個まで差し込む。
// 出現率（少なくとも1個）は 3戦 約21%／5戦 約22%／10戦 約24%。
export const TREASURE_ROLL_RATE = { 3: 0.11, 5: 0.06, 10: 0.03 };

// v1.0.26 宝箱3段階：ランク抽選 金10%／銀25%／木65%。
export const TREASURE_RANK_RATES = [["gold", 10], ["silver", 25], ["wood", 65]];
export const TREASURE_RANK_LABELS = { gold: "黄金の宝箱", silver: "銀の宝箱", wood: "木の宝箱" };
const TREASURE_RANK_DESCS = {
  gold: "幾何学の紋様が刻まれた黄金の宝箱が、瓦礫の陰に静かに鎮座している。",
  silver: "銀の金具で補強された宝箱が、崩れた資材の陰に埋もれている。",
  wood: "古びた木の宝箱が、瓦礫の陰にひっそりと置かれている。",
};

// 旧ステップ互換：golden:true -> gold、false -> silver。rank があれば優先。
// B-27：未知のランク文字列は金箱扱いにせず、最も格の低い木箱へ落とす
// （将来ランク名を増やした際に旧コードが金箱として扱う事故を防ぐ）。
export function normalizeTreasureRank(stepOrRank) {
  if (typeof stepOrRank === "string") {
    return TREASURE_RANK_LABELS[stepOrRank] ? stepOrRank : "wood";
  }
  if (stepOrRank && typeof stepOrRank === "object") {
    if (TREASURE_RANK_LABELS[stepOrRank.rank]) return stepOrRank.rank;
    if (typeof stepOrRank.rank === "string") return "wood";
    return stepOrRank.golden ? "gold" : "silver";
  }
  return stepOrRank ? "gold" : "silver";
}

export function rollTreasureRank(rng = Math.random) {
  return pickWeightedPair(TREASURE_RANK_RATES, rng);
}

// v1.0.26 換金アイテム封入抽選（定数テーブル）。
// 種類（宝箱ランク別）→ 段階（単品45/少量25/束17/袋10/山3、v1.0.28で変更）の2段抽選。
export const VALUABLE_KIND_TABLE = {
  wood: [["copper_coin", 80], ["silver_coin", 20]],
  silver: [["copper_coin", 35], ["silver_coin", 45], ["gold_coin", 18], ["silver_bar", 2]],
  gold: [["silver_coin", 20], ["gold_coin", 40], ["silver_bar", 30], ["gold_bar", 10]],
};
export const VALUABLE_TIER_TABLE = [["single", 45], ["small", 25], ["bundle", 17], ["bag", 10], ["pile", 3]];

export function rollValuable(rank = "wood", rng = Math.random) {
  const kind = pickWeightedPair(VALUABLE_KIND_TABLE[normalizeTreasureRank(rank)] || VALUABLE_KIND_TABLE.wood, rng);
  const tier = pickWeightedPair(VALUABLE_TIER_TABLE, rng);
  return `val_${kind}_${tier}`;
}

// 元マップの戦闘テンプレートから、選択コース分のステップ列を生成する。
// 最終戦は常に従来の中ボス／ボス。10戦コースは5戦目が中間強敵になる。
// 道中は encounters の重み付き抽選で毎回変わり、乱数で宝箱ステップが混ざる。
export function buildExpeditionSteps(mapDef, course = 3, rng = Math.random) {
  const courseDef = COURSE_DEFS[normalizeCourse(course)];
  const totalBattles = courseDef.battles;
  const battleTemplates = (mapDef?.steps || []).filter((st) => st.type === "battle");
  // B-17：戦闘テンプレートが無いマップは例外にせず空ステップを返し、
  // 呼び出し側（createExpedition）で出撃不可として扱う。
  if (battleTemplates.length === 0) return [];
  const finalTemplate = battleTemplates.find((st) => st.isFinal) || battleTemplates[battleTemplates.length - 1];
  const normalTemplates = battleTemplates.filter((st) => st !== finalTemplate);
  const branchTemplate = (mapDef.steps || []).find((st) => st.type === "branch") || {
    label: "休憩地点",
    desc: "進む前に行動を選択できます。",
  };
  const branchAfter =
    totalBattles === 3 ? new Set([1]) : totalBattles === 5 ? new Set([2, 4]) : new Set([3, 6, 9]);

  const steps = [];
  let normalIdx = 0;
  let treasureInserted = false;
  for (let battleNo = 1; battleNo <= totalBattles; battleNo++) {
    const isFinal = battleNo === totalBattles;
    const isMidBoss = totalBattles === 10 && battleNo === 5;
    let template;
    if (isFinal) {
      template = finalTemplate;
    } else if (isMidBoss) {
      // 中間強敵：最終戦を除く中で最も奥の戦闘テンプレートを使う
      template = normalTemplates[normalTemplates.length - 1] || finalTemplate;
    } else {
      template = normalTemplates[normalIdx % Math.max(1, normalTemplates.length)] || finalTemplate;
      normalIdx += 1;
    }
    steps.push({
      ...template,
      label: isMidBoss ? `中間強敵：${cleanStepLabel(template.label)}` : cleanStepLabel(template.label),
      type: "battle",
      battleIndex: battleNo,
      battleTotal: totalBattles,
      isFinal,
      isMidBoss,
      isBossNode: Boolean(isFinal && template.isBossNode),
      encounters: (template.encounters || []).map((e) => ({ ...e })),
    });
    // 宝箱：道中の戦闘勝利後に見つかる想定で、戦闘ステップの直後へ差し込む
    if (!isFinal && !treasureInserted && rng() < (TREASURE_ROLL_RATE[totalBattles] ?? 0.06)) {
      treasureInserted = true;
      const rank = rollTreasureRank(rng);
      steps.push({
        type: "treasure",
        label: TREASURE_RANK_LABELS[rank],
        desc: TREASURE_RANK_DESCS[rank],
        rank,
        golden: rank === "gold",
        opened: false,
        reward: null,
        afterBattle: battleNo,
      });
    }
    if (branchAfter.has(battleNo) && !isFinal) {
      steps.push({
        ...branchTemplate,
        label: cleanStepLabel(branchTemplate.label),
        type: "branch",
        afterBattle: battleNo,
      });
    }
  }
  return steps;
}

// ダンジョン解放判定：ストーリー順に、前のダンジョン踏破で次が解放される。
// ハルファス撃破済み（既存セーブ含む）なら第1幕全域と第2幕入口（2-1）が解放される。
// 踏破済みマップも常に出撃可（既得権を奪わない）。
export function isMapUnlocked(mapDef, player) {
  if (!mapDef || !player) return false;
  const idx = STORY_MAP_ORDER.findIndex((s) => s.mapId === mapDef.id);
  // B-29：ストーリー外マップは解禁条件を明示するまでロック扱いにする
  // （IDのタイプミスや未実装ダンジョンが無条件解禁にならないように）。
  // 将来の追加ダンジョン（迷宮等）はここへ解禁条件を足してから出すこと。
  if (idx < 0) return false;
  if (idx === 0) return true;
  if (idx <= 5 && (player.defeatedEnemies?.mob_boss_halphas || 0) > 0) return true;
  if (idx <= 10 && (player.defeatedEnemies?.mob_boss_forneus || 0) > 0) return true;
  if (idx <= 15 && (player.defeatedEnemies?.mob_boss_buer || 0) > 0) return true;
  if (idx <= 20 && (player.defeatedEnemies?.mob_boss_gaap || 0) > 0) return true;
  if (idx <= 25 && (player.defeatedEnemies?.mob_boss_gremory || 0) > 0) return true;
  if (idx <= 30 && (player.defeatedEnemies?.mob_boss_andras || 0) > 0) return true;
  if (idx <= 35 && (player.defeatedEnemies?.mob_boss_asmodeus || 0) > 0) return true;
  if (idx <= 40 && (player.defeatedEnemies?.mob_boss_belial || 0) > 0) return true;
  if (idx <= 45 && (player.defeatedEnemies?.mob_boss_bael || 0) > 0) return true;
  if ((player.defeatedEnemies?.mob_boss_nameless_king || 0) > 0) return true;
  if (isMapCleared(mapDef, player)) return true;
  const prev = STORY_MAP_ORDER[idx - 1];
  return isMapCleared({ id: prev.mapId }, player);
}

// mealId を明示した場合はそれを使い、注文には触れない（互換用）。
// 通常は mealId=null で、食事処の注文（player.nextMealId）を自動適用して消費する。
export function createExpedition(player, mapId, data, course = 3, mealId = null, rng = Math.random) {
  // B-16/B-17：マップ定義と戦闘テンプレートの確認を、食事消費・ポーチ整理
  // などの副作用より前に行う。不正なマップでは何も消費せず null を返し、
  // 呼び出し側で出撃不可として知らせる。
  const mapDef = data?.byId?.maps?.[mapId];
  if (!player || !mapDef) return null;
  const courseNo = normalizeCourse(course);
  const courseDef = COURSE_DEFS[courseNo];
  const steps = buildExpeditionSteps(mapDef, courseNo, rng);
  if (steps.length === 0) return null;
  // 食事はまず定義だけ確認し、ビルド計算が通ってから消費する。
  const meal = mealId != null ? getMealDef(mealId) : getOrderedMeal(player);
  const build = computePlayerBuild(player, data, { meal });
  // B-05：探索中断（リロード等）時の最小ガード。採取クエスト進捗の開始時控えと
  // 消費する食事の支払い額をセーブへ残し、確定（帰還・全滅）で消す。中断した
  // まま再開した場合は recoverInterruptedExpedition（state.js）が巻き戻す。
  {
    const questProgress = {};
    for (const [qid, entry] of Object.entries(player.quests?.active || {})) {
      if (data?.byId?.quests?.[qid]?.type === "gather") {
        questProgress[qid] = Math.max(0, Math.floor(Number(entry?.progress) || 0));
      }
    }
    player.expeditionGuard = {
      questProgress,
      mealRefundGold: mealId == null && meal ? orderedMealPaidPrice(player) : 0,
    };
  }
  if (mealId == null) consumeOrderedMeal(player);
  sanitizePouch(player);

  return {
    mapId,
    mapName: mapDef.name,
    course: courseNo,
    courseLabel: courseDef.label,
    rewardMult: courseDef.rewardMult,
    courseDropBonus: courseDef.rewardMult - 1,
    courseOpBoost: courseDef.opBoost,
    // 装備ドロップは全マップ撤去（装備は素材で鍛造するサイクルに集中）
    equipDropAllowed: false,
    meal: meal ? { id: meal.id, name: meal.name, effects: { ...meal.effects } } : null,
    goldMult: Number(mapDef.goldMult) || 1,
    expMult: Number(mapDef.expMult) || 1,
    materialDropMult: Number(mapDef.materialDropMult) || 1,
    act: mapDef.act || 1,
    steps,
    stepIdx: 0,
    lastEnemyId: null, // 道中の連続出現を避けるための直近敵ID
    mode: "battle", // battle | branch | treasure | summary_clear | summary_retreat | summary_defeat
    hp: build.stats.maxHp,
    mp: build.stats.maxMp,
    maxHp: build.stats.maxHp,
    maxMp: build.stats.maxMp,
    statuses: {},
    pouch: [...(player.pouch || [])], // consumable IDs remaining in this run
    pendingLoot: {
      gold: 0,
      materials: {}, // { matId: qty }
      consumables: {}, // { consumableId: qty }（宝箱報酬など。帰還で確定）
      equips: [], // equipment instances
    },
    branchResult: null,
    summary: null,
  };
}

// 道中モンスターの重み付き抽選。候補が複数ある場合は直前の敵を除外し、
// 同じ敵ばかり連続しないようにする（最終戦・中ボスは候補1件で固定のまま）。
export function pickStepEnemyId(step, rng = Math.random, prevEnemyId = null) {
  const list = step.encounters || [];
  if (list.length === 0) return null;
  const filtered = prevEnemyId && list.length > 1 ? list.filter((e) => e.enemyId !== prevEnemyId) : list;
  return pickWeighted(filtered.length > 0 ? filtered : list, rng).enemyId;
}

export function addPendingLoot(exp, { gold = 0, materials = [], consumables = [], equip = null }) {
  exp.pendingLoot.gold += gold;
  for (const mid of materials) {
    exp.pendingLoot.materials[mid] = (exp.pendingLoot.materials[mid] || 0) + 1;
  }
  if (!exp.pendingLoot.consumables) exp.pendingLoot.consumables = {};
  for (const cid of consumables) {
    exp.pendingLoot.consumables[cid] = (exp.pendingLoot.consumables[cid] || 0) + 1;
  }
  if (equip) {
    exp.pendingLoot.equips.push(equip);
  }
}

export function getPendingLootCount(exp) {
  if (!exp) return { matTotal: 0, consumableTotal: 0, equipCount: 0, gold: 0 };
  const matTotal = Object.values(exp.pendingLoot.materials).reduce((s, n) => s + n, 0);
  const consumableTotal = Object.values(exp.pendingLoot.consumables || {}).reduce((s, n) => s + n, 0);
  return {
    matTotal,
    consumableTotal,
    equipCount: exp.pendingLoot.equips.length,
    gold: exp.pendingLoot.gold,
  };
}

// --- 宝箱報酬 ---
// 直接ゴールドは排出しない（gold:0固定）。旧TREASURE_GOLD_BASE等の
// 死に定数は v1.0.32 で削除した（B-27/A-06）。
const TREASURE_CONSUMABLES_IRON = [
  ["con_potion", 30], ["con_mana_potion", 25], ["con_antidote", 15],
  ["con_flash_bomb", 12], ["con_armor_acid", 10], ["con_power_dust", 8],
];
const TREASURE_CONSUMABLES_GOLDEN = [
  ["con_potion", 18], ["con_mana_potion", 15], ["con_flash_bomb", 14],
  ["con_armor_acid", 12], ["con_power_dust", 10], ["con_mega_potion", 16], ["con_heavy_breaker", 15],
];

function pickWeightedPair(pairs, rng) {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [id, w] of pairs) {
    r -= w;
    if (r <= 0) return id;
  }
  return pairs[pairs.length - 1][0];
}

// その章の敵ドロップ＋採取プールから、素材・納品品の候補を希少度別に集める。
function chapterItemPools(exp, data) {
  const act = exp.act || data.byId.maps[exp.mapId]?.act || 1;
  const ids = new Set(data.byId.maps[exp.mapId]?.scavengePool || []);
  for (const m of data.maps) {
    if ((m.act || 1) !== act) continue;
    for (const st of m.steps || []) {
      for (const enc of st.encounters || []) {
        for (const d of data.byId.enemies[enc.enemyId]?.drops || []) ids.add(d.itemId);
      }
    }
  }
  const pools = { common: [], rare: [], epic: [] };
  for (const id of ids) {
    const item = data.byId.materials[id];
    if (item && item.kind !== "valuable") pools[item.rarity || "common"]?.push(id);
  }
  return pools;
}

export function rollTreasureReward(exp, data, rankOrGolden = "silver", rng = Math.random) {
  const rank = normalizeTreasureRank(rankOrGolden);
  // v1.0.26 直接ゴールドは排出しない。代わりに換金アイテムを必ず1枠
  // （金箱のみ30%で追加1枠）。素材・消耗品は 金＞銀＞木 の階段。
  const gold = 0;
  const pools = chapterItemPools(exp, data);
  const rarityWeights = {
    wood: [["common", 85], ["rare", 14], ["epic", 1]],
    silver: [["common", 70], ["rare", 25], ["epic", 5]],
    gold: [["common", 30], ["rare", 50], ["epic", 20]],
  }[rank];
  const itemCount = rank === "gold" ? 2 + (rng() < 0.5 ? 1 : 0)
    : rank === "silver" ? 1 + Math.min(2, Math.floor(rng() * 3))
    : 1 + (rng() < 0.5 ? 1 : 0);
  const materials = [];
  for (let i = 0; i < itemCount; i++) {
    let rarity = pickWeightedPair(rarityWeights, rng);
    if (!pools[rarity]?.length) rarity = ["rare", "common", "epic"].find((r) => pools[r]?.length);
    if (!rarity) break;
    // B-18：rng()=1 でも添字が範囲外にならないよう末尾へ丸める。
    const pool = pools[rarity];
    materials.push(pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]);
  }
  const consumables = [];
  if (rank === "gold") {
    consumables.push(pickWeightedPair(TREASURE_CONSUMABLES_GOLDEN, rng));
    if (rng() < 0.5) consumables.push(pickWeightedPair(TREASURE_CONSUMABLES_GOLDEN, rng));
  } else if (rng() < (rank === "silver" ? 0.6 : 0.4)) {
    consumables.push(pickWeightedPair(TREASURE_CONSUMABLES_IRON, rng));
  }
  const valuables = [rollValuable(rank, rng)];
  if (rank === "gold" && rng() < 0.3) valuables.push(rollValuable(rank, rng));
  return { gold, materials, consumables, valuables, rank, golden: rank === "gold" };
}

// 宝箱を開封し、報酬をすべて未確定戦利品バッグへ入れる（帰還・踏破で確定）。
export function openTreasureStep(exp, data, rng = Math.random) {
  const step = exp?.steps?.[exp.stepIdx];
  if (!step || step.type !== "treasure" || step.opened) return null;
  const reward = rollTreasureReward(exp, data, step, rng);
  step.opened = true;
  step.reward = reward;
  addPendingLoot(exp, { gold: reward.gold, materials: [...reward.materials, ...reward.valuables], consumables: reward.consumables });
  return reward;
}

// Branch Node Actions
export function executeBranchScavenge(exp, player, data) {
  // B-06: 分岐は1回だけ。再実行で戦利品・クエスト進捗を二重加算しない。
  if (!exp || exp.branchResult) return;
  const mapDef = data.byId.maps[exp.mapId];
  const pool = mapDef.scavengePool || [];
  const gainedMats = [];
  const rewardMult = exp.rewardMult || 1;
  const count = Math.max(2, Math.round((2 + (Math.random() < 0.45 ? 1 : 0)) * rewardMult));
  for (let i = 0; i < count; i++) {
    if (pool.length > 0) {
      // B-18：乱数境界でも添字が範囲外にならないよう末尾へ丸める。
      gainedMats.push(pool[Math.min(pool.length - 1, Math.floor(Math.random() * pool.length))]);
    }
  }

  // v1.0.26 補助導線：採取のレア枠として4%で換金アイテム（木箱テーブル）1枠。
  if (Math.random() < 0.04) gainedMats.push(rollValuable("wood"));
  // 採取は素材・納品品のみ（装備ドロップは撤去）
  addPendingLoot(exp, { materials: gainedMats });
  // v1.0.25 採取クエストは採取した時点で進捗を加算する（未確定戦利品の
  // 確定・敗北時の減少とは切り離し、指示どおり採取イベントで数える）。
  const questUpdates = data ? recordQuestGather(player, gainedMats, data) : [];
  exp.branchResult = {
    kind: "scavenge",
    gainedMats,
    questUpdates,
    gainedEquip: null,
    text: `崩れた資材から素材・納品品を ${gainedMats.length} 個回収した。`,
  };
}

export function executeBranchCamp(exp, player, data) {
  // B-06: 分岐は1回だけ。再実行で回復を二重適用しない。
  if (!exp || exp.branchResult) return;
  const build = computePlayerBuild(player, data, { meal: exp.meal });
  exp.maxHp = build.stats.maxHp;
  exp.maxMp = build.stats.maxMp;
  const healHp = Math.max(1, Math.round(exp.maxHp * 0.10 * (1 + (build.effects.healMultBonus || 0))));
  const healMp = Math.max(1, Math.round(exp.maxMp * 0.10));
  exp.hp = Math.min(exp.maxHp, exp.hp + healHp);
  exp.mp = Math.min(exp.maxMp, exp.mp + healMp);
  exp.statuses = {};
  exp.branchResult = {
    kind: "camp",
    healHp,
    healMp,
    text: `焚き火で息を整えた。HP +${healHp} / MP +${healMp} 回復し、状態異常を解除した。`,
  };
}

// Confirm all pending loot on safe return or clear
export function finalizeExpeditionSafe(exp, player, mode = "summary_clear", data = null) {
  // B-06: 確定済み（summary系）探索の再確定で clearedMaps 登録や二重確定をしない。
  if (!exp || String(exp.mode || "").startsWith("summary_")) return;
  delete player.expeditionGuard; // B-05：確定した探索は中断扱いにしない
  // 踏破（最終戦まで完走）したら次ダンジョン解放のため記録する
  if (mode === "summary_clear" && !exp.isLabyrinth) {
    if (!Array.isArray(player.clearedMaps)) player.clearedMaps = [];
    if (!player.clearedMaps.includes(exp.mapId)) player.clearedMaps.push(exp.mapId);
  }
  const loot = exp.pendingLoot;
  player.gold += loot.gold;
  for (const [mid, qty] of Object.entries(loot.materials)) {
    player.materials[mid] = (player.materials[mid] || 0) + qty;
  }
  for (const [cid, qty] of Object.entries(loot.consumables || {})) {
    player.consumables[cid] = (player.consumables[cid] || 0) + qty;
  }
  for (const eq of loot.equips) {
    player.inventory.push(eq);
  }
  sanitizePouch(player);
  if (data) recordQuestDeliverGain(player, loot.materials, data);

  exp.mode = mode;
  exp.summary = {
    confirmedGold: loot.gold,
    confirmedMaterials: { ...loot.materials },
    confirmedConsumables: { ...(loot.consumables || {}) },
    confirmedEquips: [...loot.equips],
    lostGold: 0,
    lostMaterials: {},
    lostConsumables: {},
    lostEquips: [],
  };
  exp.pendingLoot = { gold: 0, materials: {}, consumables: {}, equips: [] };
}

// Wipe penalty: forced return to base, lose 50% pending gold & materials, and 50% chance per unconfirmed equip.
// 携帯糧食（defeatKeepRate 0.75）の探索中は減少が25%減になる。
// B-32：保持数は種類ごとに切り捨てる（1個ずつ10種類なら全損、同じ素材10個なら
// 5個残る）。合計個数ベースの按分へ変えると実効が変わるため現行仕様として
// 明記し、変更は要確認に残す。
export function finalizeExpeditionDefeat(exp, player, data = null) {
  // B-06: 確定済み（summary系）探索への敗北確定の二重適用を防ぐ。
  if (!exp || String(exp.mode || "").startsWith("summary_")) return;
  delete player.expeditionGuard; // B-05：確定した探索は中断扱いにしない
  const loot = exp.pendingLoot;
  const keepRate = exp.meal?.effects?.defeatKeepRate ?? 0.5;
  const keptGold = Math.floor(loot.gold * keepRate);
  const lostGold = loot.gold - keptGold;
  player.gold += keptGold;

  const keptMaterials = {};
  const lostMaterials = {};
  for (const [mid, qty] of Object.entries(loot.materials)) {
    const keep = Math.floor(qty * keepRate);
    const lose = qty - keep;
    if (keep > 0) {
      keptMaterials[mid] = keep;
      player.materials[mid] = (player.materials[mid] || 0) + keep;
    }
    if (lose > 0) lostMaterials[mid] = lose;
  }

  if (data) recordQuestDeliverGain(player, keptMaterials, data);
  const keptConsumables = {};
  const lostConsumables = {};
  for (const [cid, qty] of Object.entries(loot.consumables || {})) {
    const keep = Math.floor(qty * keepRate);
    const lose = qty - keep;
    if (keep > 0) {
      keptConsumables[cid] = keep;
      player.consumables[cid] = (player.consumables[cid] || 0) + keep;
    }
    if (lose > 0) lostConsumables[cid] = lose;
  }

  const keptEquips = [];
  const lostEquips = [];
  for (const eq of loot.equips) {
    if (Math.random() < keepRate) {
      keptEquips.push(eq);
      player.inventory.push(eq);
    } else {
      lostEquips.push(eq);
    }
  }
  sanitizePouch(player);

  exp.mode = "summary_defeat";
  exp.summary = {
    confirmedGold: keptGold,
    confirmedMaterials: keptMaterials,
    confirmedConsumables: keptConsumables,
    confirmedEquips: keptEquips,
    lostGold,
    lostMaterials,
    lostConsumables,
    lostEquips,
  };
  exp.pendingLoot = { gold: 0, materials: {}, consumables: {}, equips: [] };
}

// ============================================================================
// v1.1.00 仮想戦闘（クリア後）：古代の記録装置が章ボスの戦闘を再現する。
// 敗北ペナルティなし（ポーチ消費は終了時に復元、食事注文は消費しない）。
// 報酬は金中心。個別再戦は本編同等／強化版（HP200%・攻撃130%）、
// 連続ボスラッシュは強化版11体をHP・MP・ポーチ持ち越しで倒す。
// ============================================================================
export const VIRTUAL_BOSS_IDS = [
  "mob_boss_halphas", "mob_boss_forneus", "mob_boss_buer", "mob_boss_gaap",
  "mob_boss_gremory", "mob_boss_andras", "mob_leon", "mob_boss_asmodeus",
  "mob_boss_belial", "mob_boss_bael", "mob_boss_nameless_king",
];

export function isVirtualUnlocked(player) {
  if (!player) return false;
  const read = new Set(player.readScenarios || []);
  return (player.defeatedEnemies?.mob_boss_nameless_king || 0) > 0
    || read.has("sc_52_king_clear") || read.has("sc_62_post_clear");
}

export function virtualClearKey(enemyId, tier) {
  return `${enemyId}__${tier === "enhanced" ? "enhanced" : "normal"}`;
}

// 強化版の敵定義（HP200%・攻撃/魔力130%。他ステータスは本編同等）。
export function virtualEnemyDef(enemyDef, tier) {
  if (!enemyDef || tier !== "enhanced") return enemyDef;
  return {
    ...enemyDef,
    name: `${enemyDef.name}（強化記録）`,
    stats: {
      ...enemyDef.stats,
      maxHp: Math.round(enemyDef.stats.maxHp * 2),
      atk: Math.round(enemyDef.stats.atk * 1.3),
      mag: Math.round(enemyDef.stats.mag * 1.3),
    },
  };
}

// 1体分の報酬。初回（その相手・その段階で初めて）は素材を多めに、
// 周回は金中心＋素材少量。ラッシュは1体あたり金150%＋完走ボーナス。
export function virtualReward(enemyDef, { tier = "normal", rush = false, first = false, rng = Math.random } = {}) {
  const goldMult = rush ? 1.5 : tier === "enhanced" ? 2 : 1;
  const gold = Math.round((enemyDef?.gold || 0) * goldMult);
  const materials = [];
  const drops = enemyDef?.drops || [];
  if (first) {
    for (const d of drops) {
      const qty = d.firstKillGuaranteed ? (tier === "enhanced" || rush ? 3 : 2) : (tier === "enhanced" || rush ? 2 : 1);
      for (let i = 0; i < qty; i++) materials.push(d.itemId);
    }
  } else {
    const pool = drops.filter((d) => !d.firstKillGuaranteed);
    if (pool.length && rng() < (tier === "enhanced" || rush ? 0.5 : 0.3)) {
      materials.push(pool[Math.floor(rng() * pool.length)].itemId);
    }
  }
  return { gold, materials };
}

export const VIRTUAL_RUSH_CLEAR_BONUS_GOLD = 30000;

// 仮想戦闘セッション（疑似expedition）。mode: "single" | "rush"。
// 食事注文は消費せず、ポーチ・消耗品は開始時点を退避して終了時に復元する。
export function createVirtualExpedition(player, data, { mode = "single", enemyId = null, tier = "normal" } = {}) {
  if (!player || !isVirtualUnlocked(player)) return null;
  const rush = mode === "rush";
  const ids = rush ? VIRTUAL_BOSS_IDS : [enemyId];
  if (!rush && !VIRTUAL_BOSS_IDS.includes(enemyId)) return null;
  const effTier = rush ? "enhanced" : (tier === "enhanced" ? "enhanced" : "normal");
  const build = computePlayerBuild(player, data, {});
  sanitizePouch(player);
  return {
    isVirtual: true,
    virtualMode: rush ? "rush" : "single",
    virtualTier: effTier,
    virtualSnapshot: {
      pouch: [...(player.pouch || [])],
      consumables: JSON.parse(JSON.stringify(player.consumables || {})),
    },
    mapId: "virtual_record",
    mapName: rush ? "仮想戦闘・連続記録（強化版）" : `仮想戦闘・個別記録（${effTier === "enhanced" ? "強化版" : "本編同等"}）`,
    course: ids.length,
    courseLabel: rush ? "連続" : "個別",
    rewardMult: 1, courseDropBonus: 0, courseOpBoost: 0,
    equipDropAllowed: false, meal: null,
    goldMult: 1, expMult: 0, materialDropMult: 1, act: 10,
    steps: ids.map((id) => ({
      type: "battle",
      label: data?.byId?.enemies?.[id]?.name || id,
      isFinal: false, isBossNode: true, isMidBoss: false,
      encounters: [{ enemyId: id, weight: 1 }],
    })),
    stepIdx: 0, lastEnemyId: null, mode: "battle",
    hp: build.stats.maxHp, mp: build.stats.maxMp,
    maxHp: build.stats.maxHp, maxMp: build.stats.maxMp,
    statuses: {}, pouch: [...(player.pouch || [])],
    pendingLoot: { gold: 0, materials: {}, consumables: {}, equips: [] },
    branchResult: null, summary: null, virtualDefeatedCount: 0,
  };
}

// 仮想戦闘の確定。勝敗・撤退によらず報酬は全額確定し、ポーチ消費を復元する。
// ラッシュは到達数（倒した体数）で記録を更新し、完走でボーナス金が付く。
export function finalizeVirtualExpedition(exp, player, mode = "summary_clear", data = null) {
  if (!exp?.isVirtual || String(exp.mode || "").startsWith("summary_")) return;
  const defeated = Math.min(exp.virtualDefeatedCount || 0, VIRTUAL_BOSS_IDS.length);
  if (exp.virtualMode === "rush" && mode === "summary_clear") {
    exp.pendingLoot.gold += VIRTUAL_RUSH_CLEAR_BONUS_GOLD;
  }
  player.virtualRecords = player.virtualRecords || { clears: {}, rushBest: 0, rushClears: 0 };
  if (exp.virtualMode === "rush") {
    player.virtualRecords.rushBest = Math.max(player.virtualRecords.rushBest || 0, defeated);
    if (mode === "summary_clear") player.virtualRecords.rushClears = (player.virtualRecords.rushClears || 0) + 1;
  }
  exp.virtualDefeated = defeated;
  // ポーチ・消耗品を戦闘前へ復元（敗北ペナルティなし・消費なし）
  if (exp.virtualSnapshot) {
    player.pouch = [...exp.virtualSnapshot.pouch];
    player.consumables = JSON.parse(JSON.stringify(exp.virtualSnapshot.consumables));
  }
  const loot = exp.pendingLoot;
  player.gold += loot.gold;
  for (const [mid, qty] of Object.entries(loot.materials)) {
    player.materials[mid] = (player.materials[mid] || 0) + qty;
  }
  sanitizePouch(player);
  if (data) recordQuestDeliverGain(player, loot.materials, data);
  exp.mode = mode;
  exp.summary = {
    confirmedGold: loot.gold,
    confirmedMaterials: { ...loot.materials },
    confirmedConsumables: {},
    confirmedEquips: [],
    lostGold: 0, lostMaterials: {}, lostConsumables: {}, lostEquips: [],
  };
  exp.pendingLoot = { gold: 0, materials: {}, consumables: {}, equips: [] };
}

// ============================================================================
// v1.1.17 v1.2第3段階：古代竜と精霊の迷宮（7戦固定の周回ダンジョン）。
// 通常5戦（敵1〜2体）→ 属性特化ドラゴン・精霊のランダム3体同時1戦 →
// ボス1戦（精霊王／マスタードラゴン）。ボスは入場回数の偶奇で交互に出す
// （初回はマスタードラゴン。敗北・途中帰還でも次回は反対側になるため、
// 両ボスと図鑑が偏らず埋まる）。難易度帯は入場前に5段階から選ぶ。
// 刻印ドロップは戦闘勝利時に battle.js が未鑑定置き場（unidentifiedSigils）
// へ入れ、中身はドロップ時点で確定して隠す。完走時のみ所持へ移して
// 報酬確認→鑑定画面へ回し、途中帰還・敗北では失う（拠点鑑定なし）。
// ============================================================================
export const LABYRINTH_MAP_ID = "labyrinth_ancient";
export const LABYRINTH_BG = {
  normal: "assets/backgrounds/bg_labyrinth_default.webp",
  boss: "assets/backgrounds/bg_labyrinth_boss.webp",
  tab: "assets/backgrounds/bg_labyrinth_tab.webp",
};
// 帯別倍率。経験値は「約25周でLv74→250」目安から逆算した。
// 基準（帯1・完走）の期待経験値は約151万（通常平均1.5体×5戦×9万＋
// 属性特化3体×13万＋ボス45万）。帯を上げられるようになったら上げる前提
// （帯1×3周→Lv101、帯2×8周→Lv171、帯3×13周→Lv252）で計24周になる。
// 金は帯1完走で約6.2万G（通常平均1.5体×5戦×3,500＋属性3体×6,000＋
// ボス18,000）、素材はドロップ率倍率と完走ボーナス個数で段階的に増やす。
// 刻印レア帯比率（sigilWeights）：帯1は正本の通常60／実用30／希少8／特級2。
// 帯が上がるほど上振れるが、特級の伸びは緩やかにした（2→2.5→3→4→6%）。
// 1周の期待個数は通常・属性特化6戦×20%＋ボス平均1.5個＝2.7個で、
// 「約25周でLv250、その頃に特級1個程度」の目安に対し、帯を上げながら
// 25周した時点の特級期待値は約1.7個（相方必須や職に合わない特級も含む）。
// 帯5はLv500到達後の周回帯なので、特級6%まで上げて掘る理由を作る。
// 敵スケーリングはv1.2.00 simで調整した。初期値（帯4 HP3.9倍・攻撃2.05倍／
// 帯5 HP5.5倍・攻撃2.5倍）では対策装備でも帯4勝率0〜18%・帯5ほぼ0%と
// 崖になっていたため、AP総量の伸び（Lv100=406→Lv500=2,566。ただし基礎値と
// 装備分が固定のため実効火力の伸びは約2.6倍）に合わせて帯4・5を緩めた。
export const LABYRINTH_TIERS = [
  { tier: 1, lv: 100, hpMult: 1, atkMult: 1, defMult: 1, spdMult: 1, expMult: 1, goldMult: 1, materialDropMult: 1, clearBonusMats: 2, sigilWeights: { uncommon: 0.60, rare: 0.30, epic: 0.08, mythic: 0.02 } },
  { tier: 2, lv: 200, hpMult: 1.55, atkMult: 1.25, defMult: 1.15, spdMult: 1.06, expMult: 3.2, goldMult: 1.8, materialDropMult: 1.15, clearBonusMats: 3, sigilWeights: { uncommon: 0.555, rare: 0.32, epic: 0.10, mythic: 0.025 } },
  { tier: 3, lv: 300, hpMult: 2.3, atkMult: 1.5, defMult: 1.3, spdMult: 1.12, expMult: 7.5, goldMult: 3.2, materialDropMult: 1.3, clearBonusMats: 4, sigilWeights: { uncommon: 0.51, rare: 0.34, epic: 0.12, mythic: 0.03 } },
  { tier: 4, lv: 400, hpMult: 3.0, atkMult: 1.75, defMult: 1.45, spdMult: 1.2, expMult: 16, goldMult: 5.5, materialDropMult: 1.45, clearBonusMats: 6, sigilWeights: { uncommon: 0.45, rare: 0.36, epic: 0.15, mythic: 0.04 } },
  { tier: 5, lv: 500, hpMult: 3.8, atkMult: 2.0, defMult: 1.6, spdMult: 1.28, expMult: 32, goldMult: 9, materialDropMult: 1.6, clearBonusMats: 8, sigilWeights: { uncommon: 0.36, rare: 0.38, epic: 0.20, mythic: 0.06 } },
];

export function normalizeLabyrinthTier(tier) {
  const n = Math.floor(Number(tier));
  return LABYRINTH_TIERS.some((t) => t.tier === n) ? n : 1;
}

export function labyrinthTierDef(tier) {
  return LABYRINTH_TIERS[normalizeLabyrinthTier(tier) - 1];
}

// 完走時の期待報酬（表示用。敵数の乱れで前後する）。
// 刻印は通常・属性特化6戦×20%＋ボス1〜2個で期待2.7個。
export const LABYRINTH_SIGIL_DROP_RATE = 0.2;
export function labyrinthExpectedReward(tier) {
  const t = labyrinthTierDef(tier);
  return {
    exp: Math.round(1515000 * t.expMult),
    gold: Math.round(62250 * t.goldMult),
    clearBonusMats: t.clearBonusMats,
    sigilExpected: 6 * LABYRINTH_SIGIL_DROP_RATE + 1.5,
    sigilWeights: t.sigilWeights,
  };
}

// 迷宮敵プールは enemies.json の labyrinth フィールドから引く。
export function labyrinthPools(data) {
  const list = (data?.enemies || []).filter((e) => e.labyrinth);
  const byNumber = (a, b) => (a.labyrinth.number || 0) - (b.labyrinth.number || 0);
  const passive = list.filter((e) => e.labyrinth.side === "passive").sort(byNumber);
  const active = list.filter((e) => e.labyrinth.side === "active").sort(byNumber);
  return {
    passive, active,
    normal: list.filter((e) => !e.isBoss && !e.labyrinth.elementSpecial),
    elementSpecial: list.filter((e) => e.labyrinth.elementSpecial),
    bossPassive: passive.find((e) => e.isBoss) || null,
    bossActive: active.find((e) => e.isBoss) || null,
  };
}

// 帯スケーリング済みの敵定義（元データは変えない）。
export function labyrinthEnemyDef(enemyDef, tier) {
  if (!enemyDef) return enemyDef;
  const t = labyrinthTierDef(tier);
  const st = enemyDef.stats || {};
  return {
    ...enemyDef,
    lv: t.lv,
    stats: {
      ...st,
      maxHp: Math.round(st.maxHp * t.hpMult),
      atk: Math.round(st.atk * t.atkMult),
      mag: Math.round(st.mag * t.atkMult),
      def: Math.round(st.def * t.defMult),
      spd: Math.round(st.spd * t.spdMult),
      tec: Math.round(st.tec * t.spdMult),
    },
  };
}

function sampleWithoutReplacement(list, count, rng) {
  const pool = [...list];
  const out = [];
  while (pool.length && out.length < count) {
    const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

const LABYRINTH_BONUS_MATS = [
  "mat_sap_core", "mat_ice_core", "mat_dream_horn", "mat_geothermal_crystal",
  "mat_abyss_iron", "mat_throne_shard", "mat_judgment_ink", "mat_memory_plate",
];

// v1.2.01 迷宮の解放条件：本編クリア（第10章ボス撃破）まで鍵をかける。
// 判定は仮想戦闘の解放（isVirtualUnlocked）と同じ基準に、最終マップ
// 「白紙の玉座」の踏破記録を加えたもの。クリア済みセーブは即解放。
export function isLabyrinthUnlocked(player) {
  if (!player) return false;
  return isVirtualUnlocked(player)
    || (player.clearedMaps || []).includes("exp_blank_throne");
}

export function createLabyrinthExpedition(player, data, { tier = 1, rng = Math.random } = {}) {
  const pools = labyrinthPools(data);
  if (!player || !isLabyrinthUnlocked(player) || pools.normal.length < 10 || pools.elementSpecial.length < 3
      || !pools.bossPassive || !pools.bossActive) return null;
  const t = labyrinthTierDef(tier);
  player.labyrinthRecords = player.labyrinthRecords
    || { runs: 0, clears: 0, clearsByTier: {}, bossClears: { passive: 0, active: 0 }, bestTierCleared: 0 };
  // ボスは入場回数の偶奇で交互（初回＝マスタードラゴン）。
  const bossSide = (player.labyrinthRecords.runs || 0) % 2 === 0 ? "active" : "passive";
  const boss = bossSide === "active" ? pools.bossActive : pools.bossPassive;
  const normals = sampleWithoutReplacement(pools.normal, 10, rng);
  const steps = [];
  let cursor = 0;
  for (let battleNo = 1; battleNo <= 5; battleNo++) {
    const count = rng() < 0.5 ? 1 : 2;
    const foes = normals.slice(cursor, cursor + count);
    cursor += count;
    steps.push({
      type: "battle", label: `迷宮・第${battleNo}戦`, battleIndex: battleNo, battleTotal: 7,
      isFinal: false, isBossNode: false, isMidBoss: false, labyrinthKind: "normal",
      bgImage: LABYRINTH_BG.normal,
      enemyIds: foes.map((e) => e.id),
      encounters: foes.map((e) => ({ enemyId: e.id, weight: 1 })),
    });
  }
  const trio = sampleWithoutReplacement(pools.elementSpecial, 3, rng);
  steps.push({
    type: "battle", label: "迷宮・属性特化の三体", battleIndex: 6, battleTotal: 7,
    isFinal: false, isBossNode: false, isMidBoss: true, labyrinthKind: "element",
    bgImage: LABYRINTH_BG.normal,
    enemyIds: trio.map((e) => e.id),
    encounters: trio.map((e) => ({ enemyId: e.id, weight: 1 })),
  });
  steps.push({
    type: "battle", label: `迷宮の主：${boss.name}`, battleIndex: 7, battleTotal: 7,
    isFinal: true, isBossNode: true, isMidBoss: false, labyrinthKind: "boss",
    bgImage: LABYRINTH_BG.boss,
    enemyIds: [boss.id],
    encounters: [{ enemyId: boss.id, weight: 1 }],
  });
  // 食事は通常探索と同じく注文を消費して適用する（入場前チェックは入れない）。
  const meal = getOrderedMeal(player);
  const build = computePlayerBuild(player, data, { meal });
  player.expeditionGuard = {
    questProgress: {},
    mealRefundGold: meal ? orderedMealPaidPrice(player) : 0,
  };
  consumeOrderedMeal(player);
  sanitizePouch(player);
  player.labyrinthRecords.runs = (player.labyrinthRecords.runs || 0) + 1;
  return {
    isLabyrinth: true,
    labyrinthTier: t.tier,
    labyrinthBossSide: bossSide,
    mapId: LABYRINTH_MAP_ID,
    mapName: "古代竜と精霊の迷宮",
    course: 7,
    courseLabel: `（Lv.${t.lv}帯）`,
    rewardMult: 1, courseDropBonus: 0, courseOpBoost: 0,
    equipDropAllowed: false,
    meal: meal ? { id: meal.id, name: meal.name, effects: { ...meal.effects } } : null,
    // 金は敵定義値×帯倍率がそのまま実額になるよう act=1（章スケール1）にする。
    goldMult: t.goldMult,
    expMult: t.expMult,
    materialDropMult: t.materialDropMult,
    act: 1,
    steps,
    stepIdx: 0,
    lastEnemyId: null,
    mode: "battle",
    hp: build.stats.maxHp,
    mp: build.stats.maxMp,
    maxHp: build.stats.maxHp,
    maxMp: build.stats.maxMp,
    statuses: {},
    pouch: [...(player.pouch || [])],
    pendingLoot: { gold: 0, materials: {}, consumables: {}, equips: [] },
    branchResult: null,
    summary: null,
    // 未鑑定ルーン石の置き場。途中帰還・敗北で持ち帰れない。
    unidentifiedSigils: [],
    labyrinthExpTotal: 0,
  };
}

// 迷宮の確定。完走時のみ完走ボーナス素材と記録更新が付く。
// 未鑑定刻印は完走時だけ所持へ移して報酬確認→鑑定画面へ回す。
// 途中帰還・敗北では未鑑定を持ち帰れず消える（拠点鑑定なし）。
// 途中帰還は戦利品確定、敗北は通常探索と同じく半分喪失。
export function finalizeLabyrinthExpedition(exp, player, mode = "summary_clear", data = null, rng = Math.random) {
  if (!exp?.isLabyrinth || String(exp.mode || "").startsWith("summary_")) return;
  const t = labyrinthTierDef(exp.labyrinthTier);
  const unidentified = Array.isArray(exp.unidentifiedSigils) ? exp.unidentifiedSigils : [];
  const clearBonus = {};
  if (mode === "summary_clear") {
    for (let i = 0; i < t.clearBonusMats; i++) {
      const mid = LABYRINTH_BONUS_MATS[Math.min(LABYRINTH_BONUS_MATS.length - 1, Math.floor(rng() * LABYRINTH_BONUS_MATS.length))];
      clearBonus[mid] = (clearBonus[mid] || 0) + 1;
    }
    addPendingLoot(exp, { materials: Object.entries(clearBonus).flatMap(([mid, qty]) => Array(qty).fill(mid)) });
    player.labyrinthRecords = player.labyrinthRecords
      || { runs: 0, clears: 0, clearsByTier: {}, bossClears: { passive: 0, active: 0 }, bestTierCleared: 0 };
    const rec = player.labyrinthRecords;
    rec.clears = (rec.clears || 0) + 1;
    rec.clearsByTier = rec.clearsByTier || {};
    rec.clearsByTier[t.tier] = (rec.clearsByTier[t.tier] || 0) + 1;
    rec.bossClears = rec.bossClears || { passive: 0, active: 0 };
    rec.bossClears[exp.labyrinthBossSide] = (rec.bossClears[exp.labyrinthBossSide] || 0) + 1;
    rec.bestTierCleared = Math.max(rec.bestTierCleared || 0, t.tier);
  }
  if (mode === "summary_defeat") finalizeExpeditionDefeat(exp, player, data);
  else finalizeExpeditionSafe(exp, player, mode, data);
  // 完走時のみ未鑑定を所持へ移す（所持上限500に数える。ドロップ時点で
  // 上限を見ているため通常は溢れないが、溢れた分は失ったものとして数える）。
  const identifyUids = [];
  let unidentifiedOverflow = 0;
  if (mode === "summary_clear") {
    for (const inst of unidentified) {
      const res = addSigilInstance(player, inst);
      if (res.ok) identifyUids.push(res.inst.uid);
      else unidentifiedOverflow += 1;
    }
  }
  exp.summary.labyrinth = {
    tier: t.tier,
    tierLv: t.lv,
    bossSide: exp.labyrinthBossSide,
    expTotal: exp.labyrinthExpTotal || 0,
    clearBonusMats: clearBonus,
    unidentifiedKept: identifyUids.length,
    unidentifiedLost: mode === "summary_clear" ? unidentifiedOverflow : unidentified.length,
    identifyUids,
    identified: identifyUids.length === 0,
  };
  exp.unidentifiedSigils = [];
}
