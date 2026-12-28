import { ENHANCE_GOLD_COSTS, ENHANCE_MAX, EQUIP_SLOTS, STAT_KEYS, normalizeStartBonus } from "./growth.js";
import { consumableBuyPrice, consumableSellPriceFor, deliverySellPrice, enhanceGoldCost, questRewardGold, reachedChapter } from "./economy.js";

export const STORAGE_KEY = "blank_sigil_act1_slots_v2";
export const SLOT_COUNT = 3;
export const MAX_ACTIVE_QUESTS = 5;
// ポーチ容量＝戦闘に持ち込める消耗品の合計個数（1枠=1個）。
// 1アイテムのスタック上限も容量と同値（pouchStackMax 参照）。
export const MAX_POUCH_CAPACITY = 50;
// 初期容量6枠。セーブには拡張回数 pouchBonusSlots（初期0、拡張ごとに+1）のみを保持し、
// 実容量は getPouchCapacity = min(50, INITIAL_POUCH_CAPACITY + pouchBonusSlots) で算出する。
export const INITIAL_POUCH_CAPACITY = 6;
export const POUCH_BASE_SLOTS = INITIAL_POUCH_CAPACITY; // 互換用エイリアス
// この費用以上（30枠以降のやり込み帯）の拡張は誤タップ防止の確認を挟む。
export const POUCH_EXPANSION_CONFIRM_COST = 10000;
// 互換用エイリアス（旧名で参照する箇所・スモーク向け）
export const POUCH_MAX_SLOTS = MAX_POUCH_CAPACITY;
// ポーチ拡張コスト（v1.0.05）：30枠までは1枠5,000G固定（初期6枠→30枠の累計120,000G）。
export const POUCH_UPGRADE_COST_UNDER_30 = 5000;

// 現在容量 currentCap から +1枠 へ拡張する費用（G）。最大到達時は null。
// 30枠までは5,000G固定、30〜39枠は1枠10,000G、40〜49枠は1枠20,000G。
export function getPouchUpgradeCost(currentCap) {
  const cap = Math.floor(Number(currentCap));
  if (!Number.isFinite(cap) || cap >= MAX_POUCH_CAPACITY) return null;
  if (cap < 30) {
    return POUCH_UPGRADE_COST_UNDER_30;
  }
  const tier = Math.floor((cap - 30) / 10);
  return 10000 + tier * 10000;
}

// バルドの設計図（Tier2レシピ解禁）の購入価格
export const BLUEPRINT_PRICE = 500;

// pouchBonusSlots の正規化。未定義（既存セーブ）は旧 pouchCapacity から
// bonus = max(0, 旧容量-6) として容量を失わせず移行し、旧キーも無ければ0。
export function normalizePouchBonusSlots(player) {
  const bonus = Math.floor(Number(player?.pouchBonusSlots));
  if (Number.isFinite(bonus) && bonus >= 0) {
    return Math.min(MAX_POUCH_CAPACITY - INITIAL_POUCH_CAPACITY, bonus);
  }
  const legacyCap = Math.floor(Number(player?.pouchCapacity));
  if (Number.isFinite(legacyCap)) {
    return Math.max(0, Math.min(MAX_POUCH_CAPACITY, legacyCap) - INITIAL_POUCH_CAPACITY);
  }
  return 0;
}

export function getPouchCapacity(player) {
  return Math.min(MAX_POUCH_CAPACITY, INITIAL_POUCH_CAPACITY + normalizePouchBonusSlots(player));
}

// 費用が確認閾値以上か（道具屋UIの誤タップ防止確認の要否判定）。
export function pouchExpansionNeedsConfirm(cost) {
  return cost !== null && cost !== undefined && Number(cost) >= POUCH_EXPANSION_CONFIRM_COST;
}

export function generateUid(prefix = "eq") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Individual equipment instance factory
export function createEquipmentInstance(baseEq, opts = {}) {
  return {
    uid: generateUid("eq"),
    baseId: baseEq.id,
    name: opts.name || baseEq.name,
    slot: baseEq.slot === "armor" ? "body" : baseEq.slot,
    rarity: opts.rarity || (baseEq.tier >= 3 ? "epic" : baseEq.tier >= 2 ? "rare" : "common"),
    plus: opts.plus || 0,
    bonusStats: opts.bonusStats ? { ...opts.bonusStats } : {},
    traits: opts.traits ? opts.traits.map((t) => ({ ...t })) : [],
    locked: Boolean(opts.locked),
    source: opts.source || "craft",
    createdAt: Date.now(),
  };
}

