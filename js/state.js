import {
  ENHANCE_GOLD_COSTS, ENHANCE_MAX, EQUIP_SLOTS, STAT_KEYS, canEquipOffhand, normalizeStartBonus,
  MYSTERY_SIGIL_ID, MYSTERY_SIGIL_UID, SIGIL_MAX_OWNED, SIGIL_RARITIES, SIGIL_SLOTS, SIGIL_SLOT_IDS,
  SIGIL_REFORGE_GOLD_COST, SIGIL_REFORGE_MATERIAL_COUNT,
  getSigilCatalog, isSigilSlotUnlocked, rollSigilDef,
} from "./growth.js";
import { STORY_MAP_IDS, consumableBuyPrice, consumableSellPriceFor, deliverySellPrice, enhanceGoldCost, questRewardGold, reachedChapter } from "./economy.js";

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
  // B-18：rng()=1 の境界でも添字が範囲外にならないよう末尾へ丸める。
  const pickOp = () => ({ ...pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))] });
  const chosenOp = pickOp();
  const traits = [chosenOp];
  if (plus >= 2 && rng() < Math.min(0.85, 0.5 + tierBoost)) {
    const second = pickOp();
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

// --- セーブ入口の正規化ヘルパー（監査バッチ2：B-01/B-02系） ---
// 壊れた値・型崩れを「丸めて受ける」方向で整え、NaNや例外を後段へ伝播させない。
// 正常な既存セーブの値は変えない（整数・範囲内の値はそのまま通る）。
export function isPlainObject(v) {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

// 数値／数値文字列だけを有限な整数へ丸める。それ以外（null・真偽値・配列・
// オブジェクト・"abc"等）は fallback を返す。
export function toFiniteInt(value, fallback, min = -Infinity, max = Infinity) {
  if (typeof value !== "number" && typeof value !== "string") return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// 内部IDとして安全な形か（属性埋め込み・キー汚染を防ぐ。D-04）。
const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
export function isSafeId(id) {
  return typeof id === "string" && SAFE_ID_RE.test(id);
}

function normalizeIdList(raw, { known = null, max = 1000 } = {}) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const id of raw) {
    if (!isSafeId(id) || seen.has(id)) continue;
    if (known && !known.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

// 個数マップ（消耗品・素材・撃破数等）：安全なIDキー＋正の整数だけを残す。
// 0以下・小数・文字列の個数は切り捨て／除外し、在庫の小数化・NaN化を防ぐ。
const MAX_COUNT = 999999;
function normalizeCountMap(raw, { maxEntries = 2000 } = {}) {
  const out = {};
  if (!isPlainObject(raw)) return out;
  for (const [id, qty] of Object.entries(raw)) {
    if (!isSafeId(id)) continue;
    const n = toFiniteInt(qty, 0, 0, MAX_COUNT);
    if (n > 0) out[id] = n;
    if (Object.keys(out).length >= maxEntries) break;
  }
  return out;
}

// v1.0.24 図鑑収集記録（敵=撃破、アイテム/装備/素材=取得）。
// 取得箇所が多いため、現在所持・撃破済みからの自動同期で漏れを防ぐ。
export function normalizeCodexSeen(raw) {
  const out = { enemies: [], consumables: [], equipments: [], materials: [] };
  if (isPlainObject(raw)) {
    for (const k of Object.keys(out)) {
      out[k] = normalizeIdList(raw[k], { max: 1000 });
    }
  }
  return out;
}

export function syncCodexSeen(p) {
  if (!isPlainObject(p)) return p;
  p.codexSeen = normalizeCodexSeen(p.codexSeen);
  const add = (key, ids) => {
    const set = new Set(p.codexSeen[key]);
    for (const id of ids) if (isSafeId(id)) set.add(id);
    p.codexSeen[key] = [...set].slice(0, 1000);
  };
  add("enemies", Object.entries(isPlainObject(p.defeatedEnemies) ? p.defeatedEnemies : {}).filter(([, n]) => Number(n) > 0).map(([id]) => id));
  add("consumables", Object.entries(isPlainObject(p.consumables) ? p.consumables : {}).filter(([, n]) => Number(n) > 0).map(([id]) => id));
  // B-11：ポーチに入っているだけ（所持0）の品は図鑑へ誤登録しない。
  add("consumables", (Array.isArray(p.pouch) ? p.pouch : []).filter((id) => Number(p.consumables?.[id]) > 0));
  add("materials", Object.entries(isPlainObject(p.materials) ? p.materials : {}).filter(([, n]) => Number(n) > 0).map(([id]) => id));
  add("equipments", (Array.isArray(p.inventory) ? p.inventory : []).map((it) => it?.baseId));
  return p;
}

// 装備インスタンス1件の正規化（B-09/D-04）。
// uidが不正な形・重複している場合は振り直し、数値フィールドを丸める。
// 未知の追加フィールドは互換のため残す（既知フィールドだけ上書きする）。
function normalizeInventoryItem(raw, seenUids) {
  if (!isPlainObject(raw) || !isSafeId(raw.baseId)) return null;
  let uid = isSafeId(raw.uid) ? raw.uid : generateUid("eq");
  while (seenUids.has(uid)) uid = generateUid("eq");
  seenUids.add(uid);
  const slotRaw = raw.slot === "armor" ? "body" : raw.slot;
  const bonusStats = {};
  if (isPlainObject(raw.bonusStats)) {
    for (const k of STAT_KEYS) {
      const v = toFiniteInt(raw.bonusStats[k], 0, -9999, 99999);
      if (v !== 0) bonusStats[k] = v;
    }
  }
  const traits = [];
  if (Array.isArray(raw.traits)) {
    for (const t of raw.traits.slice(0, 8)) {
      if (!isPlainObject(t) || !isSafeId(t.type)) continue;
      const value = typeof t.value === "boolean" ? t.value : Number(t.value);
      if (typeof value === "number" && !Number.isFinite(value)) continue;
      const trait = { type: t.type, value };
      if (typeof t.label === "string") trait.label = t.label.slice(0, 80);
      if (typeof t.short === "string") trait.short = t.short.slice(0, 40);
      traits.push(trait);
    }
  }
  const item = {
    ...raw,
    uid,
    baseId: raw.baseId,
    name: typeof raw.name === "string" && raw.name ? raw.name.slice(0, 80) : raw.baseId,
    slot: EQUIP_SLOTS.includes(slotRaw) ? slotRaw : null,
    rarity: isSafeId(raw.rarity) ? raw.rarity : "common",
    plus: toFiniteInt(raw.plus, 0, 0, 10),
    enhanceLv: toFiniteInt(raw.enhanceLv, 0, 0, ENHANCE_MAX),
    bonusStats,
    traits,
    locked: Boolean(raw.locked),
    source: isSafeId(raw.source) ? raw.source : "craft",
    createdAt: toFiniteInt(raw.createdAt, 0, 0, Number.MAX_SAFE_INTEGER),
  };
  // 売却額の細工（負値・文字列）は捨て、定義側の sellPrice を使わせる。
  if (raw.sellPrice === undefined) delete item.sellPrice;
  else item.sellPrice = toFiniteInt(raw.sellPrice, 0, 0, 999999999);
  return item;
}

// --- 刻印石（v1.2第2段階） ---
// player.sigils = [{uid, sigilId, kind, rarity, locked, identified, obtainedAt}]
// player.sigilEquips = {passive1, active1, passive2, active2, active3}（値はuidかnull）
// 追加フィールドのみ。謎の刻印はラスボス（アスモダイ）初回撃破のドロップ品で、
// 未入手の間は所持にも枠にも入らない（移行時の付与・除去は migratePlayerSave）。
export function createMysterySigilInstance() {
  return {
    uid: MYSTERY_SIGIL_UID, sigilId: MYSTERY_SIGIL_ID, kind: "passive", rarity: "mystery",
    locked: true, identified: true, obtainedAt: 0,
  };
}

export function createSigilInstance(def, opts = {}) {
  if (!def || !isSafeId(def.id) || !["active", "passive"].includes(def.kind)) return null;
  const rarity = SIGIL_RARITIES.includes(def.rarity) ? def.rarity : "uncommon";
  return {
    uid: isSafeId(opts.uid) ? opts.uid : generateUid("sigil"),
    sigilId: def.id,
    kind: def.kind,
    rarity,
    // 特級（ミシック）は取得時に自動ロックする（後から手動で解除は可能）。
    locked: opts.locked !== undefined ? Boolean(opts.locked) : rarity === "mythic",
    identified: opts.identified !== false,
    obtainedAt: toFiniteInt(opts.obtainedAt, Date.now(), 0, Number.MAX_SAFE_INTEGER),
  };
}

export function normalizeSigilState(rawSigils, rawEquips) {
  const seenUids = new Set();
  let mysterySeen = false;
  const list = [];
  for (const raw of Array.isArray(rawSigils) ? rawSigils : []) {
    if (!isPlainObject(raw) || !isSafeId(raw.sigilId)) continue;
    const isMystery = raw.sigilId === MYSTERY_SIGIL_ID;
    if (isMystery && mysterySeen) continue; // 謎の刻印は1個だけ
    const kind = isMystery ? "passive" : raw.kind;
    if (!["active", "passive"].includes(kind)) continue;
    let uid = isSafeId(raw.uid) ? raw.uid : (isMystery ? MYSTERY_SIGIL_UID : generateUid("sigil"));
    while (seenUids.has(uid)) uid = generateUid("sigil");
    seenUids.add(uid);
    if (isMystery) mysterySeen = true;
    list.push({
      uid,
      sigilId: raw.sigilId,
      kind,
      rarity: isMystery ? "mystery" : (SIGIL_RARITIES.includes(raw.rarity) ? raw.rarity : "uncommon"),
      locked: isMystery ? true : Boolean(raw.locked),
      identified: isMystery ? true : raw.identified !== false,
      obtainedAt: toFiniteInt(raw.obtainedAt, 0, 0, Number.MAX_SAFE_INTEGER),
    });
  }
  const byUid = new Map(list.map((it) => [it.uid, it]));
  const equips = Object.fromEntries(SIGIL_SLOT_IDS.map((id) => [id, null]));
  if (isPlainObject(rawEquips)) {
    const usedUids = new Set();
    for (const slot of SIGIL_SLOTS) {
      const uid = rawEquips[slot.id];
      const inst = isSafeId(uid) ? byUid.get(uid) : null;
      if (inst && inst.kind === slot.kind && inst.identified && !usedUids.has(uid)) {
        equips[slot.id] = uid;
        usedUids.add(uid);
      }
    }
  }

  // 所持上限500。超過する壊れたセーブでは、謎・装備中・ロック中を優先して残す。
  let sigils = list;
  if (list.length > SIGIL_MAX_OWNED) {
    const equippedUids = new Set(Object.values(equips).filter(Boolean));
    const priority = (it) => (it.sigilId === MYSTERY_SIGIL_ID ? 0 : equippedUids.has(it.uid) ? 1 : it.locked ? 2 : 3);
    sigils = list
      .map((it, i) => ({ it, i }))
      .sort((a, b) => priority(a.it) - priority(b.it) || a.i - b.i)
      .slice(0, SIGIL_MAX_OWNED)
      .sort((a, b) => a.i - b.i)
      .map(({ it }) => it);
    const kept = new Set(sigils.map((it) => it.uid));
    for (const slotId of SIGIL_SLOT_IDS) {
      if (equips[slotId] && !kept.has(equips[slotId])) equips[slotId] = null;
    }
  }
  return { sigils, sigilEquips: equips };
}

function ensureSigilState(player) {
  if (!Array.isArray(player.sigils) || !isPlainObject(player.sigilEquips)) {
    const normalized = normalizeSigilState(player.sigils, player.sigilEquips);
    player.sigils = normalized.sigils;
    player.sigilEquips = normalized.sigilEquips;
  }
  return player;
}

// 本編クリア判定（迷宮・仮想戦闘の解放と同じ基準＋最終マップ踏破）。
// セーブ移行では正規化前の生フィールドも読めるよう、形の防御を入れてある。
export function hasClearedMainStory(player) {
  if (!player || typeof player !== "object") return false;
  const defeated = isPlainObject(player.defeatedEnemies) ? player.defeatedEnemies : {};
  const read = new Set(Array.isArray(player.readScenarios) ? player.readScenarios : []);
  const cleared = new Set(Array.isArray(player.clearedMaps) ? player.clearedMaps : []);
  return Number(defeated.mob_boss_nameless_king) > 0
    || read.has("sc_52_king_clear") || read.has("sc_62_post_clear")
    || cleared.has("exp_blank_throne");
}

export function hasMysterySigil(player) {
  return Array.isArray(player?.sigils)
    && player.sigils.some((it) => it?.sigilId === MYSTERY_SIGIL_ID);
}

// 謎の刻印の付与（ラスボス初回撃破ドロップ／クリア済みセーブ移行）。
// 既に持っていれば重複させない。最初のパッシブ枠が空いていれば装備しておく。
export function grantMysterySigil(player) {
  if (!player) return { ok: false, granted: false, msg: "謎の刻印を渡せません" };
  ensureSigilState(player);
  const existing = player.sigils.find((it) => it.sigilId === MYSTERY_SIGIL_ID);
  if (existing) return { ok: true, granted: false, inst: existing, msg: "謎の刻印はすでに持っています" };
  const normalized = normalizeSigilState(
    [createMysterySigilInstance(), ...player.sigils], player.sigilEquips);
  player.sigils = normalized.sigils;
  player.sigilEquips = normalized.sigilEquips;
  const inst = player.sigils.find((it) => it.sigilId === MYSTERY_SIGIL_ID);
  if (inst && !player.sigilEquips.passive1) player.sigilEquips.passive1 = inst.uid;
  return { ok: true, granted: Boolean(inst), inst };
}

export function sigilEquippedSlot(player, uid) {
  if (!player || !uid) return null;
  for (const slotId of SIGIL_SLOT_IDS) {
    if (player.sigilEquips?.[slotId] === uid) return slotId;
  }
  return null;
}

// 刻印石を所持へ加える（第3・4段階のドロップ／鑑定／再刻印から使う入口）。
// 所持上限500に達していたら加えずに失敗を返す（呼び出し側で溢れ処理を決める）。
export function addSigilInstance(player, inst) {
  if (!player || !inst || !isSafeId(inst.sigilId)) return { ok: false, msg: "刻印石が不正です" };
  ensureSigilState(player);
  if (inst.sigilId === MYSTERY_SIGIL_ID && player.sigils.some((it) => it.sigilId === MYSTERY_SIGIL_ID)) {
    return { ok: false, msg: "謎の刻印はすでに持っています" };
  }
  if (player.sigils.length >= SIGIL_MAX_OWNED) {
    return { ok: false, msg: `刻印石の所持上限（${SIGIL_MAX_OWNED}個）に達しています` };
  }
  const normalized = normalizeSigilState([...player.sigils, inst], player.sigilEquips);
  player.sigils = normalized.sigils;
  player.sigilEquips = normalized.sigilEquips;
  const added = player.sigils[player.sigils.length - 1];
  return { ok: true, inst: added };
}

export function equipSigil(player, slotId, uid, data = null) {
  const slot = SIGIL_SLOTS.find((s) => s.id === slotId);
  if (!player || !slot) return { ok: false, msg: "刻印枠が見つかりません" };
  ensureSigilState(player);
  if (!isSigilSlotUnlocked(player, slotId)) {
    return { ok: false, msg: `${slot.label}枠はLv.${slot.unlockLv}で解放されます` };
  }
  const inst = player.sigils.find((it) => it.uid === uid);
  if (!inst) return { ok: false, msg: "刻印石が見つかりません" };
  if (!inst.identified) return { ok: false, msg: "未鑑定の刻印石は装備できません" };
  if (inst.kind !== slot.kind) return { ok: false, msg: "この枠には種類の違う刻印石は入りません" };
  if (inst.sigilId === MYSTERY_SIGIL_ID && slotId !== "passive1") {
    return { ok: false, msg: "謎の刻印は最初のパッシブ枠専用です" };
  }
  if (data && !getSigilCatalog(data).has(inst.sigilId)) return { ok: false, msg: "不明な刻印石です" };
  const currentSlot = sigilEquippedSlot(player, uid);
  if (currentSlot && currentSlot !== slotId) {
    return { ok: false, msg: "その刻印石は別の枠に装備中です" };
  }
  player.sigilEquips[slotId] = uid;
  return { ok: true, inst, slot };
}

export function unequipSigil(player, slotId) {
  const slot = SIGIL_SLOTS.find((s) => s.id === slotId);
  if (!player || !slot) return { ok: false, msg: "刻印枠が見つかりません" };
  ensureSigilState(player);
  if (!isSigilSlotUnlocked(player, slotId)) {
    return { ok: false, msg: `${slot.label}枠はLv.${slot.unlockLv}で解放されます` };
  }
  player.sigilEquips[slotId] = null;
  return { ok: true, slot };
}

export function toggleSigilLock(player, uid) {
  if (!player) return { ok: false, msg: "刻印石が見つかりません" };
  ensureSigilState(player);
  const inst = player.sigils.find((it) => it.uid === uid);
  if (!inst) return { ok: false, msg: "刻印石が見つかりません" };
  if (inst.sigilId === MYSTERY_SIGIL_ID) {
    return { ok: false, msg: "謎の刻印のロックは解除できません" };
  }
  inst.locked = !inst.locked;
  return { ok: true, inst };
}

// 鑑定（v1.2第4段階）：未鑑定の刻印石をまとめて鑑定する（無料）。
// 特級（ミシック）は鑑定時に自動ロックする。uids 省略時は所持中の未鑑定全部。
export function identifySigils(player, uids = null) {
  if (!player) return { ok: false, msg: "刻印石が見つかりません", identified: [] };
  ensureSigilState(player);
  const targets = player.sigils.filter((it) => it.identified === false
    && (!Array.isArray(uids) || uids.includes(it.uid)));
  for (const inst of targets) {
    inst.identified = true;
    if (inst.rarity === "mythic") inst.locked = true;
  }
  return { ok: true, identified: targets };
}

// 再刻印（v1.2第4段階）：不要な刻印石5個＋50,000Gで新しい刻印石1個を作る。
// レア帯は基準比率（通常60／実用30／希少8／特級2）で抽選し、鑑定済みで渡す。
// ロック中・装備中・未鑑定・謎の刻印は材料にできない。検証を全部通ってから
// 材料と金を引くので、失敗時に一部だけ消費されることはない。
export function reforgeSigils(player, uids, data, rng = Math.random) {
  if (!player || !data) return { ok: false, msg: "再刻印できません" };
  ensureSigilState(player);
  const unique = [...new Set(Array.isArray(uids) ? uids : [])];
  if (unique.length !== SIGIL_REFORGE_MATERIAL_COUNT) {
    return { ok: false, msg: `材料は刻印石${SIGIL_REFORGE_MATERIAL_COUNT}個ちょうど選んでください` };
  }
  const materials = unique.map((uid) => player.sigils.find((it) => it.uid === uid));
  if (materials.some((it) => !it)) return { ok: false, msg: "材料の刻印石が見つかりません" };
  if (materials.some((it) => it.sigilId === MYSTERY_SIGIL_ID)) {
    return { ok: false, msg: "謎の刻印は材料にできません" };
  }
  if (materials.some((it) => it.identified === false)) {
    return { ok: false, msg: "未鑑定の刻印石は材料にできません" };
  }
  if (materials.some((it) => it.locked)) {
    return { ok: false, msg: "ロック中の刻印石は材料にできません" };
  }
  if (materials.some((it) => sigilEquippedSlot(player, it.uid))) {
    return { ok: false, msg: "装備中の刻印石は材料にできません" };
  }
  if ((player.gold || 0) < SIGIL_REFORGE_GOLD_COST) {
    return { ok: false, msg: `再刻印には${SIGIL_REFORGE_GOLD_COST.toLocaleString("ja-JP")}G必要です` };
  }
  const def = rollSigilDef(data, { rng });
  if (!def) return { ok: false, msg: "再刻印できませんでした" };
  const inst = createSigilInstance(def);
  player.gold -= SIGIL_REFORGE_GOLD_COST;
  player.sigils = player.sigils.filter((it) => !unique.includes(it.uid));
  player.sigils.push(inst);
  return { ok: true, inst, def };
}

// Save migration: ensures old saves (3-slot equips.armor) migrate cleanly to 5-slot equips.body & pouch
// 監査バッチ2（B-01/B-02系）：型崩れセーブでも例外・NaNを出さず、壊れた値だけを
// 安全側へ丸める。data を渡すと実在ID（マップ・スキルライン）で剪定できる。
// data 無しでも形の正規化は完結する（読込経路の互換のため任意引数）。
export function migratePlayerSave(raw, data = null) {
  if (!isPlainObject(raw)) return null;
  const p = { ...raw };

  // --- 中核フィールド（B-02） ---
  p.name = normalizePlayerName(p.name);
  p.lv = toFiniteInt(p.lv, 1, 1, 999);
  p.exp = toFiniteInt(p.exp, 0, 0, 999999999);
  p.gold = toFiniteInt(p.gold, 0, 0, 999999999);
  // bonusSp は現行では付与経路が無い（常に0）。水増し防止に上限を付ける。
  p.bonusSp = toFiniteInt(p.bonusSp, 0, 0, 100);
  p.updatedAt = toFiniteInt(p.updatedAt, 0, 0, Number.MAX_SAFE_INTEGER) || null;
  p.mainJobId = isSafeId(p.mainJobId) ? p.mainJobId : null;
  // B-08：サブ職は重複・主職重複を除き、現行仕様の2枠まで。dataがあれば実在ラインのみ。
  {
    const knownLines = data?.byId?.skillLines ? new Set(Object.keys(data.byId.skillLines)) : null;
    p.subLineIds = normalizeIdList(p.subLineIds, { known: knownLines })
      .filter((id) => id !== p.mainJobId)
      .slice(0, 2);
  }
  // B-20：APは8項目のみ、SPは主職＋選択中サブ職のラインのみ（未知キーは自由SPへ戻す）。
  p.allocAp = Object.fromEntries(
    STAT_KEYS.map((k) => [k, toFiniteInt(isPlainObject(p.allocAp) ? p.allocAp[k] : 0, 0, 0, 100000)])
  );
  {
    const allowedLines = new Set([p.mainJobId, ...p.subLineIds].filter(Boolean));
    const lineSp = {};
    if (isPlainObject(p.lineSp)) {
      for (const [id, v] of Object.entries(p.lineSp)) {
        if (!allowedLines.has(id)) continue;
        lineSp[id] = toFiniteInt(v, 0, 0, 1000);
      }
    }
    p.lineSp = lineSp;
  }
  p.bonusStartStats = normalizeStartBonus(isPlainObject(p.bonusStartStats) ? p.bonusStartStats : {}, p.mainJobId);

  // --- 装備（B-09） ---
  const seenUids = new Set();
  p.inventory = (Array.isArray(p.inventory) ? p.inventory.slice(0, 5000) : [])
    .map((it) => normalizeInventoryItem(it, seenUids))
    .filter(Boolean);
  const invByUid = new Map(p.inventory.map((it) => [it.uid, it]));
  // 装着は「実在し、部位が一致し、他部位と重複しない」ものだけ残す。
  // 外れた装備はインベントリに残る（失わせない）。
  const oldEquips = isPlainObject(p.equips) ? p.equips : {};
  const equippedUids = new Set();
  p.equips = {};
  for (const slot of EQUIP_SLOTS) {
    const uid = slot === "body" ? oldEquips.body || oldEquips.armor : oldEquips[slot];
    const inst = isSafeId(uid) ? invByUid.get(uid) : null;
    if (inst && inst.slot === slot && !equippedUids.has(uid)) {
      p.equips[slot] = uid;
      equippedUids.add(uid);
    } else {
      p.equips[slot] = null;
    }
  }

  // --- 消耗品・ポーチ（B-10/B-11） ---
  // ポーチ枠：初期6枠＋pouchBonusSlots（拡張回数）で最大50枠まで段階拡張していく。
  // 既存セーブ（pouchBonusSlots未定義）は旧pouchCapacityから移行し容量を失わせない
  // （旧5枠→6枠、旧拡張済み容量は維持）。移行後は旧キーを参照しない。
  p.pouchBonusSlots = normalizePouchBonusSlots(p);
  delete p.pouchCapacity;
  const consumablesMissing = p.consumables === undefined;
  const pouchMissing = !Array.isArray(p.pouch);
  if (consumablesMissing && pouchMissing) {
    // 両方欠損した最古セーブへの救済（従来どおり回復薬3＋閃光玉1）。
    p.consumables = { con_potion: 3, con_flash_bomb: 1 };
  } else if (consumablesMissing) {
    // ポーチだけ残っている旧セーブ：ポーチ内容の分だけ所持として復元する（無料付与なし）。
    p.consumables = {};
    for (const id of p.pouch) {
      if (isSafeId(id)) p.consumables[id] = Math.min(MAX_COUNT, (p.consumables[id] || 0) + 1);
    }
  } else {
    p.consumables = normalizeCountMap(p.consumables);
  }
  if (pouchMissing) {
    // B-11：所持している範囲でのみ初期ポーチを補充する（未所持品は入れない）。
    const want = ["con_potion", "con_potion", "con_flash_bomb"];
    const used = {};
    p.pouch = want.filter((id) => {
      used[id] = (used[id] || 0) + 1;
      return used[id] <= (p.consumables[id] || 0);
    });
  }
  // B-10：容量は pouchBonusSlots のみで決める。容量・所持数を超えた分は
  // ポーチから外れてボックス在庫に戻る（consumables 合計は不変なので失われない）。
  {
    const capacity = getPouchCapacity(p);
    const used = {};
    const kept = [];
    for (const id of p.pouch) {
      if (!isSafeId(id) || kept.length >= capacity) continue;
      used[id] = (used[id] || 0) + 1;
      if (used[id] <= (p.consumables[id] || 0)) kept.push(id);
    }
    p.pouch = kept;
  }
  // 設計図（Tier2レシピ）：既存セーブは解禁済み扱い。新規キャラは未解禁で開始する
  // （createNewPlayer が明示的に false を入れるので、未定義のときだけ true にする）。
  if (typeof p.blueprintUnlocked !== "boolean") p.blueprintUnlocked = true;
  // 踏破済みダンジョンID。旧セーブは空配列で初期化し、撃破記録からの
  // 自動補完は expedition.js の completeClearedMapsFromDefeated が担う
  // （STORY_MAP_ORDER を持つ側で補完するため、ここでは形だけ整える）。
  // B-22：未知マップIDは数えない（dataがあればその実在ID、無ければ既知50本）。
  {
    const knownMaps = data?.maps ? new Set(data.maps.map((m) => m.id)) : new Set(STORY_MAP_IDS);
    p.clearedMaps = normalizeIdList(p.clearedMaps, { known: knownMaps });
  }
  // 装備マイセット5枠。旧セーブは空スロット5枠で初期化する。
  p.equipPresets = normalizeEquipPresets(p.equipPresets);
  // v1.2刻印石（追加フィールドのみ）。謎の刻印はラスボス初回撃破のドロップ品：
  // クリア済みセーブは所持を維持し、持っていなければ付与する。未クリアの
  // セーブで旧仕様により既に持っている場合は取り除く（枠・マイセット参照も外す）。
  {
    const normalized = normalizeSigilState(p.sigils, p.sigilEquips);
    p.sigils = normalized.sigils;
    p.sigilEquips = normalized.sigilEquips;
    if (hasClearedMainStory({ ...raw, clearedMaps: p.clearedMaps })) {
      grantMysterySigil(p);
    } else {
      const mysteryUids = new Set([MYSTERY_SIGIL_UID, ...p.sigils
        .filter((it) => it.sigilId === MYSTERY_SIGIL_ID).map((it) => it.uid)]);
      p.sigils = p.sigils.filter((it) => it.sigilId !== MYSTERY_SIGIL_ID);
      for (const slotId of SIGIL_SLOT_IDS) {
        if (mysteryUids.has(p.sigilEquips[slotId])) p.sigilEquips[slotId] = null;
      }
      for (const preset of p.equipPresets || []) {
        if (!isPlainObject(preset?.sigils)) continue;
        for (const slotId of SIGIL_SLOT_IDS) {
          if (mysteryUids.has(preset.sigils[slotId])) preset.sigils[slotId] = null;
        }
      }
    }
    // 未鑑定が所持に残るのは「ボス撃破後の鑑定画面の途中で再読み込みした」
    // 場合だけ（拠点鑑定はない）。鑑定は無料で必須の流れなので、ロード時に
    // 鑑定済みへ進めて詰みを防ぐ（特級は自動ロック）。
    for (const inst of p.sigils) {
      if (inst.identified === false) {
        inst.identified = true;
        if (inst.rarity === "mythic") inst.locked = true;
      }
    }
  }
  // 食事処の注文（次回探索で自動適用）：旧セーブは注文なし扱い。
  // 献立IDの妥当性は expedition.js 側で判定する（不明IDは注文なしとして片付けられる）。
  if (!isSafeId(p.nextMealId)) p.nextMealId = null;
  // 食事の支払い済み額（価格スケール導入前セーブは未定義→定義値で返金する）
  p.nextMealPaidPrice = p.nextMealId ? toFiniteInt(p.nextMealPaidPrice, null, 0, 999999999) : null;

  // 一括補充の目標ポーチ構成。既存セーブ（未定義）はロード時点のポーチ内容を
  // そのまま初期目標として自動生成する（所持品は一切動かさない）。
  p.pouchPreset = normalizePouchPreset(p.pouchPreset, p.pouch);
  p.materials = normalizeCountMap(p.materials);
  // クエスト（B-15）：進捗エントリの形崩れを {progress:0以上の整数} へ正規化する。
  {
    const quests = isPlainObject(p.quests) ? p.quests : {};
    const active = {};
    if (isPlainObject(quests.active)) {
      for (const [qid, entry] of Object.entries(quests.active)) {
        if (!isSafeId(qid)) continue;
        const src = isPlainObject(entry) ? entry : { progress: entry };
        const normalized = { progress: toFiniteInt(src.progress, 0, 0, MAX_COUNT) };
        const acceptedAt = toFiniteInt(src.acceptedAt, 0, 0, Number.MAX_SAFE_INTEGER);
        if (acceptedAt) normalized.acceptedAt = acceptedAt;
        active[qid] = normalized;
      }
    }
    const completed = {};
    if (isPlainObject(quests.completed)) {
      for (const [qid, v] of Object.entries(quests.completed)) {
        if (!isSafeId(qid)) continue;
        const n = v === true ? 1 : toFiniteInt(v, 0, 0, MAX_COUNT);
        if (n > 0) completed[qid] = n;
      }
    }
    p.quests = { active, completed };
  }
  p.flags = {};
  if (isPlainObject(raw.flags)) {
    for (const [k, v] of Object.entries(raw.flags)) {
      if (isSafeId(k) && v) p.flags[k] = true;
    }
  }
  p.readScenarios = normalizeIdList(p.readScenarios);
  p.visitedMaps = normalizeIdList(p.visitedMaps);
  p.defeatedEnemies = normalizeCountMap(p.defeatedEnemies);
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
  // v1.0.38 小反応の遅延発火防止：帰還系は既存flagsへ既出扱いを入れる。
  // すでに該当地点を通過した旧セーブでは、更新後に突然1行が流れない。
  {
    const read = new Set(p.readScenarios || []);
    const visited = new Set(p.visitedMaps || []);
    const cleared = new Set(p.clearedMaps || []);
    const defeated = p.defeatedEnemies || {};
    if (
      read.has("sc_03_halphas_clear") || (defeated.mob_boss_halphas || 0) > 0 ||
      cleared.has("exp_halphas_citadel") || visited.has("exp_salt_wharf")
    ) {
      p.flags.story_reaction_ch1_first_return = true;
    }
    if (
      read.has("sc_55_leon_clear") || read.has("sc_34_asmodeus_clear") ||
      (defeated.mob_leon || 0) > 0 || (defeated.mob_boss_asmodeus || 0) > 0 ||
      cleared.has("exp_deep_altar") || cleared.has("exp_earth_core") ||
      visited.has("exp_earth_core") || visited.has("exp_sleep_corridor")
    ) {
      p.flags.story_reaction_leon_return = true;
    }
  }
  // B-05：探索中断ガード（後方互換の追加フィールド。旧セーブは未定義＝なし）。
  // 探索開始時に採取クエスト進捗の控えと食事の支払い額を保存し、帰還・全滅の
  // 確定で消す。リロード等で探索が中断されたまま再開した場合は
  // recoverInterruptedExpedition が採取進捗を控えへ戻し、食事代を返金する
  // （素材を持ち帰らずに採取クエストだけ進む経路を塞ぐ最小ガード）。
  if (isPlainObject(p.expeditionGuard)) {
    const questProgress = {};
    if (isPlainObject(p.expeditionGuard.questProgress)) {
      for (const [qid, v] of Object.entries(p.expeditionGuard.questProgress)) {
        if (isSafeId(qid)) questProgress[qid] = toFiniteInt(v, 0, 0, MAX_COUNT);
      }
    }
    p.expeditionGuard = {
      questProgress,
      mealRefundGold: toFiniteInt(p.expeditionGuard.mealRefundGold, 0, 0, 999999999),
    };
  } else {
    delete p.expeditionGuard;
  }
  // v1.1.00 仮想戦闘の記録（追加フィールドのみ。旧セーブは空で初期化）。
  {
    const vr = isPlainObject(p.virtualRecords) ? p.virtualRecords : {};
    p.virtualRecords = {
      clears: normalizeCountMap(vr.clears),
      rushBest: toFiniteInt(vr.rushBest, 0, 0, 11),
      rushClears: toFiniteInt(vr.rushClears, 0, 0, MAX_COUNT),
    };
  }
  // v1.1.17 迷宮の記録（追加フィールドのみ。旧セーブは空で初期化）。
  {
    const lr = isPlainObject(p.labyrinthRecords) ? p.labyrinthRecords : {};
    const bc = isPlainObject(lr.bossClears) ? lr.bossClears : {};
    p.labyrinthRecords = {
      runs: toFiniteInt(lr.runs, 0, 0, MAX_COUNT),
      clears: toFiniteInt(lr.clears, 0, 0, MAX_COUNT),
      clearsByTier: normalizeCountMap(lr.clearsByTier),
      bossClears: {
        passive: toFiniteInt(bc.passive, 0, 0, MAX_COUNT),
        active: toFiniteInt(bc.active, 0, 0, MAX_COUNT),
      },
      bestTierCleared: toFiniteInt(lr.bestTierCleared, 0, 0, 5),
    };
  }
  if (!isPlainObject(p.settings)) p.settings = {};
  if (![3, 5, 10].includes(Number(p.settings.expeditionCourse))) p.settings.expeditionCourse = 3;
  if (![1, 2, 3, 4, 5].includes(Number(p.settings.labyrinthTier))) p.settings.labyrinthTier = 1;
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
    virtualRecords: { clears: {}, rushBest: 0, rushClears: 0 },
    labyrinthRecords: { runs: 0, clears: 0, clearsByTier: {}, bossClears: { passive: 0, active: 0 }, bestTierCleared: 0 },
    updatedAt: Date.now(),
  }, data);
}

// --- スロット読込・保存（監査バッチ2：B-01/B-03/B-04） ---
// localStorage が使えない環境（file:// の一部ブラウザ、プライベートモード等）でも
// セーブ失敗でゲームが止まらないよう、メモリ上のフォールバックを持つ。
// セーブ形式・キー自体は従来どおり（3スロット配列のJSON）。
// 破損データは退避キーへ生文字列のまま隔離し、正常スロットを巻き込まない。
export const CORRUPT_BACKUP_KEY = `${STORAGE_KEY}_corrupt_backup`;
let memorySlots = null; // 最後に保存（試行）したスロットの深いコピー
let memoryOnlyMode = false; // localStorage へ書けない間はメモリ側を正とする
let knownUpdatedAt = [null, null, null]; // このタブが最後に読んだ／書いた各スロットの updatedAt
let corruptSlotIndexes = []; // 直近の読込で破損と判定したスロット（UI表示用）

function cloneJson(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function storageGet(key) {
  try {
    return { ok: true, value: localStorage.getItem(key) };
  } catch {
    return { ok: false, value: null };
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// 破損した生データを退避キーへ隔離する。同じ内容は上書きしない（最初の証拠を残す）。
// 退避に成功したかどうかを返す（全体破損時の上書き可否判定に使う）。
function quarantineCorrupt(rawText, slotIdx = null) {
  if (typeof rawText !== "string" || !rawText) return true;
  const existing = storageGet(CORRUPT_BACKUP_KEY);
  if (existing.ok && existing.value) {
    try {
      const prev = JSON.parse(existing.value);
      if (prev && prev.raw === rawText) return true;
    } catch { /* 退避キー自体が壊れていれば書き直す */ }
  }
  // 容量を圧迫しすぎないよう上限を付ける（通常セーブはこの範囲に収まる）。
  const payload = JSON.stringify({ at: Date.now(), slotIdx, raw: rawText.slice(0, 2000000) });
  return storageSet(CORRUPT_BACKUP_KEY, payload);
}

// 保存済み生データをスロット単位で読む。1スロットの破損で全体を失敗させない。
// 戻り値 entries は「書き戻し時にそのまま保持すべき生エントリ」（他スロットを
// 正規化結果で上書きしないため）。topLevelCorrupt は配列として読めなかった場合。
function readStoredSlots(data = null) {
  const got = storageGet(STORAGE_KEY);
  if (!got.ok) return { storageAvailable: false, entries: null, slots: null, topLevelCorrupt: false, raw: null };
  if (!got.value) {
    return { storageAvailable: true, entries: [null, null, null], slots: [null, null, null], topLevelCorrupt: false, raw: null };
  }
  let parsed;
  try {
    parsed = JSON.parse(got.value);
  } catch {
    quarantineCorrupt(got.value);
    return { storageAvailable: true, entries: null, slots: [null, null, null], topLevelCorrupt: true, raw: got.value };
  }
  if (!Array.isArray(parsed)) {
    quarantineCorrupt(got.value);
    return { storageAvailable: true, entries: null, slots: [null, null, null], topLevelCorrupt: true, raw: got.value };
  }
  const entries = [0, 1, 2].map((i) => (parsed[i] === undefined ? null : parsed[i]));
  const slots = entries.map((entry, i) => {
    if (entry === null) return null;
    try {
      const migrated = migratePlayerSave(entry, data);
      if (!migrated || !migrated.mainJobId) throw new Error("invalid slot");
      return migrated;
    } catch {
      // 破損スロットだけ隔離し、他スロットは通常どおり読む（B-01）。
      quarantineCorrupt(JSON.stringify(entry), i);
      if (!corruptSlotIndexes.includes(i)) corruptSlotIndexes.push(i);
      return null;
    }
  });
  return { storageAvailable: true, entries, slots, topLevelCorrupt: false, raw: got.value };
}

export function getCorruptSlotIndexes() {
  return [...corruptSlotIndexes];
}

export function loadAllSlots(data = null) {
  if (memoryOnlyMode && memorySlots) {
    return memorySlots.map((s) => cloneJson(s));
  }
  corruptSlotIndexes = [];
  const stored = readStoredSlots(data);
  if (!stored.storageAvailable) {
    memoryOnlyMode = true;
    return memorySlots ? memorySlots.map((s) => cloneJson(s)) : [null, null, null];
  }
  // このタブが把握している updatedAt を更新する（別タブ競合検知の基準、B-04）。
  knownUpdatedAt = stored.slots.map((s) => (s && typeof s.updatedAt === "number" ? s.updatedAt : null));
  return stored.slots;
}

function validSlotIdx(slotIdx) {
  const i = Math.floor(Number(slotIdx));
  return Number.isInteger(i) && i >= 0 && i < SLOT_COUNT ? i : -1;
}

// スロット配列を書き込む。成否を返す（B-03：無言で握り潰さない）。
function persistSlots(entries) {
  memorySlots = entries.map((e) => cloneJson(e));
  const ok = storageSet(STORAGE_KEY, JSON.stringify(entries));
  memoryOnlyMode = !ok;
  return ok;
}

// 戻り値: { ok:true } / { ok:false, reason:"invalid"|"conflict"|"storage", ... }
// 競合（別タブが先に保存した）場合は上書きせず conflict を返す。opts.force で強制上書き。
export function saveSlot(slotIdx, player, opts = {}) {
  const idx = validSlotIdx(slotIdx);
  if (idx < 0 || !isPlainObject(player)) return { ok: false, reason: "invalid" };
  syncCodexSeen(player); // v1.0.24 図鑑収集記録を保存時に同期

  let entries;
  if (memoryOnlyMode && memorySlots) {
    entries = memorySlots.map((e) => cloneJson(e));
  } else {
    const stored = readStoredSlots(opts.data || null);
    if (!stored.storageAvailable) {
      entries = memorySlots ? memorySlots.map((e) => cloneJson(e)) : [null, null, null];
    } else if (stored.topLevelCorrupt) {
      // 全体が読めない生データは、退避に成功した場合だけ上書きを許す（B-01）。
      if (!quarantineCorrupt(stored.raw)) return { ok: false, reason: "storage" };
      entries = [null, null, null];
    } else {
      entries = stored.entries;
      // B-04：このタブが読んだ時点より新しい保存があれば、別タブの進行を消さない。
      const storedUpdatedAt = stored.slots[idx]?.updatedAt;
      if (
        !opts.force &&
        typeof storedUpdatedAt === "number" &&
        typeof knownUpdatedAt[idx] === "number" &&
        storedUpdatedAt > knownUpdatedAt[idx]
      ) {
        return { ok: false, reason: "conflict", storedUpdatedAt };
      }
    }
  }
  // 同一ミリ秒の保存でも別タブが検知できるよう、updatedAt は単調に増やす。
  const prevKnown = typeof knownUpdatedAt[idx] === "number" ? knownUpdatedAt[idx] : 0;
  player.updatedAt = Math.max(Date.now(), prevKnown + 1);
  entries[idx] = cloneJson(player);
  const ok = persistSlots(entries);
  if (ok) {
    knownUpdatedAt[idx] = player.updatedAt;
    corruptSlotIndexes = corruptSlotIndexes.filter((i) => i !== idx);
    return { ok: true, updatedAt: player.updatedAt };
  }
  return { ok: false, reason: "storage", updatedAt: player.updatedAt };
}

export function deleteSlot(slotIdx, opts = {}) {
  const idx = validSlotIdx(slotIdx);
  if (idx < 0) return { ok: false, reason: "invalid" };
  let entries;
  if (memoryOnlyMode && memorySlots) {
    entries = memorySlots.map((e) => cloneJson(e));
  } else {
    const stored = readStoredSlots(opts.data || null);
    if (!stored.storageAvailable) {
      entries = memorySlots ? memorySlots.map((e) => cloneJson(e)) : [null, null, null];
    } else if (stored.topLevelCorrupt) {
      if (!quarantineCorrupt(stored.raw)) return { ok: false, reason: "storage" };
      entries = [null, null, null];
    } else {
      entries = stored.entries;
      const storedUpdatedAt = stored.slots[idx]?.updatedAt;
      if (
        !opts.force &&
        typeof storedUpdatedAt === "number" &&
        typeof knownUpdatedAt[idx] === "number" &&
        storedUpdatedAt > knownUpdatedAt[idx]
      ) {
        return { ok: false, reason: "conflict", storedUpdatedAt };
      }
    }
  }
  entries[idx] = null;
  const ok = persistSlots(entries);
  if (ok) {
    knownUpdatedAt[idx] = null;
    corruptSlotIndexes = corruptSlotIndexes.filter((i) => i !== idx);
    return { ok: true };
  }
  return { ok: false, reason: "storage" };
}

// --- セーブコード（B-34：版数・チェックサム・サイズ上限） ---
// 新形式は封筒 { __bsigil:1, v:1, len, sum, data } の base64。
// 旧形式（プレイヤーJSONそのものの base64／生JSON）も引き続き読み込める。
export const SAVE_CODE_MAX_LENGTH = 1000000;
const SAVE_CODE_VERSION = 1;

function saveCodeChecksum(text) {
  // FNV-1a 32bit（改変防止ではなく、切り捨て・破損の検出用）。
  const bytes = new TextEncoder().encode(text);
  let hash = 0x811c9dc5;
  for (const b of bytes) {
    hash ^= b;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function encodeBase64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function decodeBase64Utf8(code) {
  const bin = atob(code);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function exportPlayerCode(player) {
  if (!isPlainObject(player)) throw new Error("セーブデータがありません");
  syncCodexSeen(player);
  const dataJson = JSON.stringify(player);
  const envelope = {
    __bsigil: 1,
    v: SAVE_CODE_VERSION,
    len: dataJson.length,
    sum: saveCodeChecksum(dataJson),
    data: player,
  };
  const code = encodeBase64Utf8(JSON.stringify(envelope));
  if (code.length > SAVE_CODE_MAX_LENGTH) {
    throw new Error("セーブデータが大きすぎてコード化できません");
  }
  return code;
}

export function importPlayerCode(code, data = null) {
  const trimmed = String(code || "").trim();
  if (!trimmed) throw new Error("データが空です");
  if (trimmed.length > SAVE_CODE_MAX_LENGTH) {
    throw new Error("セーブコードが長すぎます（上限を超えています）");
  }
  let parsed;
  try {
    parsed = trimmed.startsWith("{") ? JSON.parse(trimmed) : JSON.parse(decodeBase64Utf8(trimmed));
  } catch {
    throw new Error("セーブコードを読み取れませんでした（コピーの欠け・改変がないか確認してください）");
  }
  let playerRaw = parsed;
  if (isPlainObject(parsed) && parsed.__bsigil === 1) {
    if (parsed.v !== SAVE_CODE_VERSION) {
      throw new Error(`未対応のセーブコード版数です（v${parsed.v}）`);
    }
    const dataJson = JSON.stringify(parsed.data ?? null);
    if (parsed.len !== dataJson.length || parsed.sum !== saveCodeChecksum(dataJson)) {
      throw new Error("セーブコードが壊れています（チェックサム不一致）。コピーし直してください");
    }
    playerRaw = parsed.data;
  }
  if (!isPlainObject(playerRaw) || !isSafeId(playerRaw.mainJobId) || !Array.isArray(playerRaw.subLineIds)) {
    throw new Error("セーブデータの形式が不正です");
  }
  const migrated = migratePlayerSave(playerRaw, data);
  if (!migrated || !migrated.mainJobId) throw new Error("セーブデータの形式が不正です");
  return migrated;
}

// --- 装備マイセット（全身5部位を5枠まで保存して一括切替） ---
export const EQUIP_PRESET_COUNT = 5;
export const EQUIP_PRESET_NAME_MAX = 12;

export function createEmptyEquipPreset(index) {
  return {
    name: `マイセット${index + 1}`,
    equips: Object.fromEntries(EQUIP_SLOTS.map((s) => [s, null])),
    // v1.2：刻印5枠もマイセットに含める。hasSigils=false は刻印導入前の保存で、
    // 呼出時に刻印を変えない（空きで上書きしない）。
    sigils: Object.fromEntries(SIGIL_SLOT_IDS.map((s) => [s, null])),
    hasSigils: false,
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
      equips[slot] = isSafeId(uid) ? uid : null;
    }
    const sigils = { ...base.sigils };
    const hasSigils = isPlainObject(src.sigils);
    if (hasSigils) {
      for (const slotId of SIGIL_SLOT_IDS) {
        const uid = src.sigils[slotId];
        sigils[slotId] = isSafeId(uid) ? uid : null;
      }
    }
    return {
      name: name || base.name,
      equips,
      sigils,
      hasSigils,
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
  ensureSigilState(player);
  for (const slotId of SIGIL_SLOT_IDS) preset.sigils[slotId] = player.sigilEquips?.[slotId] || null;
  preset.hasSigils = true;
  preset.saved = true;
  return { ok: true, preset };
}

// 枠の5部位を一括装着する。売却等で消えた装備はその部位だけスキップし
// （現在の装備を維持）、skipped に部位キーを返す。空きで保存した部位は外す。
export function applyEquipPreset(player, index) {
  const preset = presetAt(player, index);
  if (!preset) return { ok: false, msg: "マイセット枠が見つかりません", applied: [], skipped: [], appliedSigils: [], skippedSigils: [] };
  if (!preset.saved) return { ok: false, msg: "この枠はまだ保存されていません", applied: [], skipped: [], appliedSigils: [], skippedSigils: [] };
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
  // 刻印5枠（v1.2）。刻印導入前の保存（hasSigils=false）では刻印を変えない。
  // 未解放枠・消えた石・種類不一致はその枠だけスキップし現在の刻印を維持する。
  const appliedSigils = [];
  const skippedSigils = [];
  if (preset.hasSigils) {
    ensureSigilState(player);
    const sigilByUid = new Map(player.sigils.map((it) => [it.uid, it]));
    const usedSigilUids = new Set();
    for (const slot of SIGIL_SLOTS) {
      const uid = preset.sigils[slot.id];
      if (!isSigilSlotUnlocked(player, slot.id)) {
        // 未解放枠は保存内容と現在が同じ（謎の刻印など）なら問題なしとして扱う。
        if ((player.sigilEquips[slot.id] || null) !== (uid || null)) skippedSigils.push(slot.id);
        continue;
      }
      if (!uid) {
        player.sigilEquips[slot.id] = null;
        appliedSigils.push(slot.id);
        continue;
      }
      const inst = sigilByUid.get(uid);
      if (!inst || !inst.identified || inst.kind !== slot.kind || usedSigilUids.has(uid) ||
          (inst.sigilId === MYSTERY_SIGIL_ID && slot.id !== "passive1")) {
        skippedSigils.push(slot.id);
        continue;
      }
      // 同じ石が別枠に残っていたらそちらを空ける（二重装備にしない）。
      for (const otherId of SIGIL_SLOT_IDS) {
        if (otherId !== slot.id && player.sigilEquips[otherId] === uid) player.sigilEquips[otherId] = null;
      }
      player.sigilEquips[slot.id] = uid;
      usedSigilUids.add(uid);
      appliedSigils.push(slot.id);
    }
  }
  return { ok: true, preset, applied, skipped, appliedSigils, skippedSigils };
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
  // B-25：持ち込み上限の迂回経路にしない（moveToPouch と同じ上限を見る）。
  if (countInPouch(player, itemId) >= pouchItemLimit(itemId)) return false;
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
      if (isSafeId(id)) preset[id] = (preset[id] || 0) + 1;
    }
    return preset;
  }
  const preset = {};
  for (const [id, qty] of Object.entries(raw)) {
    const n = Math.floor(Number(qty));
    if (isSafeId(id) && n > 0) preset[id] = Math.min(n, MAX_POUCH_CAPACITY);
  }
  return preset;
}

// 現在のポーチ構成を目標構成として記憶する（手動編成・通常出撃開始時に呼ぶ）。
export function syncPouchPreset(player) {
  player.pouchPreset = normalizePouchPreset(null, player.pouch);
  return player.pouchPreset;
}

// ボックス→ポーチ移動。枠上限・ボックス在庫の範囲で最大 qty 個まで。
// 持ち込み上限のある消耗品（v1.0.07新規品）。B-25/A-06：上限の正はこの定数で、
// data/consumables.json 側の pouchLimit は二重管理のため v1.0.32 で削除した。
// 上限を変える場合はここだけを変える（図鑑・ポーチ表示もこの関数経由）。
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
  const unitPrice = consumableBuyPrice(item);
  // B-13：価格定義が欠損した品は0Gで買わせない。
  if (unitPrice <= 0) return { ok: false, msg: "この商品は現在購入できません" };
  const affordable = Math.floor(player.gold / unitPrice);
  const bought = Math.min(want, affordable);
  if (bought <= 0) return { ok: false, msg: "ゴールドが足りません" };
  player.gold -= unitPrice * bought;
  player.consumables[itemId] = (player.consumables[itemId] || 0) + bought;
  return { ok: true, qty: bought, cost: unitPrice * bought, item };
}

// 消耗品の売価：買値（全章固定）の半額（切り捨て）。
export function consumableSellPrice(item, player = null) {
  return consumableSellPriceFor(item);
}

// 道具屋・売る（消耗品）：売却対象はボックス在庫のみ。
// ポーチに入っている分は構造上売れない（誤売却防止）。
export function sellConsumable(player, itemId, qty, data) {
  const item = data.byId.consumables[itemId];
  if (!item) return { ok: false, msg: "アイテムが見つかりません" };
  const sellQty = Math.min(Math.max(0, Math.floor(Number(qty)) || 0), boxCount(player, itemId));
  if (sellQty <= 0) return { ok: false, msg: "ボックスに在庫がありません（ポーチ分は売却できません）" };
  const unitSellPrice = consumableSellPrice(item, player);
  if (unitSellPrice <= 0) return { ok: false, msg: "このアイテムは現在売却できません" };
  player.consumables[itemId] -= sellQty;
  const gained = unitSellPrice * sellQty;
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
  // B-24：売却額は強化段階・特性では増えない（現行仕様）。額は0以上の整数に
  // 丸め、確認ダイアログで売却額と「強化分は戻らない」ことを明示できるよう返す。
  const rawPrice = Number(inst.sellPrice ?? base?.sellPrice ?? 50);
  const gained = Number.isFinite(rawPrice) ? Math.max(0, Math.round(rawPrice)) : 50;
  if ((enhanceLv >= 1 || tier >= EQUIP_SELL_CONFIRM_TIER) && !opts.confirmed) {
    return { ok: false, needsConfirm: true, inst, base, enhanceLv, tier, sellPrice: gained };
  }
  player.gold += gained;
  player.inventory.splice(idx, 1);
  return { ok: true, gold: gained, inst, base };
}

// --- Guild Quest Logic ---
export function getQuestProgress(player, quest) {
  const active = isPlainObject(player.quests?.active) ? player.quests.active : {};
  const activeCount = Object.keys(active).length;
  const isActive = quest.id in active;
  const isCompleted = Boolean(player.quests?.completed?.[quest.id]);
  // 受注後カウント統一：納品系も受注後の獲得分（progress）のみ数える
  // B-15：エントリ形崩れ（null・progress欠損）でも例外・停滞にならない。
  const entry = isActive && isPlainObject(active[quest.id]) ? active[quest.id] : null;
  const current = entry ? toFiniteInt(entry.progress, 0, 0, MAX_COUNT) : 0;
  const owned = quest.type === "deliver" ? player.materials?.[quest.targetId] || 0 : current;
  const ready = isActive && current >= quest.required && owned >= quest.required;
  const canAccept = !isActive && (quest.repeatable || !isCompleted) && activeCount < MAX_ACTIVE_QUESTS;
  // B-26：受注できない理由を分けて返す（従来は一律「同時受注上限」だった）。
  // 章・解禁による受注制限は現行UI（全依頼表示）と合わせて設計判断のため
  // ここでは追加していない（要確認）。
  const acceptBlockReason = canAccept ? null
    : isActive ? "受注中です"
    : isCompleted && !quest.repeatable ? "達成済みの依頼です"
    : `同時受注は最大${MAX_ACTIVE_QUESTS}件までです`;
  return { isActive, isCompleted, current, owned, required: quest.required, ready, canAccept, acceptBlockReason };
}

export function acceptQuest(player, questId, data) {
  const quest = data.byId.quests[questId];
  if (!quest) return { ok: false, msg: "依頼が見つかりません" };
  const st = getQuestProgress(player, quest);
  if (!st.canAccept) return { ok: false, msg: st.acceptBlockReason || `同時受注は最大${MAX_ACTIVE_QUESTS}件までです` };
  player.quests.active[questId] = { progress: 0, acceptedAt: Date.now() };
  return { ok: true };
}

export function abandonQuest(player, questId) {
  delete player.quests.active[questId];
}

export function recordQuestKill(player, enemyId, data) {
  const updated = [];
  for (const [qid, rawEntry] of Object.entries(isPlainObject(player.quests?.active) ? player.quests.active : {})) {
    const q = data.byId.quests[qid];
    if (!q || q.type !== "hunt" || q.targetId !== enemyId) continue;
    // B-15：形崩れエントリはその場で正規化してから数える。
    const entry = isPlainObject(rawEntry) ? rawEntry : (player.quests.active[qid] = { progress: 0 });
    entry.progress = toFiniteInt(entry.progress, 0, 0, MAX_COUNT);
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
  for (const [qid, rawEntry] of Object.entries(isPlainObject(player.quests?.active) ? player.quests.active : {})) {
    const q = data.byId.quests[qid];
    if (!q || q.type !== "deliver") continue;
    const entry = isPlainObject(rawEntry) ? rawEntry : (player.quests.active[qid] = { progress: 0 });
    entry.progress = toFiniteInt(entry.progress, 0, 0, MAX_COUNT);
    const gain = toFiniteInt(materials?.[q.targetId], 0, 0, MAX_COUNT);
    if (gain > 0 && entry.progress < q.required) {
      entry.progress = Math.min(q.required, entry.progress + gain);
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
  for (const [qid, rawEntry] of Object.entries(isPlainObject(player.quests?.active) ? player.quests.active : {})) {
    const q = data.byId.quests[qid];
    if (!q || q.type !== "gather") continue;
    const entry = isPlainObject(rawEntry) ? rawEntry : (player.quests.active[qid] = { progress: 0 });
    entry.progress = toFiniteInt(entry.progress, 0, 0, MAX_COUNT);
    const gain = gains[q.targetId] || 0;
    if (gain > 0 && entry.progress < q.required) {
      entry.progress = Math.min(q.required, entry.progress + gain);
      updated.push({ quest: q, progress: entry.progress, done: entry.progress >= q.required });
    }
  }
  return updated;
}

// B-05：探索が中断されたまま（リロード・タイトル戻り等）再開したときの後始末。
// 採取クエスト進捗を開始時の控えへ戻し、消費済み食事の支払い額を返金する。
// EXP・撃破記録・討伐進捗は従来どおり残る（探索スナップショット保存は
// 設計判断が先のため未実装で、要確認として残す）。
export function recoverInterruptedExpedition(player) {
  const guard = player?.expeditionGuard;
  if (!isPlainObject(guard)) return { recovered: false, mealRefundGold: 0, rolledBack: [] };
  const rolledBack = [];
  const active = isPlainObject(player.quests?.active) ? player.quests.active : {};
  for (const [qid, before] of Object.entries(isPlainObject(guard.questProgress) ? guard.questProgress : {})) {
    const entry = active[qid];
    if (!isPlainObject(entry)) continue;
    const cur = toFiniteInt(entry.progress, 0, 0, MAX_COUNT);
    const target = Math.min(cur, toFiniteInt(before, 0, 0, MAX_COUNT));
    if (target < cur) {
      entry.progress = target;
      rolledBack.push(qid);
    }
  }
  const mealRefundGold = toFiniteInt(guard.mealRefundGold, 0, 0, 999999999);
  if (mealRefundGold > 0) player.gold = toFiniteInt(player.gold, 0, 0, 999999999) + mealRefundGold;
  delete player.expeditionGuard;
  return { recovered: true, mealRefundGold, rolledBack };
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
  const sellQty = Math.min(Math.max(0, Math.floor(qty) || 0), Math.floor(player.materials[itemId] || 0));
  if (sellQty <= 0) return { ok: false, msg: "所持していません" };
  const unitPrice = deliverySellPrice(item);
  if (unitPrice <= 0) return { ok: false, msg: "このアイテムは現在売却できません" };
  player.materials[itemId] -= sellQty;
  const gained = unitPrice * sellQty;
  player.gold += gained;
  return { ok: true, qty: sellQty, gold: gained };
}

// v1.0.26 換金品をまとめて売る（納品品・クラフト素材には触れない）。
export function sellAllValuables(player, data) {
  let qty = 0;
  let gold = 0;
  for (const item of data.materials || []) {
    if (item.kind !== "valuable") continue;
    const n = Math.floor(player.materials[item.id] || 0);
    if (n <= 0) continue;
    player.materials[item.id] = 0;
    qty += n;
    gold += deliverySellPrice(item) * n;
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

// 主職／サブ変更（v1.1第3段階、v1.2.03で本編クリア後解放・育成タブの転職へ移動）：
// 変更時はそのラインのSPを全返却する。
export const MAIN_JOB_CHANGE_COST = 100000;
export const SUB_LINE_CHANGE_COST = 50000;
export function changeMainJob(player, newJobId, data) {
  // v1.2.03 転職は本編クリア後のみ（迷宮解放と同じ基準）。
  if (!hasClearedMainStory(player)) return { ok: false, msg: "転職には鍵がかかっている。本編クリア（第10章「白紙の玉座」の主を倒す）で解放される。" };
  const line = data?.byId?.skillLines?.[newJobId];
  if (!line || line.category !== "main") return { ok: false, msg: "主職が見つかりません" };
  if (player.mainJobId === newJobId) return { ok: false, msg: "すでにその主職です" };
  if ((player.gold || 0) < MAIN_JOB_CHANGE_COST) return { ok: false, msg: `所持G不足（${MAIN_JOB_CHANGE_COST.toLocaleString("ja-JP")}G必要）` };
  player.gold -= MAIN_JOB_CHANGE_COST;
  const refunded = Math.max(0, Math.floor(player.lineSp?.[player.mainJobId] || 0));
  if (player.mainJobId) player.lineSp[player.mainJobId] = 0;
  player.mainJobId = newJobId;
  // オフハンドが新しい主職で持てないものなら外す（消さない）
  const offUid = player.equips?.offhand;
  if (offUid) {
    const inst = (player.inventory || []).find((x) => x.uid === offUid);
    const base = data.byId.equipments[inst?.baseId];
    const ok = base && canEquipOffhand(newJobId, base);
    if (!ok) player.equips.offhand = null;
  }
  return { ok: true, refunded, cost: MAIN_JOB_CHANGE_COST };
}
export function changeSubLine(player, index, newLineId, data) {
  if (!hasClearedMainStory(player)) return { ok: false, msg: "転職には鍵がかかっている。本編クリア（第10章「白紙の玉座」の主を倒す）で解放される。" };
  const line = data?.byId?.skillLines?.[newLineId];
  if (!line || line.category !== "sub") return { ok: false, msg: "サブが見つかりません" };
  if (!Array.isArray(player.subLineIds) || index < 0 || index >= player.subLineIds.length) return { ok: false, msg: "サブ枠が不正です" };
  if (player.subLineIds.includes(newLineId)) return { ok: false, msg: "すでに選んでいるサブです" };
  if ((player.gold || 0) < SUB_LINE_CHANGE_COST) return { ok: false, msg: `所持G不足（${SUB_LINE_CHANGE_COST.toLocaleString("ja-JP")}G必要）` };
  player.gold -= SUB_LINE_CHANGE_COST;
  const oldId = player.subLineIds[index];
  const refunded = Math.max(0, Math.floor(player.lineSp?.[oldId] || 0));
  if (oldId) player.lineSp[oldId] = 0;
  player.subLineIds[index] = newLineId;
  return { ok: true, refunded, cost: SUB_LINE_CHANGE_COST };
}
