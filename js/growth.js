export const STAT_KEYS = ["maxHp", "maxMp", "atk", "mag", "def", "spd", "tec", "luk"];

export const EQUIP_SLOTS = ["weapon", "offhand", "head", "body", "legs", "accessory"];

export const SLOT_LABELS = {
  weapon: "武器",
  offhand: "オフハンド",
  head: "頭",
  body: "胴",
  legs: "脚",
  accessory: "装飾",
};

export const STAT_LABELS = {
  maxHp: "HP",
  maxMp: "MP",
  atk: "攻撃",
  mag: "魔力",
  def: "防御",
  spd: "素早さ",
  tec: "技",
  luk: "運",
};

export const GROWTH_CONFIG = {
  // バランス再設計：基礎値を引き締め、HPではなく防御・耐爆・パリィ・
  // 回復・装甲解体で生き残る手応えにする（Lv1標準HP110〜140目安）
  baseStats: { maxHp: 90, maxMp: 35, atk: 14, mag: 14, def: 14, spd: 14, tec: 14, luk: 14 },
  apValuePerPoint: { maxHp: 5, maxMp: 3, atk: 1, mag: 1, def: 1, spd: 1, tec: 1, luk: 1 },
  // 初期AP5はキャラメイクの初期ボーナス5ptに集約する（作成時にallocApへ入る）
  initAp: 5,
  apPerLv: 3,
  apMilestoneStep: 5,
  apMilestoneBonus: 2,
  // 初期SP12は作成時にメイン職業へ自動投資され、自由SPは0で始まる
  initSp: 12,
  spPerLv: 3,
  spMilestoneStep: 5,
  spMilestoneBonus: 2,
};

// 装備強化（+1〜+5）：1段ごとに基礎ステータス+12%
export const ENHANCE_MAX = 5;
export const ENHANCE_RATE_PER_LV = 0.12;
// v1.0.33：経済の締め直しとして基礎コストを旧値の3倍にした。
// 実際の支払額は economy.js の ENHANCE_TIER_MULTIPLIERS（装備tier倍率）を掛ける。
export const ENHANCE_GOLD_COSTS = [600, 1590, 3780, 6720, 11760]; // index=現在の強化段階

export function calcNeedExp(lv) {
  const raw = 35 + 15 * lv + 8 * lv * lv + 0.15 * lv * lv * lv;
  return Math.round(raw / 10) * 10;
}

export function calcTotalAp(lv) {
  const milestones = Math.floor(lv / GROWTH_CONFIG.apMilestoneStep);
  return GROWTH_CONFIG.initAp + (lv - 1) * GROWTH_CONFIG.apPerLv + milestones * GROWTH_CONFIG.apMilestoneBonus;
}

export function calcTotalSp(lv, bonusSp = 0) {
  const milestones = Math.floor(lv / GROWTH_CONFIG.spMilestoneStep);
  return GROWTH_CONFIG.initSp + (lv - 1) * GROWTH_CONFIG.spPerLv + milestones * GROWTH_CONFIG.spMilestoneBonus + (bonusSp || 0);
}