// Random-rolled drop equipment (Act 1 hack-and-slash drops & scavenges)
export function createRandomDropEquipment(baseEq, tierBoost = 0, rng = Math.random) {
  const opPools = {
    weapon: [
      { type: "defPen", value: 0.08, label: "特性：防御貫通+8%", short: "貫通+8%" },
      { type: "armorBreakBonus", value: 1, label: "特性：装甲削り+1", short: "破甲+1" },
      { type: "breakDmgBonus", value: 0.12, label: "特性：解体中与ダメ+12%", short: "解体+12%" },
      { type: "critBonus", value: 0.06, label: "特性：会心率+6%", short: "会心+6%" },
      { type: "magicDelay", value: 10, label: "特性：魔法ヒット時遅延+10", short: "魔遅延" },
    ],
    armor: [
      { type: "heavyMitFlat", value: 0.10, label: "特性：耐爆(強撃軽減)+10%", short: "耐爆+10%" },
      { type: "physMitFlat", value: 0.05, label: "特性：物理軽減+5%", short: "物軽+5%" },
      { type: "parryArmorBreak", value: 1, label: "特性：パリィ追加破甲+1", short: "盾破甲" },
      { type: "mpRegenBonus", value: 2, label: "特性：行動MP回復+2", short: "MP+2" },
    ],
    accessory: [
      { type: "dropRateMult", value: 0.12, label: "特性：ドロップ率+12%", short: "泥+12%" },
      { type: "heavyMitFlat", value: 0.10, label: "特性：耐爆+10%", short: "耐爆+10%" },
      { type: "triggerBonus", value: 0.06, label: "特性：トリガー率+6%", short: "反応+6%" },
      { type: "breakDmgBonus", value: 0.12, label: "特性：解体中与ダメ+12%", short: "解体+12%" },
    ],
  };

  const roll = rng() + tierBoost * 0.15;
  const plus = roll > 0.85 ? 2 : 1;
  const rarity = plus >= 2 ? "epic" : "rare";
  const bonusStats = {};
  const scale = plus >= 2 ? 0.28 : 0.16;

  for (const [k, v] of Object.entries(baseEq.stats || {})) {
    if (v > 0) bonusStats[k] = Math.max(1, Math.round(v * scale * (0.7 + rng() * 0.6)));
  }

  const poolKey = baseEq.slot === "weapon" ? "weapon" : baseEq.slot === "accessory" ? "accessory" : "armor";
  const pool = opPools[poolKey];
  const chosenOp = { ...pool[Math.floor(rng() * pool.length)] };
  const traits = [chosenOp];
  if (plus >= 2 && rng() < Math.min(0.85, 0.5 + tierBoost)) {
    const second = { ...pool[Math.floor(rng() * pool.length)] };
    if (second.type !== chosenOp.type) traits.push(second);
  }

  return createEquipmentInstance(baseEq, {
    name: `[${chosenOp.short}] ${baseEq.name}+${plus}`,
    rarity,
    plus,
    bonusStats,
    traits,
    source: "drop",
  });
}

// v1.0.24 図鑑収集記録（敵=撃破、アイテム/装備/素材=取得）。
// 取得箇所が多いため、現在所持・撃破済みからの自動同期で漏れを防ぐ。
export function normalizeCodexSeen(raw) {
  const out = { enemies: [], consumables: [], equipments: [], materials: [] };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(out)) {
      if (Array.isArray(raw[k])) out[k] = [...new Set(raw[k].filter((id) => typeof id === "string" && id))];
    }
  }
  return out;
}

export function syncCodexSeen(p) {
  if (!p || typeof p !== "object") return p;
  p.codexSeen = normalizeCodexSeen(p.codexSeen);
  const add = (key, ids) => {
    const set = new Set(p.codexSeen[key]);
    for (const id of ids) if (id) set.add(id);
    p.codexSeen[key] = [...set];
  };
  add("enemies", Object.entries(p.defeatedEnemies || {}).filter(([, n]) => n > 0).map(([id]) => id));
  add("consumables", Object.entries(p.consumables || {}).filter(([, n]) => n > 0).map(([id]) => id));
  add("consumables", p.pouch || []);
  add("materials", Object.entries(p.materials || {}).filter(([, n]) => n > 0).map(([id]) => id));
  add("equipments", (p.inventory || []).map((it) => it?.baseId));
  return p;
}

// Save migration: ensures old saves (3-slot equips.armor) migrate cleanly to 5-slot equips.body & pouch
export function migratePlayerSave(raw) {
  if (!raw || typeof raw !== "object") return raw;
  const p = { ...raw };

  // Migrate 3-slot equips -> 5-slot equips
  const oldEquips = p.equips || {};
  p.equips = {
    weapon: oldEquips.weapon || null,
    head: oldEquips.head || null,
    body: oldEquips.body || oldEquips.armor || null,
    legs: oldEquips.legs || null,
    accessory: oldEquips.accessory || null,
  };

  // Migrate inventory item slots ("armor" -> "body")
  p.inventory = (p.inventory || []).map((it) => ({
    ...it,
    slot: it.slot === "armor" ? "body" : it.slot,
  }));

  // ポーチ枠：初期6枠＋pouchBonusSlots（拡張回数）で最大50枠まで段階拡張していく。
  // 既存セーブ（pouchBonusSlots未定義）は旧pouchCapacityから移行し容量を失わせない
  // （旧5枠→6枠、旧拡張済み容量は維持）。移行後は旧キーを参照しない。
  p.pouchBonusSlots = normalizePouchBonusSlots(p);
  delete p.pouchCapacity;
  if (!Array.isArray(p.pouch)) {
    p.pouch = ["con_potion", "con_potion", "con_flash_bomb"];
  }
  p.pouch = p.pouch.slice(0, MAX_POUCH_CAPACITY);
  // 容量より多く入っている不整合セーブは、アイテムを失わせず容量側を広げて受ける。
  if (p.pouch.length > getPouchCapacity(p)) {
    p.pouchBonusSlots = Math.min(
      MAX_POUCH_CAPACITY - INITIAL_POUCH_CAPACITY,
      p.pouch.length - INITIAL_POUCH_CAPACITY
    );
  }
  // 設計図（Tier2レシピ）：既存セーブは解禁済み扱い。新規キャラは未解禁で開始する
  // （createNewPlayer が明示的に false を入れるので、未定義のときだけ true にする）。
  if (typeof p.blueprintUnlocked !== "boolean") p.blueprintUnlocked = true;
  // 踏破済みダンジョンID。旧セーブは空配列で初期化し、撃破記録からの
  // 自動補完は expedition.js の completeClearedMapsFromDefeated が担う
  // （STORY_MAP_ORDER を持つ側で補完するため、ここでは形だけ整える）。
  p.clearedMaps = Array.isArray(p.clearedMaps)
    ? [...new Set(p.clearedMaps.filter((id) => typeof id === "string" && id))]
    : [];
  // 装備マイセット5枠。旧セーブは空スロット5枠で初期化する。
  p.equipPresets = normalizeEquipPresets(p.equipPresets);
  // 食事処の注文（次回探索で自動適用）：旧セーブは注文なし扱い。
  // 献立IDの妥当性は expedition.js 側で判定する（不明IDは注文なしとして片付けられる）。
  if (typeof p.nextMealId !== "string" || !p.nextMealId) p.nextMealId = null;
  // 食事の支払い済み額（価格スケール導入前セーブは未定義→定義値で返金する）
  if (p.nextMealPaidPrice == null || !Number.isFinite(Number(p.nextMealPaidPrice)) || Number(p.nextMealPaidPrice) < 0) p.nextMealPaidPrice = null;
  else p.nextMealPaidPrice = Math.round(Number(p.nextMealPaidPrice));
  if (!p.nextMealId) p.nextMealPaidPrice = null;

  if (!p.consumables) p.consumables = { con_potion: 3, con_flash_bomb: 1 };
  // 一括補充の目標ポーチ構成。既存セーブ（未定義）はロード時点のポーチ内容を
  // そのまま初期目標として自動生成する（所持品は一切動かさない）。
  p.pouchPreset = normalizePouchPreset(p.pouchPreset, p.pouch);
  if (!p.materials) p.materials = {};
  if (!p.quests || typeof p.quests !== "object") p.quests = { active: {}, completed: {} };
  if (!p.quests.active || typeof p.quests.active !== "object") p.quests.active = {};
  if (!p.quests.completed || typeof p.quests.completed !== "object") p.quests.completed = {};
  if (!p.flags) p.flags = {};
  if (!Array.isArray(p.readScenarios)) p.readScenarios = [];
  if (!Array.isArray(p.visitedMaps)) p.visitedMaps = [];
  if (!p.defeatedEnemies) p.defeatedEnemies = {};
  // v1.0.24 図鑑の収集記録。旧セーブは撃破済み・現在所持から初期化する。
  p.codexSeen = normalizeCodexSeen(p.codexSeen);
  syncCodexSeen(p);
  // ストーリーB'案で追加した新規シーン3本の遅延発火防止：
  // すでに通過済みの章に属する新規シーンは、ロード時に既読化して
  // 再進入で突然流れないようにする（回想／シナリオ履歴からは閲覧可能）。
  {
    const read = new Set(p.readScenarios);
    const defeated = p.defeatedEnemies || {};
    const visited = new Set(p.visitedMaps || []);
    const cleared = new Set(p.clearedMaps || []);
    const passed = (bossId, laterSceneIds, laterMapIds) =>
      (defeated[bossId] || 0) > 0 ||
      laterSceneIds.some((id) => read.has(id)) ||
      laterMapIds.some((id) => visited.has(id) || cleared.has(id));
    // 6章ボス撃破済み（または7章以降進入済み）
    if (passed("mob_boss_andras", ["sc_29_andras_clear", "sc_32_act7_intro"], ["exp_pit_village"])) {
      read.add("ch6_deep_record");
    }
    // 9章ボス撃破済み（または10章進入済み）
    if (passed("mob_boss_bael", ["sc_46_bael_clear", "sc_48_act10_intro"], ["exp_name_corridor"])) {
      read.add("ch9_voice_cutoff");
    }
    // 10章ボス撃破済み（またはクリア済み）
    if (passed("mob_boss_nameless_king", ["sc_52_king_clear", "sc_62_post_clear"], [])) {
      read.add("ch10_asmodai_voice");
    }
    p.readScenarios = [...read];
  }
  if (!p.settings || typeof p.settings !== "object") p.settings = {};
  if (![3, 5, 10].includes(Number(p.settings.expeditionCourse))) p.settings.expeditionCourse = 3;
  // AUTO廃止に伴い旧設定は破棄する（旧版で読み直しても既定値に戻るだけ）
  delete p.settings.autoBranchPolicy;
  // 戦闘速度は 1 / 2 / 3。旧値 "normal" / "fast" は 1 / 2 へ移行する
  if (p.settings.battleSpeed === "fast") p.settings.battleSpeed = 2;
  else if (![1, 2, 3].includes(Number(p.settings.battleSpeed))) p.settings.battleSpeed = 1;
  else p.settings.battleSpeed = Number(p.settings.battleSpeed);
  if (!["dark", "light"].includes(p.settings.theme)) p.settings.theme = "dark";
  // 1x時ジャストパリィ（PS防御）：既定ON。旧セーブは未定義→ONで補完する
  if (typeof p.settings.justParry !== "boolean") p.settings.justParry = true;
  p.version = 2;
  return p;
}

export function normalizePlayerName(name) {
  const trimmed = String(name ?? "").trim().slice(0, 16);
  return trimmed || "白紙";
}

export function renamePlayer(player, name) {
  if (!player) return "白紙";
  player.name = normalizePlayerName(name);
  return player.name;
}