// B-20：負値・小数・NaNが混ざっても使用量が水増し／目減りしないよう、
// 0以上の整数だけを集計する（移行時正規化と二重の入口防御）。
function usedPoints(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function calcUsedAp(allocAp = {}) {
  if (!allocAp || typeof allocAp !== "object") return 0;
  return STAT_KEYS.reduce((sum, k) => sum + usedPoints(allocAp[k]), 0);
}

export function calcUsedSp(lineSp = {}) {
  if (!lineSp || typeof lineSp !== "object") return 0;
  return Object.values(lineSp).reduce((sum, v) => sum + usedPoints(v), 0);
}

// 旧数値で振り済みの既存セーブでも残り表示がマイナスにならないようクランプする
// （振り済み分を剥奪はしない。レベルが上がれば再び振れるようになる）
export function calcFreeAp(player) {
  if (!player) return 0;
  const lv = Math.max(1, Math.floor(Number(player.lv)) || 1);
  return Math.max(0, calcTotalAp(lv) - calcUsedAp(player.allocAp));
}

export function calcFreeSp(player) {
  if (!player) return 0;
  const lv = Math.max(1, Math.floor(Number(player.lv)) || 1);
  const bonusSp = Math.max(0, Math.floor(Number(player.bonusSp)) || 0);
  return Math.max(0, calcTotalSp(lv, bonusSp) - calcUsedSp(player.lineSp));
}

// --- キャラメイク初期ボーナス（合計5pt） ---
export const START_BONUS_POINTS = 5;

export const RECOMMENDED_START_BONUS = {
  job_sword_saint: { atk: 2, tec: 2, spd: 1 },
  job_heavy_knight: { maxHp: 2, def: 2, atk: 1 },
  job_sage: { mag: 3, maxMp: 1, tec: 1 },
  job_assassin: { atk: 2, spd: 2, tec: 1 },
  job_gambler: { luk: 3, atk: 1, maxMp: 1 },
  main_greatsword: { atk: 3, maxHp: 2 },
  main_sniper: { tec: 2, atk: 2, luk: 1 },
  main_monk: { atk: 2, spd: 2, maxHp: 1 },
  main_dual_swords: { atk: 2, tec: 2, spd: 1 },
  main_dragoon: { atk: 2, spd: 2, maxHp: 1 },
  main_magic_swordsman: { atk: 2, mag: 2, tec: 1 },
  main_onmyoji: { mag: 2, tec: 2, maxMp: 1 },
  main_mage: { mag: 3, maxMp: 2 },
};

export function getRecommendedStartBonus(mainJobId) {
  const base = RECOMMENDED_START_BONUS[mainJobId] || { atk: 2, maxHp: 1, def: 1, spd: 1 };
  return Object.fromEntries(STAT_KEYS.map((k) => [k, base[k] || 0]));
}

// 入力を8項目・合計5pt以内に整える。fillToFull=true なら未振り分を
// おすすめ配分の優先順で埋め、5ptを無駄にしない。
export function normalizeStartBonus(input, mainJobId, { fillToFull = false } = {}) {
  const out = Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
  let total = 0;
  for (const k of STAT_KEYS) {
    const v = Math.max(0, Math.floor(Number(input?.[k]) || 0));
    const take = Math.min(v, START_BONUS_POINTS - total);
    out[k] = take;
    total += take;
  }
  if (fillToFull && total < START_BONUS_POINTS) {
    const rec = getRecommendedStartBonus(mainJobId);
    const order = STAT_KEYS.filter((k) => rec[k] > 0).sort((a, b) => rec[b] - rec[a]);
    for (const k of [...order, ...STAT_KEYS]) {
      while (total < START_BONUS_POINTS && out[k] < (rec[k] || 0)) {
        out[k] += 1;
        total += 1;
      }
      if (total >= START_BONUS_POINTS) break;
    }
    // おすすめ枠を超えても残る場合は攻撃へ寄せる（通常はここに来ない）
    if (total < START_BONUS_POINTS) out.atk += START_BONUS_POINTS - total;
  }
  return out;
}

export function calcStartBonusUsed(bonus) {
  return STAT_KEYS.reduce((sum, k) => sum + Math.max(0, Math.floor(Number(bonus?.[k]) || 0)), 0);
}

export function gainExp(player, gainedExp) {
  player.exp += gainedExp;
  const leveledUp = [];
  while (player.exp >= calcNeedExp(player.lv)) {
    player.exp -= calcNeedExp(player.lv);
    player.lv += 1;
    leveledUp.push(player.lv);
  }
  return leveledUp;
}

function addEffect(effects, key, value) {
  if (typeof value === "boolean") {
    effects[key] = Boolean(effects[key] || value);
  } else if (typeof value === "number") {
    effects[key] = (effects[key] || 0) + value;
  }
}

export function collectLineUnlocks(player, data) {
  // B-08：サブ職IDの重複・主職との重複でステータス／常在効果を二重加算しない。
  const lineIds = [...new Set([player.mainJobId, ...(Array.isArray(player.subLineIds) ? player.subLineIds : [])].filter(Boolean))];
  const activeSkillIds = [];
  const triggerSkillIds = [];
  const lineStats = Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
  const effects = {};

  for (const lineId of lineIds) {
    const line = data.byId.skillLines[lineId];
    if (!line) continue;
    const spent = usedPoints(player.lineSp?.[lineId]);

    if (line.baseBonus) {
      for (const [k, v] of Object.entries(line.baseBonus)) {
        if (k in lineStats) lineStats[k] += v;
      }
    }

    for (const node of line.nodes) {
      if (spent < node.reqSp) continue;
      // effects は kind を問わず収集する（鉄壁38pt「不落」は反応＋常在軽減の複合ノード）
      if (node.effects) {
        for (const [k, v] of Object.entries(node.effects)) {
          addEffect(effects, k, v);
        }
      }
      if (node.kind === "stat" && node.stats) {
        for (const [k, v] of Object.entries(node.stats)) {
          if (k in lineStats) lineStats[k] += v;
        }
      } else if (node.kind === "active" && node.skillId) {
        if (!activeSkillIds.includes(node.skillId)) activeSkillIds.push(node.skillId);
        // 錬金術12ptのように1ノードで複数アクティブを習得するケース
        for (const extraId of node.extraSkillIds || []) {
          if (!activeSkillIds.includes(extraId)) activeSkillIds.push(extraId);
        }
      } else if (node.kind === "trigger" && node.skillId) {
        if (!triggerSkillIds.includes(node.skillId)) triggerSkillIds.push(node.skillId);
      }
    }
  }

  return { activeSkillIds, triggerSkillIds, lineStats, effects };
}

// オフハンド最小形（v1.1第3段階）：持てるものは職で決まる。
export const OFFHAND_WEAPON_TYPES = {
  main_dual_swords: ["sword"], job_assassin: ["dagger"],
  main_mage: ["grimoire"], main_onmyoji: ["ritual"],
};
export function canEquipOffhand(mainJobId, eq) {
  if (!eq) return false;
  if (eq.slot === "offhand") {
    if (eq.offhandKind === "shield") return mainJobId === "job_heavy_knight";
    if (eq.offhandKind === "jugu") return mainJobId === "main_onmyoji";
    return true; // 指輪・腕輪は全職共通
  }
  if (eq.slot === "weapon") return (OFFHAND_WEAPON_TYPES[mainJobId] || []).includes(eq.weaponType);
  return false;
}

export function resolveEquipmentInstance(inst, data) {
  if (!inst) return null;
  const base = data.byId.equipments[inst.baseId];
  if (!base) return null;
  const enhanceLv = Math.max(0, Math.min(ENHANCE_MAX, Math.floor(inst.enhanceLv || 0)));
  const enhanceMult = 1 + ENHANCE_RATE_PER_LV * enhanceLv;
  const stats = {};
  for (const k of STAT_KEYS) {
    const raw = (base.stats?.[k] || 0) + (inst.bonusStats?.[k] || 0);
    // 強化は正の基礎ステータスにのみ乗る（SPDマイナス等の弱点は据え置き）
    const val = raw > 0 ? Math.round(raw * enhanceMult) : raw;
    if (val !== 0) stats[k] = val;
  }
  const traits = [...(base.traits || []), ...(inst.traits || [])];
  const slot = inst.slot === "armor" ? "body" : (base.slot || inst.slot);
  return {
    ...inst,
    baseName: base.name,
    enhanceLv,
    name: `${inst.name || base.name}${enhanceLv > 0 ? ` +${enhanceLv}` : ""}`,
    slot,
    weaponType: base.weaponType || null,
    icon: base.icon || null,
    flavor: base.flavor || null,
    tier: base.tier,
    rarity: inst.rarity || base.rarity || (base.tier >= 3 ? "epic" : base.tier >= 2 ? "rare" : "common"),
    plus: inst.plus || 0,
    sellPrice: inst.sellPrice ?? base.sellPrice ?? 50,
    stats,
    traits,
  };
}

export function computePlayerBuild(player, data, options = {}) {
  const { allocOverride = null, equipsOverride = null, tempEquipPreview = null, buffs = [], meal = null, hpRate = null } = options;
  const alloc = allocOverride || player.allocAp || {};
  const equipsMap = equipsOverride || player.equips || {};
  const unlocks = collectLineUnlocks(player, data);
  const effects = { ...unlocks.effects };

  const stats = {};
  for (const k of STAT_KEYS) {
    stats[k] =
      GROWTH_CONFIG.baseStats[k] +
      (alloc[k] || 0) * GROWTH_CONFIG.apValuePerPoint[k] +
      (unlocks.lineStats[k] || 0);
  }

  const APTITUDE={job_sword_saint:["sword"],job_heavy_knight:["sword","spear"],job_sage:["staff"],job_assassin:["dagger"],job_gambler:["dagger","sword"],main_greatsword:["greatsword"],main_sniper:["crossbow"],main_monk:["fist"],main_dual_swords:["sword"],main_dragoon:["spear"],main_magic_swordsman:["magic_sword"],main_onmyoji:["fan","ritual"],main_mage:["grimoire"]};
  let equippedWeaponType=null;
  let equipDef = 0; // 不惜身命: 装備分の防御は変換対象から除外する
  const invByUid = Object.fromEntries((player.inventory || []).filter((it) => it && typeof it === "object").map((it) => [it.uid, it]));
  const seenEquipUids = new Set();
  for (const slot of EQUIP_SLOTS) {
    let resolved = null;
    if (tempEquipPreview && (tempEquipPreview.slot === slot || (slot === "offhand" && tempEquipPreview.slot === "weapon" && tempEquipPreview._previewOffhand))) {
      resolved = tempEquipPreview;
    } else {
      const uid = equipsMap[slot];
      if (uid) resolved = resolveEquipmentInstance(invByUid[uid], data);
    }
    if (!resolved) continue;
    // B-09：同一UIDの複数スロット装着・部位不一致の装着は二重加算しない。
    const resolvedSlot = resolved.slot === "armor" ? "body" : resolved.slot;
    const isOffhandWeapon = slot === "offhand" && resolvedSlot === "weapon";
    if (resolvedSlot !== slot && !isOffhandWeapon) continue;
    if (slot === "offhand" && !canEquipOffhand(player.mainJobId, resolved)) continue;
    if (resolved.uid) {
      if (seenEquipUids.has(resolved.uid)) continue;
      seenEquipUids.add(resolved.uid);
    }
    if (slot==="weapon") equippedWeaponType=resolved.weaponType;
    const statRate = isOffhandWeapon ? 0.3 : 1.0; // 左手武器は全ステータス30%反映
    for (const [k, v] of Object.entries(resolved.stats || {})) {
      const val = Math.round(v * statRate);
      if (k in stats) stats[k] += val;
      if (k === "def") equipDef += val;
    }
    for (const tr of resolved.traits || []) {
      addEffect(effects, tr.type, tr.value);
    }
  }

  if (effects.lukFlat) stats.luk += effects.lukFlat;
  if (effects.maxHpRate) stats.maxHp = Math.round(stats.maxHp * (1 + effects.maxHpRate));
  if (effects.maxMpRate) stats.maxMp = Math.round(stats.maxMp * (1 + effects.maxMpRate));

  // 食事（1探索バフ）：街の食事処で注文し、出発時に自動適用されて探索終了まで有効
  if (meal?.effects) {
    const me = meal.effects;
    if (me.maxHpRate) stats.maxHp = Math.round(stats.maxHp * (1 + me.maxHpRate));
    if (me.atkRate) stats.atk = Math.round(stats.atk * (1 + me.atkRate));
    if (me.magRate) stats.mag = Math.round(stats.mag * (1 + me.magRate));
    if (me.defRate) stats.def = Math.round(stats.def * (1 + me.defRate));
    if (me.spdRate) stats.spd = Math.round(stats.spd * (1 + me.spdRate));
    if (me.tecRate) stats.tec = Math.round(stats.tec * (1 + me.tecRate));
    if (me.allMitFlat) addEffect(effects, "allMitFlat", me.allMitFlat);
    if (me.physMitFlat) addEffect(effects, "physMitFlat", me.physMitFlat);
    if (me.evadeFlat) addEffect(effects, "evadeFlat", me.evadeFlat);
    if (me.critBonus) addEffect(effects, "critBonus", me.critBonus);
    if (me.statusRateBonus) addEffect(effects, "statusRateBonus", me.statusRateBonus);
    if (me.accBonus) addEffect(effects, "accBonus", me.accBonus);
    if (me.extraDropBonus) addEffect(effects, "extraDropBonus", me.extraDropBonus);
    if (me.dropRateMult) addEffect(effects, "dropRateMult", me.dropRateMult);
    if (me.mpRegenBonus) addEffect(effects, "mpRegenBonus", me.mpRegenBonus);
  }

  let defOverride = null;
  let lostDefToAtk = 0;
  let convertNonEquipDef = false; // 不惜身命（捨身48pt）
  let spdRateBuff = 0;
  let defRateBuff = 0;
  let defFlatBuff = 0; // 不落の要塞（鉄壁70pt）の累積防御
  let atkMultBuff = 1.0;
  let spdMultBuff = 1.0;
  let atkRateBuff = 0;
  let magRateBuff = 0;

  for (const b of buffs) {
    if (b.overrideDefTo != null) {
      defOverride = b.overrideDefTo;
      if (b.convertLostDefToAtk) lostDefToAtk = Math.max(lostDefToAtk, b.convertLostDefToAtk);
    }
    if (b.spdRate) spdRateBuff += b.spdRate;
    if (b.defRate) defRateBuff += b.defRate;
    if (b.defFlat) defFlatBuff += b.defFlat;
    if (b.atkMult) atkMultBuff *= b.atkMult;
    if (b.spdMult) spdMultBuff *= b.spdMult;
    if (b.allMitFlat) addEffect(effects, "allMitFlat", b.allMitFlat);
    if (b.counterMultBonus) addEffect(effects, "counterMultBonus", b.counterMultBonus);
    if (b.counterDelay) addEffect(effects, "counterDelay", b.counterDelay);
    if (b.evadeFlat) addEffect(effects, "evadeFlat", b.evadeFlat);
    if (b.dmgMultBonus) addEffect(effects, "dmgMultBonus", b.dmgMultBonus);
    if (b.physDmgMult) addEffect(effects, "physDmgMult", b.physDmgMult);
    if (b.magicalDmgMult) addEffect(effects, "magicalDmgMult", b.magicalDmgMult);
    if (b.atkRate) atkRateBuff += b.atkRate;
    if (b.magRate) magRateBuff += b.magRate;
    if (b.defPenBonus) addEffect(effects, "defPen", b.defPenBonus);
    if (b.nextFreeMp) effects.nextFreeMp = true;
    if (b.nextMpHalf) effects.nextMpHalf = true;
    if (b.critBonus) addEffect(effects, "critBonus", b.critBonus);
    if (b.convertNonEquipDefToAtk) convertNonEquipDef = true;
  }

  // 不落の要塞の累積防御は素防御に加算してから割合バフ・変換判定へ。
  // 装備分ではないため、不惜身命の変換対象に入る（防御→攻撃へ変換される）。
  if (defFlatBuff) stats.def += defFlatBuff;
  // DEF割合バフ（堅牢の守り等）は現在DEFに乗せてから変換・固定判定へ。
  if (defRateBuff !== 0) stats.def = Math.max(1, Math.round(stats.def * (1 + defRateBuff)));
  const preConvertDef = Math.max(1, stats.def);
  const preConvertTec = Math.max(1, stats.tec);

  if (convertNonEquipDef) {
    // 不惜身命: 装備分（防御割合バフ込み）を残し、それ以外の防御を0にして攻撃へ加算。
    // 鋼の変換（defToAtkRatio）とは二重取りしない（else-if で排他）。
    const keepDef = Math.max(0, Math.round(equipDef * (1 + defRateBuff)));
    const converted = Math.max(0, preConvertDef - keepDef);
    stats.def = Math.max(1, preConvertDef - converted);
    stats.atk += converted;
    effects._defConvertedAtk = converted;
    effects._fushikiActive = true;
  } else if (defOverride !== null) {
    const lost = Math.max(0, preConvertDef - defOverride);
    stats.def = defOverride;
    stats.atk += Math.round(lost * lostDefToAtk);
    effects._defConvertedAtk = Math.round(lost * lostDefToAtk);
  } else if (effects.defToAtkRatio) {
    stats.atk += Math.round(preConvertDef * effects.defToAtkRatio);
  }

  if (effects.tecToAtkRatio) {
    stats.atk += Math.round(preConvertTec * effects.tecToAtkRatio);
  }

  // 死線の暴竜（捨身38pt常在）: HP20%以下で攻撃・速2倍。防御デバフなし。
  // 不惜身命の防御→攻撃加算より後に乗る（変換後の攻撃が2倍になる）。
  // 不落（鉄壁38pt）: HP50%以下で全被ダメージ軽減
  if (effects.lowHpAllMitFlat && hpRate != null && hpRate <= 0.50) {
    addEffect(effects, "allMitFlat", effects.lowHpAllMitFlat);
    effects._lowHpMitActive = true;
  }
  if (effects.lowHpDragon && hpRate != null && hpRate <= 0.20) {
    atkMultBuff *= 2.0;
    spdMultBuff *= 2.0;
    effects.dragonActive = true;
  }
  // 暴竜化等の倍率バフは変換後の最終値へ乗算する（攻撃×2 / 速×2）。
  if (atkRateBuff !== 0) stats.atk = Math.round(stats.atk * (1 + atkRateBuff));
  if (magRateBuff !== 0) stats.mag = Math.round(stats.mag * (1 + magRateBuff));
  // 竜の血脈: 槍装備時、速の15%を攻撃に加算
  if (effects.spearSpdToAtk && equippedWeaponType === "spear") {
    stats.atk += Math.round(stats.spd * effects.spearSpdToAtk);
  }
  // 双剣士36pt: HP70%以上で速+10%・回避+5%
  if (hpRate != null && hpRate >= 0.70) {
    if (effects.highHpSpdRate) stats.spd = Math.round(stats.spd * (1 + effects.highHpSpdRate));
    if (effects.highHpEvade) addEffect(effects, "evadeFlat", effects.highHpEvade);
  }
  if (atkMultBuff !== 1.0) stats.atk = Math.round(stats.atk * atkMultBuff);
  if (spdRateBuff !== 0) {
    stats.spd = Math.max(1, Math.round(stats.spd * (1 + spdRateBuff)));
  }
  if (spdMultBuff !== 1.0) stats.spd = Math.max(1, Math.round(stats.spd * spdMultBuff));

  const apt=APTITUDE[player.mainJobId]||[];
  const aptitudePenalty=Boolean(equippedWeaponType && apt.length && !apt.includes(equippedWeaponType));
  if (aptitudePenalty) stats.atk=Math.max(1,Math.floor(stats.atk*0.75));
  effects.aptitudePenalty=aptitudePenalty;
  for (const k of STAT_KEYS) {
    stats[k] = Math.max(1, Math.round(stats[k]));
  }

  return {
    stats,
    effects,
    activeSkillIds: unlocks.activeSkillIds,
    triggerSkillIds: unlocks.triggerSkillIds,
  };
}

// 育成画面の直接振り（-5/-1/+1/+5）。不足分・下限は自動で丸め、
// 実際に反映された増減量を返す。呼び出し側で即セーブする。
export function allocateAp(player, stat, delta) {
  if (!player || !STAT_KEYS.includes(stat)) return 0;
  if (!player.allocAp || typeof player.allocAp !== "object") player.allocAp = Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
  // B-20：小数・NaNのdeltaや負の現在値でポイントが水増ししないよう整数化する。
  const cur = usedPoints(player.allocAp[stat]);
  const step = Math.trunc(Number(delta));
  let applied = 0;
  if (Number.isFinite(step) && step > 0) {
    const free = calcFreeAp(player);
    applied = Math.max(0, Math.min(step, free));
  } else if (Number.isFinite(step) && step < 0) {
    applied = -Math.min(-step, cur);
  }
  player.allocAp[stat] = cur + applied;
  return applied;
}