export function createNewPlayer({ name, mainJobId, subLineIds, bonusStartStats }, data) {
  const safeName = normalizePlayerName(name);
  // 初期ボーナス5pt（未振り分はおすすめ配分で自動補完）は初期allocApとして保存し、
  // 育成画面のAP総量（initAp=5）と二重計上にならないようにする。
  const bonus = normalizeStartBonus(bonusStartStats, mainJobId, { fillToFull: true });
  const allocAp = { ...bonus };
  // 初期SP12をメイン職業へ自動投資し、初期アクティブ習得済み・自由SP0で開始する
  const lineSp = { [mainJobId]: 12 };
  for (const sid of subLineIds) lineSp[sid] = 0;

  const inventory = [];
  const equips = Object.fromEntries(EQUIP_SLOTS.map((s) => [s, null]));
  const starterWeaponDef = data?.byId?.equipments?.eq_w_rusty_knife;
  const starterBodyDef = data?.byId?.equipments?.eq_b_work_coat;
  if (starterWeaponDef) {
    const wInst = createEquipmentInstance(starterWeaponDef, { rarity: "common", source: "starter" });
    inventory.push(wInst);
    equips.weapon = wInst.uid;
  }
  if (starterBodyDef) {
    const bInst = createEquipmentInstance(starterBodyDef, { rarity: "common", source: "starter" });
    inventory.push(bInst);
    equips.body = bInst.uid;
  }

  return migratePlayerSave({
    version: 2,
    name: safeName,
    lv: 1,
    exp: 0,
    gold: 120,
    bonusSp: 0,
    mainJobId,
    subLineIds: [...subLineIds],
    allocAp,
    bonusStartStats: { ...bonus },
    lineSp,
    inventory,
    equips,
    materials: { mat_scrap_iron: 2 },
    consumables: {
      con_potion: 4,
      con_mana_potion: 2,
      con_flash_bomb: 2,
    },
    pouchBonusSlots: 0,
    blueprintUnlocked: false,
    clearedMaps: [],
    equipPresets: normalizeEquipPresets(null),
    nextMealId: null,
    pouch: ["con_potion", "con_potion", "con_flash_bomb"],
    pouchPreset: { con_potion: 2, con_flash_bomb: 1 },
    quests: {
      active: {
        q_01_hound_clean: { progress: 0, acceptedAt: Date.now() },
      },
      completed: {},
    },
    flags: {},
    readScenarios: [],
    visitedMaps: [],
    defeatedEnemies: {},
    updatedAt: Date.now(),
  });
}

// localStorage が使えない環境（file:// の一部ブラウザ、プライベートモード等）でも
// セーブ失敗でゲームが止まらないよう、メモリ上のフォールバックを持つ。
// セーブ形式・キー自体は従来どおり。
let memorySlots = null;

export function loadAllSlots() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return memorySlots ?? [null, null, null];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return memorySlots ?? [null, null, null];
    return [0, 1, 2].map((i) => (parsed[i] ? migratePlayerSave(parsed[i]) : null));
  } catch {
    return memorySlots ?? [null, null, null];
  }
}

function persistSlots(slots) {
  memorySlots = slots;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  } catch {
    /* 保存できない環境ではメモリ上のスロットで続行する */
  }
}

export function saveSlot(slotIdx, player) {
  syncCodexSeen(player); // v1.0.24 図鑑収集記録を保存時に同期
  const slots = loadAllSlots();
  player.updatedAt = Date.now();
  slots[slotIdx] = player;
  persistSlots(slots);
}

export function deleteSlot(slotIdx) {
  const slots = loadAllSlots();
  slots[slotIdx] = null;
  persistSlots(slots);
}

export function exportPlayerCode(player) {
  const json = JSON.stringify(player);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function importPlayerCode(code) {
  const trimmed = (code || "").trim();
  if (!trimmed) throw new Error("データが空です");
  let parsed;
  if (trimmed.startsWith("{")) {
    parsed = JSON.parse(trimmed);
  } else {
    const bin = atob(trimmed);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  }
  if (!parsed || !parsed.mainJobId || !Array.isArray(parsed.subLineIds)) {
    throw new Error("セーブデータの形式が不正です");
  }
  return migratePlayerSave(parsed);
}

// --- 装備マイセット（全身5部位を5枠まで保存して一括切替） ---
export const EQUIP_PRESET_COUNT = 5;
export const EQUIP_PRESET_NAME_MAX = 12;

export function createEmptyEquipPreset(index) {
  return {
    name: `マイセット${index + 1}`,
    equips: Object.fromEntries(EQUIP_SLOTS.map((s) => [s, null])),
    saved: false,
  };
}

export function normalizeEquipPresets(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return Array.from({ length: EQUIP_PRESET_COUNT }, (_, i) => {
    const src = list[i] && typeof list[i] === "object" ? list[i] : null;
    const base = createEmptyEquipPreset(i);
    if (!src) return base;
    const name = String(src.name ?? "").trim().slice(0, EQUIP_PRESET_NAME_MAX);
    const equips = { ...base.equips };
    for (const slot of EQUIP_SLOTS) {
      const uid = src.equips?.[slot];
      equips[slot] = typeof uid === "string" && uid ? uid : null;
    }
    return {
      name: name || base.name,
      equips,
      // 旧形式（saved未定義）でも装備uidが入っていれば保存済みとみなす
      saved: typeof src.saved === "boolean" ? src.saved : Object.values(equips).some(Boolean),
    };
  });
}

function presetAt(player, index) {
  if (!player) return null;
  if (!Array.isArray(player.equipPresets) || player.equipPresets.length !== EQUIP_PRESET_COUNT) {
    player.equipPresets = normalizeEquipPresets(player.equipPresets);
  }
  const i = Math.floor(Number(index));
  return i >= 0 && i < EQUIP_PRESET_COUNT ? player.equipPresets[i] : null;
}

// 現在装着中の5部位を枠へ記録する（名前は保持）。
export function saveEquipPreset(player, index) {
  const preset = presetAt(player, index);
  if (!preset) return { ok: false, msg: "マイセット枠が見つかりません" };
  for (const slot of EQUIP_SLOTS) preset.equips[slot] = player.equips?.[slot] || null;
  preset.saved = true;
  return { ok: true, preset };
}

// 枠の5部位を一括装着する。売却等で消えた装備はその部位だけスキップし
// （現在の装備を維持）、skipped に部位キーを返す。空きで保存した部位は外す。
export function applyEquipPreset(player, index) {
  const preset = presetAt(player, index);
  if (!preset) return { ok: false, msg: "マイセット枠が見つかりません", applied: [], skipped: [] };
  if (!preset.saved) return { ok: false, msg: "この枠はまだ保存されていません", applied: [], skipped: [] };
  const invByUid = Object.fromEntries((player.inventory || []).map((it) => [it.uid, it]));
  const applied = [];
  const skipped = [];
  for (const slot of EQUIP_SLOTS) {
    const uid = preset.equips[slot];
    if (!uid) {
      player.equips[slot] = null;
      applied.push(slot);
      continue;
    }
    const inst = invByUid[uid];
    const instSlot = inst ? (inst.slot === "armor" ? "body" : inst.slot) : null;
    if (!inst || instSlot !== slot) {
      skipped.push(slot);
      continue;
    }
    player.equips[slot] = uid;
    applied.push(slot);
  }
  return { ok: true, preset, applied, skipped };
}

export function renameEquipPreset(player, index, name) {
  const preset = presetAt(player, index);
  if (!preset) return { ok: false, msg: "マイセット枠が見つかりません" };
  const trimmed = String(name ?? "").trim().slice(0, EQUIP_PRESET_NAME_MAX);
  preset.name = trimmed || `マイセット${Math.floor(Number(index)) + 1}`;
  return { ok: true, preset };
}

export function clearEquipPreset(player, index) {
  const preset = presetAt(player, index);
  if (!preset) return { ok: false, msg: "マイセット枠が見つかりません" };
  const i = Math.floor(Number(index));
  player.equipPresets[i] = createEmptyEquipPreset(i);
  return { ok: true, preset: player.equipPresets[i] };
}

// --- Pouch Helpers (Town Prep -> Expedition Loadout) ---
export function countInPouch(player, itemId) {
  return (player.pouch || []).filter((id) => id === itemId).length;
}

export function addItemToPouch(player, itemId) {
  if ((player.pouch || []).length >= getPouchCapacity(player)) return false;
  const owned = player.consumables[itemId] || 0;
  if (countInPouch(player, itemId) >= owned) return false;
  player.pouch.push(itemId);
  return true;
}

export function removePouchSlot(player, index) {
  if (index < 0 || index >= (player.pouch || []).length) return;
  player.pouch.splice(index, 1);
}

// Sync pouch against owned stock (if player ran out of stock after expedition)
export function sanitizePouch(player) {
  const used = {};
  const kept = [];
  for (const id of player.pouch || []) {
    const owned = player.consumables[id] || 0;
    const count = used[id] || 0;
    if (count < owned && kept.length < getPouchCapacity(player)) {
      used[id] = count + 1;
      kept.push(id);
    }
  }
  player.pouch = kept;
}

// --- ポーチ＆ボックス / 道具屋 ---
// 所持品構造（現行維持）：
//   player.consumables = 消耗品の合計所持数（ポーチ分＋ボックス分）
//   player.pouch       = 戦闘持ち込み枠に入っているアイテムIDの配列（1枠=1個）
//   ボックス在庫       = consumables - ポーチ内個数（派生値。別キーで持たない）
// そのため出し入れは pouch 配列の増減だけで完結し、在庫の二重管理は起きない。
// 1アイテムのスタック上限はポーチ枠数そのもの（枠を全部同じ品で埋めるのが上限）。

export function pouchStackMax(player) {
  return getPouchCapacity(player);
}

export function boxCount(player, itemId) {
  return Math.max(0, (player.consumables?.[itemId] || 0) - countInPouch(player, itemId));
}

// 目標構成は Record<itemId, qty>。不正値は捨て、qtyは枠上限で丸める。
// raw が未定義（既存セーブ）なら現在のポーチ内容から生成する。
export function normalizePouchPreset(raw, pouch) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    const preset = {};
    for (const id of pouch || []) {
      if (typeof id === "string" && id) preset[id] = (preset[id] || 0) + 1;
    }
    return preset;
  }
  const preset = {};
  for (const [id, qty] of Object.entries(raw)) {
    const n = Math.floor(Number(qty));
    if (typeof id === "string" && id && n > 0) preset[id] = Math.min(n, MAX_POUCH_CAPACITY);
  }
  return preset;
}

// 現在のポーチ構成を目標構成として記憶する（手動編成・通常出撃開始時に呼ぶ）。
export function syncPouchPreset(player) {
  player.pouchPreset = normalizePouchPreset(null, player.pouch);
  return player.pouchPreset;
}

// ボックス→ポーチ移動。枠上限・ボックス在庫の範囲で最大 qty 個まで。
// 持ち込み上限のある消耗品（v1.0.07新規品。data/consumables.json の pouchLimit と一致させる）
export const POUCH_ITEM_LIMITS = {
  con_regen_salve: 5, con_ward_amulet: 3, con_haste_oil: 5, con_dual_elixir: 3,
  con_scavenge_oil: 3, con_blind_smoke: 3, con_guard_powder: 3,
};
export function pouchItemLimit(itemId) { return POUCH_ITEM_LIMITS[itemId] || Infinity; }

export function moveToPouch(player, itemId, qty = 1) {
  const want = Math.max(0, Math.floor(Number(qty)) || 0);
  const freeSlots = getPouchCapacity(player) - (player.pouch || []).length;
  const limitRoom = Math.max(0, pouchItemLimit(itemId) - countInPouch(player, itemId));
  const moved = Math.max(0, Math.min(want, freeSlots, boxCount(player, itemId), limitRoom));
  for (let i = 0; i < moved; i++) player.pouch.push(itemId);
  return moved;
}

// ポーチ→ボックス返却（pouch配列から取り除くだけ。合計所持数は不変）。
export function moveFromPouch(player, itemId, qty = 1) {
  let want = Math.max(0, Math.floor(Number(qty)) || 0);
  let moved = 0;
  for (let i = (player.pouch || []).length - 1; i >= 0 && want > 0; i--) {
    if (player.pouch[i] === itemId) {
      player.pouch.splice(i, 1);
      moved++;
      want--;
    }
  }
  return moved;
}

// 全戻し。目標構成は更新しない（直後の一括補充で元の構成へ戻せるように）。
export function clearPouch(player) {
  const n = (player.pouch || []).length;
  player.pouch = [];
  return n;
}

// 一括補充：目標構成の不足分をボックス在庫から移動する。
// 戻り値 { added: {id:qty}, shortages: [id...], alreadyFull, noTarget }
export function restockPouchFromPreset(player) {
  const preset = normalizePouchPreset(player.pouchPreset, player.pouch);
  player.pouchPreset = preset;
  const targetIds = Object.keys(preset);
  if (targetIds.length === 0) {
    // 目標が空：現在ポーチに入っている品をスタック上限（枠上限）まで補充する。
    // ポーチも空なら補充対象なし。
    const currentIds = [...new Set(player.pouch || [])];
    if (currentIds.length === 0) return { added: {}, shortages: [], alreadyFull: false, noTarget: true };
    const added = {};
    const shortages = [];
    for (const id of currentIds) {
      const want = pouchStackMax(player) - countInPouch(player, id);
      if (want <= 0) continue;
      const moved = moveToPouch(player, id, want);
      if (moved > 0) added[id] = moved;
      if (moved < want && boxCount(player, id) <= 0) shortages.push(id);
    }
    return { added, shortages, alreadyFull: Object.keys(added).length === 0 && shortages.length === 0, noTarget: false };
  }
  const added = {};
  const shortages = [];
  let anyShort = false;
  for (const id of targetIds) {
    const target = Math.min(preset[id], pouchStackMax(player));
    const short = target - countInPouch(player, id);
    if (short <= 0) continue;
    anyShort = true;
    const moved = moveToPouch(player, id, short);
    if (moved > 0) added[id] = moved;
    if (moved < short) shortages.push(id);
  }
  return { added, shortages, alreadyFull: !anyShort, noTarget: false };
}

// 道具屋・買う：購入品は常にボックスへ格納（合計所持数だけ増える）。
// 1回あたり上限99個、所持金で買える範囲に丸める。
export const SHOP_BUY_MAX = 99;
export function buyConsumable(player, itemId, qty, data) {
  const item = data.byId.consumables[itemId];
  if (!item) return { ok: false, msg: "商品が見つかりません" };
  if ((item.unlockChapter || 1) > reachedChapter(player)) {
    return { ok: false, msg: `${item.unlockChapter}章到達で解禁されます` };
  }
  const want = Math.min(Math.max(0, Math.floor(Number(qty)) || 0), SHOP_BUY_MAX);
  const unitPrice = consumableBuyPrice(item, player);
  const affordable = Math.floor(player.gold / unitPrice);
  const bought = Math.min(want, affordable);
  if (bought <= 0) return { ok: false, msg: "ゴールドが足りません" };
  player.gold -= unitPrice * bought;
  player.consumables[itemId] = (player.consumables[itemId] || 0) + bought;
  return { ok: true, qty: bought, cost: unitPrice * bought, item };
}

// 消耗品の売価：到達章スケール後の買値の半額（切り捨て）。
export function consumableSellPrice(item, player = null) {
  return consumableSellPriceFor(item, player);
}

// 道具屋・売る（消耗品）：売却対象はボックス在庫のみ。
// ポーチに入っている分は構造上売れない（誤売却防止）。
export function sellConsumable(player, itemId, qty, data) {
  const item = data.byId.consumables[itemId];
  if (!item) return { ok: false, msg: "アイテムが見つかりません" };
  const sellQty = Math.min(Math.max(0, Math.floor(Number(qty)) || 0), boxCount(player, itemId));
  if (sellQty <= 0) return { ok: false, msg: "ボックスに在庫がありません（ポーチ分は売却できません）" };
  player.consumables[itemId] -= sellQty;
  const gained = consumableSellPrice(item, player) * sellQty;
  player.gold += gained;
  return { ok: true, qty: sellQty, gold: gained, item };
}

// 道具屋・売る（余剰装備）：装備中・ロック中は売却不可。
// 強化+1以上、または高Tier（tier7以上）は確認ダイアログ必須（needsConfirm）。
export const EQUIP_SELL_CONFIRM_TIER = 7;
export function sellEquipment(player, uid, data, opts = {}) {
  const idx = (player.inventory || []).findIndex((x) => x.uid === uid);
  if (idx < 0) return { ok: false, msg: "装備が見つかりません" };
  const inst = player.inventory[idx];
  if (Object.values(player.equips || {}).includes(inst.uid)) {
    return { ok: false, msg: "装備中の武具は売却できません" };
  }
  if (inst.locked) return { ok: false, msg: "ロック中の装備は売却できません" };
  const base = data.byId.equipments[inst.baseId];
  const enhanceLv = Math.max(0, Math.floor(inst.enhanceLv || 0));
  const tier = base?.tier ?? 0;
  if ((enhanceLv >= 1 || tier >= EQUIP_SELL_CONFIRM_TIER) && !opts.confirmed) {
    return { ok: false, needsConfirm: true, inst, base, enhanceLv, tier };
  }
  const gained = inst.sellPrice ?? base?.sellPrice ?? 50;
  player.gold += gained;
  player.inventory.splice(idx, 1);
  return { ok: true, gold: gained, inst, base };
}

// --- Guild Quest Logic ---
export function getQuestProgress(player, quest) {
  const activeCount = Object.keys(player.quests.active || {}).length;
  const isActive = quest.id in (player.quests.active || {});
  const isCompleted = Boolean(player.quests.completed?.[quest.id]);
  // 受注後カウント統一：納品系も受注後の獲得分（progress）のみ数える
  const current = isActive ? player.quests.active[quest.id].progress || 0 : 0;
  const owned = quest.type === "deliver" ? player.materials?.[quest.targetId] || 0 : current;
  const ready = isActive && current >= quest.required && owned >= quest.required;
  const canAccept = !isActive && (quest.repeatable || !isCompleted) && activeCount < MAX_ACTIVE_QUESTS;
  return { isActive, isCompleted, current, owned, required: quest.required, ready, canAccept };
}

export function acceptQuest(player, questId, data) {
  const quest = data.byId.quests[questId];
  if (!quest) return { ok: false, msg: "依頼が見つかりません" };
  const st = getQuestProgress(player, quest);
  if (!st.canAccept) return { ok: false, msg: `同時受注は最大${MAX_ACTIVE_QUESTS}件までです` };
  player.quests.active[questId] = { progress: 0, acceptedAt: Date.now() };
  return { ok: true };
}

export function abandonQuest(player, questId) {
  delete player.quests.active[questId];
}

export function recordQuestKill(player, enemyId, data) {
  const updated = [];
  for (const [qid, entry] of Object.entries(player.quests.active || {})) {
    const q = data.byId.quests[qid];
    if (!q || q.type !== "hunt" || q.targetId !== enemyId) continue;
    if (entry.progress < q.required) {
      entry.progress += 1;
      updated.push({ quest: q, progress: entry.progress, done: entry.progress >= q.required });
    }
  }
  return updated;
}

// 納品系：受注後に確定獲得した分だけ加算（購入・既存所持は数えない）
export function recordQuestDeliverGain(player, materials, data) {
  const updated = [];
  for (const [qid, entry] of Object.entries(player.quests.active || {})) {
    const q = data.byId.quests[qid];
    if (!q || q.type !== "deliver") continue;
    const gain = materials?.[q.targetId] || 0;
    if (gain > 0 && entry.progress < q.required) {
      entry.progress = Math.min(q.required, (entry.progress || 0) + gain);
      updated.push({ quest: q, progress: entry.progress, done: entry.progress >= q.required });
    }
  }
  return updated;
}

// 採取系（v1.0.25）：探索中の採取イベントで得た分だけ加算する。
// materials は {素材ID: 個数} でも素材ID配列でも受け付ける。討伐ドロップ・
// 宝箱・既存所持はここを通らないため数えない。報酬受取時も素材は消費しない。
export function recordQuestGather(player, materials, data) {
  const gains = {};
  if (Array.isArray(materials)) {
    for (const id of materials) if (id) gains[id] = (gains[id] || 0) + 1;
  } else if (materials && typeof materials === "object") {
    for (const [id, qty] of Object.entries(materials)) {
      const n = Math.floor(Number(qty) || 0);
      if (n > 0) gains[id] = n;
    }
  }
  const updated = [];
  for (const [qid, entry] of Object.entries(player.quests.active || {})) {
    const q = data.byId.quests[qid];
    if (!q || q.type !== "gather") continue;
    const gain = gains[q.targetId] || 0;
    if (gain > 0 && (entry.progress || 0) < q.required) {
      entry.progress = Math.min(q.required, (entry.progress || 0) + gain);
      updated.push({ quest: q, progress: entry.progress, done: entry.progress >= q.required });
    }
  }
  return updated;
}

export function claimQuestReward(player, questId, data) {
  const quest = data.byId.quests[questId];
  if (!quest) return { ok: false, msg: "依頼が存在しません" };
  const st = getQuestProgress(player, quest);
  if (!st.ready) return { ok: false, msg: "達成条件を満たしていません" };

  if (quest.type === "deliver") {
    player.materials[quest.targetId] = Math.max(0, (player.materials[quest.targetId] || 0) - quest.required);
  }

  delete player.quests.active[questId];
  player.quests.completed[questId] = (player.quests.completed[questId] || 0) + 1;

  // 依頼報酬はゴールド＋消耗品現物＋解禁フラグのみ（EXP・SPは撤廃。
  // レベルとSPはダンジョン戦闘でのみ稼ぐ）
  const rw = quest.rewards || {};
  const rewardGold = questRewardGold(quest, data);
  if (rewardGold) player.gold += rewardGold;
  const gainedConsumables = {};
  for (const [cid, qty] of Object.entries(rw.consumables || {})) {
    player.consumables[cid] = (player.consumables[cid] || 0) + qty;
    gainedConsumables[cid] = qty;
  }
  const newFlags = [];
  if (rw.flag && !player.flags[rw.flag]) {
    player.flags[rw.flag] = true;
    newFlags.push(rw.flag);
  }

  return { ok: true, gold: rewardGold, consumables: gainedConsumables, newFlags };
}

// --- Gold Economy: pouch expansion / blueprint / enhancement / delivery sale ---
// 道具屋[買う]のポーチ容量拡張（+1枠）。費用は getPouchUpgradeCost に集約。
export function buyPouchExpansion(player) {
  player.pouchBonusSlots = normalizePouchBonusSlots(player);
  delete player.pouchCapacity;
  const cap = getPouchCapacity(player);
  const cost = getPouchUpgradeCost(cap);
  if (cost === null) return { ok: false, msg: `ポーチ容量は最大（${MAX_POUCH_CAPACITY}枠）です` };
  if (player.gold < cost) return { ok: false, msg: `ゴールドが足りません（必要 ${cost.toLocaleString("ja-JP")}G）` };
  player.gold -= cost;
  player.pouchBonusSlots += 1;
  return { ok: true, capacity: getPouchCapacity(player), cost, pouchBonusSlots: player.pouchBonusSlots };
}

export function buyBlueprint(player) {
  if (player.blueprintUnlocked || player.flags?.blueprint_tier2) {
    return { ok: false, msg: "設計図は解禁済みです" };
  }
  if (player.gold < BLUEPRINT_PRICE) return { ok: false, msg: `ゴールドが足りません（必要 ${BLUEPRINT_PRICE}G）` };
  player.gold -= BLUEPRINT_PRICE;
  player.blueprintUnlocked = true;
  return { ok: true, cost: BLUEPRINT_PRICE };
}

// 強化コスト：ゴールド＋少量の基礎素材（レシピの先頭素材、無ければ廃鉄片）
export function getEnhanceCost(inst, data) {
  const cur = Math.max(0, Math.floor(inst?.enhanceLv || 0));
  if (cur >= ENHANCE_MAX) return null;
  const base = data.byId.equipments[inst.baseId];
  const matId = base?.recipe?.materials?.[0]?.itemId || "mat_scrap_iron";
  return { gold: enhanceGoldCost(ENHANCE_GOLD_COSTS[cur], base?.tier || 0), materialId: matId, materialQty: 1 + cur, nextLv: cur + 1 };
}

export function enhanceEquipment(player, uid, data) {
  const inst = (player.inventory || []).find((x) => x.uid === uid);
  if (!inst) return { ok: false, msg: "装備が見つかりません" };
  const cost = getEnhanceCost(inst, data);
  if (!cost) return { ok: false, msg: "これ以上強化できません（+5が上限）" };
  if (player.gold < cost.gold) return { ok: false, msg: `ゴールドが足りません（必要 ${cost.gold}G）` };
  if ((player.materials[cost.materialId] || 0) < cost.materialQty) {
    const matName = data.byId.materials[cost.materialId]?.name || cost.materialId;
    return { ok: false, msg: `${matName}が足りません（必要 ${cost.materialQty}個）` };
  }
  player.gold -= cost.gold;
  player.materials[cost.materialId] -= cost.materialQty;
  inst.enhanceLv = cost.nextLv;
  return { ok: true, enhanceLv: inst.enhanceLv, cost };
}

// 納品品（kind:"delivery"）と換金品（kind:"valuable"、v1.0.26）のみ換金できる。
// クラフト素材（kind:"material"）は売却不可のガードを維持する。
export function sellDeliveryItem(player, itemId, qty, data) {
  const item = data.byId.materials[itemId];
  if (!item || (item.kind !== "delivery" && item.kind !== "valuable")) return { ok: false, msg: "このアイテムは売却できません" };
  const sellQty = Math.min(Math.max(0, Math.floor(qty) || 0), player.materials[itemId] || 0);
  if (sellQty <= 0) return { ok: false, msg: "所持していません" };
  player.materials[itemId] -= sellQty;
  const gained = deliverySellPrice(item, reachedChapter(player)) * sellQty;
  player.gold += gained;
  return { ok: true, qty: sellQty, gold: gained };
}

// v1.0.26 換金品をまとめて売る（納品品・クラフト素材には触れない）。
export function sellAllValuables(player, data) {
  let qty = 0;
  let gold = 0;
  for (const item of data.materials || []) {
    if (item.kind !== "valuable") continue;
    const n = player.materials[item.id] || 0;
    if (n <= 0) continue;
    player.materials[item.id] = 0;
    qty += n;
    gold += deliverySellPrice(item, reachedChapter(player)) * n;
  }
  if (qty <= 0) return { ok: false, msg: "換金品を所持していません" };
  player.gold += gold;
  return { ok: true, qty, gold };
}

// --- Scenario Receiver & Trigger Matcher ---
export function checkPendingScenarios(player, event, data) {
  const readSet = new Set(player.readScenarios || []);
  const matched = [];
  for (const sc of data.scenarios) {
    if (readSet.has(sc.id)) continue;
    const tr = sc.trigger || {};
    if (tr.type !== event.type) continue;
    if (tr.type === "onHomeReturn" && event.type === "onHomeReturn" && readSet.has("sc_52_king_clear")) {
      matched.push(sc);
    } else if (tr.type === "onStart") {
      matched.push(sc);
    } else if (
      (tr.type === "onEnterMap" || tr.type === "onFirstClear" || tr.type === "onFlag" || tr.type === "onBeforeBoss") &&
      tr.targetId === event.targetId
    ) {
      matched.push(sc);
    } else if (tr.type === "onReachLv" && player.lv >= (tr.targetLv || 1)) {
      matched.push(sc);
    }
  }
  return matched;
}

export function markScenarioRead(player, scenarioId) {
  if (!player.readScenarios.includes(scenarioId)) {
    player.readScenarios.push(scenarioId);
  }
}
