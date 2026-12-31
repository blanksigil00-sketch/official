import {
  BONUS_SLOTS,
  calcActionValue,
  calcAttack,
  calcDropRate,
  calcExtraDropChance,
  calcMpRegen,
  calcStatusChance,
  calcTriggerChance,
  clamp,
  ELEMENT_LABELS,
  predictTurnOrder,
  rescaleAV,
} from "./calc.js";
import { SIGIL_MAX_OWNED, computePlayerBuild, gainExp, rollSigilDef } from "./growth.js";
import { checkPendingScenarios, createSigilInstance, grantMysterySigil, recordQuestKill } from "./state.js";
import { LABYRINTH_SIGIL_DROP_RATE, addPendingLoot, labyrinthTierDef, rollValuable, virtualClearKey, virtualReward } from "./expedition.js";
import { chapterGoldScale } from "./economy.js";
import { resolveEffectKind, isUltimateSkill } from "./effectKinds.js";

// ============================================================================
// リアルタイム「ジャストパリィ（PS防御）」
// 1x（通常速度）でのみ、敵のダメージ攻撃の着弾にタイミングを合わせて
// 予兆中に画面をタップ（またはSpace/P）すると発動する。2x/3x（周回モード）では予兆フェーズ
// 自体を完全スキップする。判定は JUST / MISS（早押しロック＆カウンター）/
// 見送りの3択のみ（GOOD判定なし）。タイミング計測と入力受付は main.js が
// 担い、ここでは分類・判定・効果適用の純粋ロジックだけを持つ
// （ヘッドレス／sim経路では justParry 結果が渡されず、常に見送り扱い）。
// 調整はこの定数オブジェクトの数値だけを変えればよい。
// ============================================================================
export const JUST_PARRY_CONFIG = {
  // 攻撃種別ごとのアプローチ時間（予兆リング発生→着弾まで）の抽選範囲。
  // 攻撃ごとにこの範囲からランダムに引く（設定画面の説明と一致させる）。
  approachMsRange: { fast: [360, 520], standard: [380, 760], heavy: [540, 860] },
  justWindowMs: 65, // 通常攻撃・スキル: |diff| <= 65ms でJUST
  bossSureHitWindowMs: 55, // ボス必中大技: |diff| <= 55ms でJUST
  justMitigation: 0.75, // JUST時の被ダメージ軽減（既存軽減と乗算）
  justMitigationCap: 0.9, // 既存軽減と合わせた合計軽減の上限
  justCounterMult: 0.35, // 必中軽反撃の基礎倍率
  justCounterScaling: { atk: 0.5, tec: 0.4 }, // 軽反撃の参照能力
  justMpRecover: 3,
  justArmorBreak: 1,
  justStatusRateMult: 1.0, // JUST時の状態異常付与率の倍率（半減は撤去済みで等倍）
  counterHitMult: 2.0, // MISS（早押し）時の最終被ダメージ倍率
  postAttackInputLockMs: 220, // 着弾・解決後の入力吸収ロック（全画面タップオーバーレイ残置時間）
  hitStopMs: 100, // JUST成功時のヒットストップ
};

// 敵の次手がジャストパリィ対象のダメージ攻撃なら分類を返す。
// 非攻撃（回復・バフ消去・防御・タメ）や継続ダメージは null。
// 分類基準:
//   heavy    … isUltimate / isHeavy / タメ強化中（chargeBonus>0）の攻撃。
//              ボスの必中大技（isBoss && sureHit）は判定幅が狭くなる。
//   fast     … 重撃でなく avWeight <= 0.90 の軽攻撃（高速獣・軽撃）。
//   standard … それ以外の通常攻撃・スキル。
export function classifyJustParryAttack(intent, enemy = {}) {
  if (!intent || !intent.damageType) return null;
  if (["heal", "dispel", "guard", "charge"].includes(intent.kind)) return null;
  const charged = (enemy.chargeBonus || 0) > 0;
  const bossSureHit = Boolean((enemy.isBoss || intent.bossSureHit) && intent.sureHit);
  let tier = "standard";
  if (intent.isUltimate || intent.isHeavy || charged) tier = "heavy";
  else if ((intent.avWeight ?? 1.0) <= 0.9) tier = "fast";
  return {
    tier,
    bossSureHit,
    approachMs: Math.round(
      JUST_PARRY_CONFIG.approachMsRange[tier][0] +
        Math.random() * (JUST_PARRY_CONFIG.approachMsRange[tier][1] - JUST_PARRY_CONFIG.approachMsRange[tier][0])
    ),
    windowMs: bossSureHit ? JUST_PARRY_CONFIG.bossSureHitWindowMs : JUST_PARRY_CONFIG.justWindowMs,
  };
}

// 入力時刻と着弾時刻の差 diffMs（負=早押し）から判定する。
// "just" 成功 / "miss" 早押しロック＆カウンター / "late" 遅押し＝見送り。
export function judgeJustParryInput(diffMs, windowMs = JUST_PARRY_CONFIG.justWindowMs) {
  if (diffMs < -windowMs) return "miss";
  if (diffMs <= windowMs) return "just";
  return "late";
}

// 次のステップが敵のダメージ攻撃になる場合、その分類を返す（副作用なし）。
// スキル版パリィ構え中・敵スタン中・毒で敵が倒れる場合は対象外（null）。
// 速度・設定・画面状態の条件は呼び出し側（main.js）で判定する。
export function getPendingEnemyAttack(battle, player, data) {
  if (!battle || battle.phase === "victory" || battle.phase === "defeat") return null;
  if (battle.player.parryStance) return null; // スキル版パリィを優先実行
  if (allEnemiesDead(battle) || battle.player.hp <= 0) return null;
  const { pUnit, eUnits, build } = getLiveUnits(battle, player, data);
  // 次の行動者を全ユニットから決める（AV同値はSPD、次にプレイヤー優先）。
  const candidates = [
    { unit: pUnit, isPlayer: true },
    ...eUnits.filter((u) => u.hp > 0).map((u) => ({ unit: u, isPlayer: false })),
  ].sort((a, b) =>
    a.unit.av !== b.unit.av ? a.unit.av - b.unit.av
    : b.unit.spd !== a.unit.spd ? b.unit.spd - a.unit.spd
    : a.isPlayer === b.isPlayer ? String(a.unit.id).localeCompare(String(b.unit.id))
    : a.isPlayer ? -1 : 1);
  const next = candidates[0];
  if (!next || next.isPlayer) return null;
  const enemy = battle.enemies[next.unit.enemyIndex];
  if (!enemy || enemy.statuses?.stun) return null;
  // 継続ダメージで敵ターン開始時に倒れるなら攻撃は来ない。
  {
    const dotBase = battle.isTraining ? TRAINING_REF_HP : enemy.maxHp;
    let dotTotal = 0;
    for (const statusId of ["poison", "burn", "frost", "gale", "pressure", "confusion", "peel", "oblivion"]) {
      const st = enemy.statuses?.[statusId];
      if (st) dotTotal += Math.max(1, Math.round(dotBase * (st.dotHpRate || 0.06)));
    }
    if (dotTotal > 0 && enemy.hp - dotTotal <= 0) return null;
  }
  const intent = enemy.nextIntent || enemy.skills[0];
  const cls = classifyJustParryAttack(intent, enemy);
  if (!cls) return null;
  cls.windowMs += build.effects.justParryWindowBonusMs || 0;
  return { ...cls, intent, enemyIndex: enemy.enemyIndex, enemyName: enemy.name };
}

// JUST時の被ダメージ倍率。既存の定数軽減（防御態勢・耐性・耐爆等、
// calcAttack 内の flatMit）と乗算し、合計軽減が上限を超えないよう丸める。
export function justParryDamageMult(build, intent) {
  const fx = build?.effects || {};
  let flatMult = 1.0;
  if (fx.allMitFlat) flatMult *= Math.max(0.15, 1 - fx.allMitFlat);
  if (intent?.damageType === "physical" && fx.physMitFlat) flatMult *= Math.max(0.25, 1 - fx.physMitFlat);
  if (intent?.damageType === "magical" && fx.magMitFlat) flatMult *= Math.max(0.25, 1 - fx.magMitFlat);
  if (intent?.isHeavy && fx.heavyMitFlat) flatMult *= 1 - clamp(0, 0.7, fx.heavyMitFlat);
  const justMult = 1 - JUST_PARRY_CONFIG.justMitigation;
  const capMult = (1 - JUST_PARRY_CONFIG.justMitigationCap) / Math.max(0.01, flatMult);
  return Math.max(justMult, capMult);
}


// ============================================================================
// 訓練場（訓練木馬）: 火力検証・ジャストパリィ練習専用モード。
// 訓練木馬は data/enemies.json には登録せず、ここで専用定義を生成する
// （図鑑・通常エンカウントから完全除外）。battle.isTraining フラグで
// 報酬・進行・記録を隔離し、ポーチ／状態はスナップショットから復元する。
// ============================================================================
export const TRAINING_MODES = {
  normal: { id: "dummy_normal", label: "通常木馬", desc: "最大単発・累計・DPS計測（固定1ダメ小突き）" },
  armored: { id: "dummy_armored", label: "重装甲木馬", desc: "装甲3・模擬タメ予兆つき（破甲・予兆解除の検証）" },
  parry: { id: "dummy_parry_bot", label: "模擬戦人形", desc: "ジャストパリィ練習（自動1x・誤差ms表示）" },
};
export const TRAINING_DEF_CHOICES = {
  soft: { label: "柔 DEF10", def: 10 },
  standard: { label: "標準 DEF40", def: 40 },
  hard: { label: "硬 DEF90", def: 90 },
};
export const TRAINING_HP_PRESETS = [100, 30, 15];
// v1.2.05：訓練詳細で木馬の弱点属性を設定できる（なし＋7属性）。
// 弱点倍率は通常敵と同じ140%（calc.js elementMultiplier、isBoss=false）。
// 耐性設定は付けない。設定は訓練セッション内だけに効く。
export function normalizeTrainingWeakElement(v) {
  return ELEMENT_LABELS[v] ? v : null;
}
export const TRAINING_PARRY_PATTERNS = {
  rotate: "ローテ", random: "ランダム", fast: "速攻のみ", standard: "標準のみ", heavy: "ディレイのみ",
};
// 毒・起爆など最大HP依存ダメージの基準HP（実質無限HPのまま数値が暴れないよう
// 終盤ボス級のHPで換算する）。
export const TRAINING_REF_HP = 10000;

const TRAINING_POKE = { id: "dummy_poke", name: "木馬の小突き", intent: "物理", damageType: "physical",
  scaling: { atk: 1.0 }, mult: 1.0, avWeight: 1.0, weight: 1, fixedDamage: 1, sureHit: true };
const TRAINING_CHARGE = { id: "dummy_charge", name: "模擬タメ予兆", intent: "タメ", kind: "charge",
  chargeDmgBonus: 0, nextSkillId: "dummy_heavy", avWeight: 1.0, weight: 1 };
const TRAINING_HEAVY = { id: "dummy_heavy", name: "木馬の重撃（模擬）", intent: "強撃", damageType: "physical",
  scaling: { atk: 1.0 }, mult: 1.0, avWeight: 1.1, weight: 1, fixedDamage: 10, sureHit: true, isHeavy: true };
const TRAINING_PARRY_SKILLS = {
  fast: { id: "dummy_parry_fast", name: "速攻の斬撃", intent: "物理・速攻", damageType: "physical",
    scaling: { atk: 1.0 }, mult: 1.0, avWeight: 0.8, weight: 1, fixedDamage: 15, sureHit: true },
  standard: { id: "dummy_parry_standard", name: "標準の斬撃", intent: "物理", damageType: "physical",
    scaling: { atk: 1.0 }, mult: 1.0, avWeight: 1.0, weight: 1, fixedDamage: 15, sureHit: true },
  heavy: { id: "dummy_parry_heavy", name: "ディレイ大技", intent: "強撃・必中", damageType: "physical",
    scaling: { atk: 1.0 }, mult: 1.0, avWeight: 1.1, weight: 1, fixedDamage: 15, sureHit: true,
    isHeavy: true, isUltimate: true, bossSureHit: true },
};

export function createTrainingDummyDef(mode = "normal", defChoice = "standard", weakElement = null) {
  const weak = normalizeTrainingWeakElement(weakElement);
  const base = {
    tag: "訓練用", asset: "dummy_normal", isBoss: false, isTrainingDummy: true,
    elementWeak: weak, elementResist: null,
    lv: 1, exp: 0, gold: 0, maxArmor: 0, armorPhysMit: 0,
    delayRes: 0, statusRes: { poison: 0, stun: 0 },
    drops: [],
    stats: { maxHp: 999999, maxMp: 999, atk: 1, mag: 1, def: 40, spd: 40, tec: 10, luk: 1 },
  };
  const weakTag = weak ? `・弱点${ELEMENT_LABELS[weak]}` : "";
  if (mode === "armored") {
    return { ...base, id: "dummy_armored", asset: "dummy_armored", name: "重装甲木馬", tag: `訓練用・装甲3${weakTag}`,
      maxArmor: 3, armorPhysMit: 0.6,
      stats: { ...base.stats, def: 55 },
      skills: [TRAINING_POKE, TRAINING_CHARGE, TRAINING_HEAVY] };
  }
  if (mode === "parry") {
    return { ...base, id: "dummy_parry_bot", asset: "dummy_parry_bot", name: "模擬戦人形", tag: `訓練用・ジャストパリィ練習${weakTag}`,
      stats: { ...base.stats, def: 40 },
      skills: Object.values(TRAINING_PARRY_SKILLS) };
  }
  const def = TRAINING_DEF_CHOICES[defChoice]?.def ?? 40;
  return { ...base, id: "dummy_normal", name: "訓練木馬", tag: `訓練用・防御${def}${weakTag}`,
    stats: { ...base.stats, def }, skills: [TRAINING_POKE] };
}

function freshTrainingMetrics() {
  return {
    maxHit: 0, totalDamage: 0, playerActions: 0, elapsedAv: 0,
    parryTotal: 0, parryJustCount: 0, parryMissCount: 0,
    parryStreak: 0, parryMaxStreak: 0,
    lastParryJudge: null, lastParryDiffMs: null,
    intentIdx: 0,
  };
}

// 訓練開始前のプレイヤー状態を退避する（終了・リセットで完全復元するため）。
function snapshotPlayerForTraining(player) {
  // pouchBonusSlots は退避・復元対象に含めない（訓練で容量を巻き戻さない）。
  // C-28：図鑑記録・食事支払い額・探索中断ガードも含め、訓練中の変化を残さない。
  const fields = ["gold", "lv", "exp", "pouch", "pouchPreset", "consumables", "materials", "inventory",
    "defeatedEnemies", "quests", "flags", "readScenarios", "clearedMaps", "visitedMaps",
    "nextMealId", "nextMealPaidPrice", "settings", "lineSp", "allocAp", "equips",
    "codexSeen", "expeditionGuard", "bonusSp", "blueprintUnlocked", "sigils", "sigilEquips", "equipPresets"];
  const snap = {};
  for (const f of fields) snap[f] = JSON.parse(JSON.stringify(player[f] ?? null));
  return snap;
}

export function restoreTrainingSnapshot(player, expedition) {
  const snap = expedition?.trainingSnapshot;
  if (!player || !snap) return false;
  for (const [k, v] of Object.entries(snap)) {
    player[k] = JSON.parse(JSON.stringify(v));
  }
  return true;
}

// 訓練セッション（疑似expedition＋battle）を生成する。食事注文は消費せず、
// ポーチは開始時点の編成をそのまま持ち込む（消費分は終了時に復元）。
export function createTrainingSession(player, data, opts = {}) {
  const mode = TRAINING_MODES[opts.mode] ? opts.mode : "normal";
  const defChoice = TRAINING_DEF_CHOICES[opts.defChoice] ? opts.defChoice : "standard";
  const hpPreset = TRAINING_HP_PRESETS.includes(Number(opts.hpPreset)) ? Number(opts.hpPreset) : 100;
  const pattern = TRAINING_PARRY_PATTERNS[opts.pattern] ? opts.pattern : "rotate";
  const weakElement = normalizeTrainingWeakElement(opts.weakElement);
  const build = computePlayerBuild(player, data, {});
  const expedition = {
    isTraining: true,
    trainingMode: mode,
    trainingDefChoice: defChoice,
    trainingHpPreset: hpPreset,
    trainingWeakElement: weakElement,
    trainingPattern: pattern,
    trainingSnapshot: snapshotPlayerForTraining(player),
    mapId: "training_ground",
    mapName: `訓練場（${TRAINING_MODES[mode].label}）`,
    course: 1, courseLabel: "訓練", rewardMult: 0, courseDropBonus: 0, courseOpBoost: 0,
    equipDropAllowed: false, meal: null,
    goldMult: 0, expMult: 0, materialDropMult: 0, act: 0,
    steps: [{ type: "battle", label: TRAINING_MODES[mode].label, isFinal: false, isBossNode: false, encounters: [] }],
    stepIdx: 0, lastEnemyId: null, mode: "battle",
    hp: Math.max(1, Math.round(build.stats.maxHp * hpPreset / 100)),
    mp: build.stats.maxMp,
    maxHp: build.stats.maxHp, maxMp: build.stats.maxMp,
    statuses: {}, pouch: [...(player.pouch || [])],
    pendingLoot: { gold: 0, materials: {}, consumables: {}, equips: [] },
    branchResult: null, summary: null,
  };
  const enemyCount = Math.max(1, Math.min(3, Math.floor(opts.enemyCount) || 1));
  expedition.trainingEnemyCount = enemyCount;
  const battle = createBattle(player, expedition, TRAINING_MODES[mode].id, data, {
    enemyDefs: Array.from({ length: enemyCount }, () => createTrainingDummyDef(mode, defChoice, weakElement)),
  });
  return { expedition, battle };
}

// 計測リセット：ポーチ・消耗品を復元し、HPプリセット・MP全快・バフ/カウント/
// 木馬装甲を初期状態へ戻した新しいbattleを返す（街への往復なしで再計測）。
export function resetTrainingSession(player, expedition, data) {
  if (!expedition?.isTraining) return null;
  restoreTrainingSnapshot(player, expedition);
  const fresh = createTrainingSession(player, data, {
    mode: expedition.trainingMode,
    defChoice: expedition.trainingDefChoice,
    hpPreset: expedition.trainingHpPreset,
    pattern: expedition.trainingPattern,
    enemyCount: expedition.trainingEnemyCount || 1,
    weakElement: expedition.trainingWeakElement || null,
  });
  // スナップショットは元の開始前状態を引き継ぐ（終了時の復元先を変えない）
  fresh.expedition.trainingSnapshot = expedition.trainingSnapshot;
  return fresh;
}

// ジャストパリィ判定結果を訓練計測へ記録する（模擬戦人形HUD用）。
export function recordTrainingParry(battle, result, diffMs = null) {
  const t = battle?.training;
  if (!t || !result) return;
  t.parryTotal += 1;
  t.lastParryJudge = result;
  t.lastParryDiffMs = diffMs == null ? null : Math.round(diffMs);
  if (result === "just") {
    t.parryJustCount += 1;
    t.parryStreak += 1;
    t.parryMaxStreak = Math.max(t.parryMaxStreak, t.parryStreak);
  } else {
    if (result === "miss") t.parryMissCount += 1;
    t.parryStreak = 0;
  }
}

function trainingRefillEnemy(battle) {
  if (battle?.isTraining) for (const e of battle.enemies) e.hp = e.maxHp;
}

// 訓練中の不死保証：HP0以下になってもHP1で踏みとどまる。
function trainingProtectPlayer(battle) {
  if (battle?.isTraining && battle.player.hp <= 0) {
    battle.player.hp = 1;
    pushLog(battle, "[訓練中: HP1保護] 致死ダメージをHP1で踏みとどまった。", "warn");
    emitVfx(battle, { type: "popup", target: "player", text: "HP1保護", style: "shield" });
    return true;
  }
  return false;
}

function chooseTrainingIntent(battle) {
  const t = battle.training;
  const mode = battle.trainingMode;
  if (mode === "armored") {
    const seq = [TRAINING_POKE, TRAINING_POKE, TRAINING_CHARGE, TRAINING_HEAVY];
    const intent = seq[t.intentIdx % seq.length];
    t.intentIdx += 1;
    return intent;
  }
  if (mode === "parry") {
    const pattern = battle.trainingPattern || "rotate";
    if (pattern === "random") {
      const keys = ["fast", "standard", "heavy"];
      return TRAINING_PARRY_SKILLS[keys[Math.floor(Math.random() * keys.length)]];
    }
    if (pattern === "fast" || pattern === "standard" || pattern === "heavy") {
      return TRAINING_PARRY_SKILLS[pattern];
    }
    const seq = [TRAINING_PARRY_SKILLS.fast, TRAINING_PARRY_SKILLS.standard, TRAINING_PARRY_SKILLS.heavy];
    const intent = seq[t.intentIdx % seq.length];
    t.intentIdx += 1;
    return intent;
  }
  return TRAINING_POKE;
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

// C-27：敵スキルが空でも例外にせず、通常攻撃相当のフォールバック行動を返す。
const FALLBACK_ENEMY_INTENT = {
  id: "fallback_attack", name: "通常攻撃", intent: "物理", damageType: "physical",
  scaling: { atk: 1.0 }, mult: 1.0, avWeight: 1.0, weight: 1,
};
function chooseNextEnemyIntent(enemyUnit, forcedSkillId = null, battle = null) {
  if (battle?.isTraining && !forcedSkillId) return chooseTrainingIntent(battle);
  if (battle?.isTraining && forcedSkillId) battle.training.intentIdx += 1; // タメ→重撃の次は通常周期へ戻す
  const pool = enemyUnit.phase2Active && enemyUnit.phase2?.extraSkills
    ? [...enemyUnit.skills, ...enemyUnit.phase2.extraSkills]
    : enemyUnit.skills;

  if (forcedSkillId) {
    const found = pool.find((s) => s.id === forcedSkillId);
    if (found) return found;
  }
  // weightHpBelow: 自HPが閾値以下のとき使用頻度（重み）が上がる行動
  // （アスモダイ『虚無の連斬』HP50%以下で優先度微増など）。
  const hpRate = enemyUnit.maxHp > 0 ? enemyUnit.hp / enemyUnit.maxHp : 1;
  if (!Array.isArray(pool) || pool.length === 0) return { ...FALLBACK_ENEMY_INTENT };
  const player = battle?.player || {};
  const buffCount = (player.buffs || []).filter((b) => !b.appliedByOpponent).length;
  const weighted = pool.map((s) => {
    let w = s.weightHpBelow && hpRate <= s.weightHpBelow.threshold
      ? (s.weight || 1) * (s.weightHpBelow.mult || 1)
      : (s.weight || 1);
    let conditionReason = "";
    // B：既存技の選び方だけを状況で変える。新しい技や数値は足さない。
    if (player.hitShield > 0 && s.barrierPierce) { w *= 4; conditionReason = "障壁を見て貫通を優先"; }
    else if (player.hitShield > 0 && s.sureHit) { w *= 2; conditionReason = "障壁を見て必中を優先"; }
    if (s.kind === "dispel") {
      if (buffCount >= 2) { w *= 4; conditionReason = "強化を見て解除を優先"; }
      else if (buffCount === 0) w *= 0.2;
    }
    if (s.kind === "heal") {
      if (hpRate <= 0.5) { w *= 3; conditionReason = "傷を見て回復を優先"; }
      else if (hpRate > 0.8) w *= 0.2;
    }
    if (enemyUnit.breakTurns > 0 && (s.isHeavy || s.kind === "charge")) { w *= 2.5; conditionReason = "装甲解体で暴れる"; }
    return { ...s, weight: w, conditionReason };
  });
  return pickWeighted(weighted);
}

function getEffectiveEnemyStats(enemy) {
  const s = { ...enemy.baseStats };
  if (enemy.phase2Active && enemy.phase2?.atkMult) {
    s.atk = Math.round(s.atk * enemy.phase2.atkMult);
  }
  // 元の攻撃値（盾撃の攻撃低下を受ける前）。城壁返しはこちらを参照する。
  s.baseAtk = s.atk;
  let atkRateSum = 0;
  for (const b of enemy.buffs) {
    if (b.defRate) s.def = Math.max(1, Math.round(s.def * (1 + b.defRate)));
    if (b.magRate) s.mag = Math.max(1, Math.round(s.mag * (1 + b.magRate)));
    if (b.atkRate) atkRateSum += b.atkRate * (b.stacks || 1);
  }
  if (atkRateSum) s.atk = Math.max(1, Math.round(s.atk * (1 + Math.max(-0.4, atkRateSum))));
  return s;
}

function emitVfx(battle, event) {
  battle.vfxQueue.push(event);
}

function emitBossVoice(battle, key, subtitle = null) {
  const e = battle.enemy;
  if (!e.voices || !e.voices[key]) return;
  const text = String(e.voices[key]).replaceAll("{{name}}", battle.playerName || "白紙");
  pushLog(battle, `【${e.name}】${text}`, "voice");
  emitVfx(battle, {
    type: "cutin",
    tone: key === "onPhase2" || key === "onHeavyIntent" || key === "onHeavyCast" ? "danger" : "boss",
    speaker: subtitle ? `${e.name} — ${subtitle}` : e.name,
    text,
    duration: 1650,
  });
}


// --- v1.2 一対多数基盤 ---
// battle.enemies が全敵ユニット。battle.enemy は「現在の対象／行動中の敵」
// へのアクセサで、既存の単体前提コードはそのまま対象敵へ作用する。
export function aliveEnemies(battle) {
  return (battle?.enemies || []).filter((e) => e.hp > 0);
}
export function allEnemiesDead(battle) {
  return aliveEnemies(battle).length === 0;
}
export function ensureBattleTarget(battle) {
  if (!battle?.enemies?.length) return null;
  const cur = battle.enemies[battle.targetIndex];
  if (cur && cur.hp > 0) return cur;
  const idx = battle.enemies.findIndex((e) => e.hp > 0);
  battle.targetIndex = idx >= 0 ? idx : 0;
  return battle.enemies[battle.targetIndex];
}
export function setBattleTarget(battle, index) {
  const e = battle?.enemies?.[index];
  if (!e || e.hp <= 0) return false;
  battle.targetIndex = index;
  return true;
}
function attachEnemyAccessor(battle) {
  Object.defineProperty(battle, "enemy", {
    enumerable: true,
    configurable: true,
    get() {
      const idx = this.activeEnemyIndex != null ? this.activeEnemyIndex : this.targetIndex;
      return this.enemies[idx] || this.enemies.find((e) => e.hp > 0) || this.enemies[0];
    },
    set(v) {
      const idx = this.activeEnemyIndex != null ? this.activeEnemyIndex : this.targetIndex;
      this.enemies[idx] = v;
    },
  });
  return battle;
}

export function createBattle(player, expedition, enemyId, data, opts = {}) {
  // v1.2: opts.enemyIds / opts.enemyDefs で複数敵戦闘を作れる（迷宮用基盤）。
  // 未指定時は従来どおり enemyId の単体戦闘。
  const enemyIds = Array.isArray(opts.enemyIds) && opts.enemyIds.length ? opts.enemyIds : [enemyId];
  const enemyDefs = Array.isArray(opts.enemyDefs) && opts.enemyDefs.length
    ? opts.enemyDefs
    : enemyIds.map((id, i) => (i === 0 && opts.enemyDef) || data.byId.enemies[id]);
  const enemyDef = enemyDefs[0];
  // C-27：未知の敵ID・定義欠損は原因の分かるエラーにする（D-18で捕捉される）。
  for (let i = 0; i < enemyDefs.length; i++) {
    if (!enemyDefs[i] || !enemyDefs[i].stats) {
      throw new Error(`敵データが見つかりません: ${enemyIds[i] || enemyId}`);
    }
  }
  const build = computePlayerBuild(player, data, { meal: expedition.meal });

  const pInitAv =
    calcActionValue(build.stats.spd, 1.0, build.effects.ctbSpdBonus || 0) *
    (1 - (build.effects.initialAvReduce || 0));

  const battle = {
    isTraining: Boolean(expedition.isTraining),
    trainingMode: expedition.trainingMode || null,
    trainingPattern: expedition.trainingPattern || "rotate",
    training: expedition.isTraining ? freshTrainingMetrics() : null,
    mapId: expedition.mapId,
    enemyId,
    playerName: player.name,
    meal: expedition.meal || null,
    phase: "running", // running | waiting_player | animating | victory | defeat
    narration: "", // 1行実況ウィンドウ表示用（main.jsが各ステップで更新）
    turnCount: 0,
    bonusQueue: {},
    dropBonusTriggered: false,
    bonusGold: 0,
    logs: [],
    vfxQueue: [],
    result: null,
    player: {
      id: "player",
      name: player.name,
      isPlayer: true,
      hp: Math.min(expedition.hp, build.stats.maxHp),
      mp: Math.min(expedition.mp, build.stats.maxMp),
      maxHp: build.stats.maxHp,
      maxMp: build.stats.maxMp,
      av: pInitAv,
      buffs: [],
      statuses: JSON.parse(JSON.stringify(expedition.statuses || {})),
      cooldowns: {},
      hitShield: 0,
      hitShieldLabel: null,
      absorbShield: 0,
      absorbShieldLabel: null,
      parryStance: null,
      actedDefensiveWindow: false, // 城壁返し: 直前に被弾/障壁受け/防御・パリィしたか
      sunCount: 0, // 大剣士: 陽カウント（上限6、戦闘ごとにリセット）
      moonCount: 0, // 大剣士: 陰カウント（上限6）
      usedBattleSkills: {}, // maxUsesPerBattle 管理（終極の一閃等）
      attackStacks: 0, // 武闘家・闘神の呼吸: 攻撃累積（最大4重）
      usedPerBattleTriggers: {},
      lastMpSpent: 0,
      flasks: 0, // 錬金術: 魔法瓶（上限3、戦闘終了で消滅）
      airborne: null, // 竜騎士: 滞空状態
      convertStance: null, // 錬金転換の構え
      justLanded: false, // 落下直後の手番は障壁不可
      amplifyStreak: null, // 錬金・増幅の連続逓減
      critAvReducePending: false,
      elementHistory: [], // 賢者・マナリチャージ用（戦闘内のみ）
      nextMagicBonus: 0, // マナリチャージ発動後の次魔法威力アップ率
      swordSeal: null, // 魔法剣士: {element, justSwitched, lockTurns}
      talismans: [], // 陰陽師: 五行札ストック（上限10）
      talismanBonusElement: null, // 直近に貼った札の属性（魔法+20%）
      talismanBuffTurns: 0, // 五芒星陣起爆後バフ残り手番
      chant: null, // 魔術師: {turnsTotal, turnsLeft, mult, name, defPen}
      aimStacks: 0, // スナイパー: 照準（上限3、58ptで4）
      aimInterruptsUsed: 0, // 照準3段以上の予兆中断は1戦闘3回まで
      shock: 0, // 重騎士: 衝撃（上限100）
      talismanStackCount: 0, // 呪符術・重ね符
      lastMagicMpSpent: 0, // 魔力増幅・増幅爆発用
    },
    enemies: [],
    targetIndex: 0,
    activeEnemyIndex: null,
  };
  const makeEnemyUnit = (enemyDef, idx) => ({
      id: `enemy_${idx}`,
      enemyIndex: idx,
      name: enemyDef.name,
      tag: String(enemyDef.tag || "").replace("第1幕BOSS", "第1幕の魔将").replace(/BOSS/g, "魔将"),
      asset: enemyDef.asset || "enemy_hound",
      defId: enemyDef.id || null,
      image: enemyDef.image || null,
      lv: enemyDef.lv,
      isBoss: Boolean(enemyDef.isBoss),
      // B-28：章ボス判定はアセット名ではなく明示フラグで行う（旧データ向けに
      // asset の boss_ 接頭辞もフォールバックとして残す）。
      isChapterBoss: Boolean(enemyDef.isChapterBoss) ||
        (typeof enemyDef.asset === "string" && enemyDef.asset.startsWith("boss_")),
      isTrainingDummy: Boolean(enemyDef.isTrainingDummy),
      isPlayer: false,
      baseStats: { ...enemyDef.stats },
      hp: enemyDef.stats.maxHp,
      maxHp: enemyDef.stats.maxHp,
      mp: enemyDef.stats.maxMp,
      maxMp: enemyDef.stats.maxMp,
      armor: enemyDef.maxArmor || 0,
      maxArmor: enemyDef.maxArmor || 0,
      armorPhysMit: enemyDef.armorPhysMit || 0,
      magicResist: enemyDef.magicResist || 0,
      magicResistArmorOnly: Boolean(enemyDef.magicResistArmorOnly),
      elementWeak: enemyDef.elementWeak || null,
      elementResist: enemyDef.elementResist || null,
      breakTurns: 0,
      phase2: enemyDef.phase2 || null,
      phase2Active: false,
      voices: enemyDef.voices || null,
      voicedBuildReact: false,
      av: calcActionValue(enemyDef.stats.spd, 1.0),
      delayRes: enemyDef.delayRes || 0,
      statusRes: enemyDef.statusRes || {},
      skills: enemyDef.skills,
      drops: enemyDef.drops || [],
      exp: enemyDef.exp,
      gold: enemyDef.gold,
      buffs: [],
      statuses: {},
      chargeBonus: 0,
      elementCollapseTurns: 0, // 属性崩壊（全耐性を弱点化）
      elementResistDown: 0, elementResistDownTurns: 0,
      guarding: false,
      nextIntent: null,
  });
  battle.enemies = enemyDefs.map((def, idx) => makeEnemyUnit(def, idx));
  attachEnemyAccessor(battle);

  for (const e of battle.enemies) e.nextIntent = chooseNextEnemyIntent(e, null, battle);
  ensureBonusSlots(battle, 12);
  // スナイパー・先制照準: 戦闘開始時に次撃+25%バフを自動獲得する
  grantReactiveAim(battle, build, data, "戦闘開始");
  pushLog(battle, battle.isTraining
    ? `【訓練開始】${enemyDef.name}（${enemyDef.tag}）と向き合った。報酬・消費・敗北ペナルティなし。`
    : `【遭遇】${battle.enemies.map((e) => `${e.name} (Lv.${e.lv} / ${e.tag})`).join("、")} が現れた。`, "sys");
  for (const _e of battle.enemies) { battle.activeEnemyIndex = _e.enemyIndex;
  if (battle.enemy.maxArmor > 0) {
    pushLog(
      battle,
      `[鉄鋼装甲:${battle.enemy.armor}] 残存時は通常物理 -${Math.round(battle.enemy.armorPhysMit * 100)}%。破甲・貫通・パリィ・閃光玉・魔法で解体せよ！`,
      "warn"
    );
  }
  if (battle.enemy.magicResist > 0) {
    pushLog(
      battle,
      `[魔法耐性] ${battle.enemy.magicResistArmorOnly ? "鉄鋼装甲残存時は" : ""}魔法被ダメージ -${Math.round(battle.enemy.magicResist * 100)}%。物理・複合攻撃は通常どおり通る。`,
      "warn"
    );
  }
  }
  battle.activeEnemyIndex = null;
  return battle;
}

export function syncBattleToExpedition(battle, expedition) {
  expedition.hp = Math.max(0, battle.player.hp);
  expedition.mp = Math.max(0, battle.player.mp);
  expedition.maxHp = battle.player.maxHp;
  expedition.maxMp = battle.player.maxMp;
  expedition.statuses = JSON.parse(JSON.stringify(battle.player.statuses || {}));
}

export function ensureBonusSlots(battle, lookAhead = 10) {
  if (battle.isTraining) return; // 訓練は恩恵なしで純粋計測する
  const targetMax = battle.turnCount + lookAhead;
  for (let t = 3; t <= targetMax; t += 3) {
    if (!battle.bonusQueue[t]) {
      battle.bonusQueue[t] = BONUS_SLOTS[Math.floor(Math.random() * BONUS_SLOTS.length)];
    }
  }
}

export function pushLog(battle, text, tone = "normal") {
  // ボイス・ログ文中の {{name}} をプレイヤー名へ置換する
  const replaced = String(text).replaceAll("{{name}}", battle.playerName || "白紙");
  battle.logs.push({ text: replaced, tone });
  if (battle.logs.length > 90) battle.logs.shift();
}

export function getLiveUnits(battle, player, data) {
  const hpRate = battle.player.hp / Math.max(1, battle.player.maxHp);
  const build = computePlayerBuild(player, data, { buffs: battle.player.buffs, meal: battle.meal, hpRate });
  // 大剣士・双刻共鳴: 陽6でATK+15%、陰6で会心率+18%（両方達成で両方）
  if (build.effects.sunMoonResonance) {
    if ((battle.player.sunCount || 0) >= 6) build.stats.atk = Math.round(build.stats.atk * 1.15);
    if ((battle.player.moonCount || 0) >= 6) build.effects.critBonus = (build.effects.critBonus || 0) + 0.18;
  }
  // 混乱中は命中率が下がる（黄金の秤宮の状態異常）
  if (battle.player.statuses?.confusion) build.effects.accBonus = (build.effects.accBonus || 0) - 0.15;
  // 剥離中は狙いと足場が崩れ、忘却中は名乗りを奪われ命中が下がる
  if (battle.player.statuses?.peel) build.effects.accBonus = (build.effects.accBonus || 0) - 0.1;
  if (battle.player.statuses?.oblivion) build.effects.accBonus = (build.effects.accBonus || 0) - 0.08;
  if (build.effects.aimDefPen && (battle.player.aimStacks || 0) > 0) build.effects.defPen = (build.effects.defPen || 0) + build.effects.aimDefPen;
  const p = battle.player;
  p.maxHp = build.stats.maxHp;
  p.maxMp = build.stats.maxMp;
  p.hp = Math.min(p.hp, p.maxHp);
  p.mp = Math.min(p.mp, p.maxMp);

  const makeEUnit = (enemy) => {
    const eStats = getEffectiveEnemyStats(enemy);
    return {
      ...eStats,
      id: enemy.id,
      enemyIndex: enemy.enemyIndex,
      defId: enemy.defId,
      name: enemy.name,
      hp: enemy.hp,
      mp: enemy.mp,
      av: enemy.av,
      ctbSpdBonus: 0,
      isPlayer: false,
      armor: enemy.armor,
      magicalTakenRate: (enemy.buffs || []).reduce((sum, b) => sum + (b.magicalTakenRate || 0), 0),
      magicResist: enemy.magicResist || 0,
      magicResistArmorOnly: Boolean(enemy.magicResistArmorOnly),
      isBoss: Boolean(enemy.isBoss),
      elementWeak: enemy.elementWeak || null,
      elementResist: enemy.elementResist || null,
      elementCollapse: (enemy.elementCollapseTurns || 0) > 0,
      elementResistDown: (enemy.elementResistDownTurns || 0) > 0 ? (enemy.elementResistDown || 0) : 0,
    };
  };
  const eUnits = battle.enemies.map(makeEUnit);
  const eStats = getEffectiveEnemyStats(battle.enemy);
  const pUnit = {
    ...build.stats,
    id: "player",
    name: p.name,
    hp: p.hp,
    mp: p.mp,
    av: p.av,
    ctbSpdBonus: build.effects.ctbSpdBonus || 0,
    isPlayer: true,
  };
  const eUnit = {
    ...eStats,
    id: battle.enemy.id,
    enemyIndex: battle.enemy.enemyIndex,
    defId: battle.enemy.defId,
    name: battle.enemy.name,
    hp: battle.enemy.hp,
    mp: battle.enemy.mp,
    av: battle.enemy.av,
    ctbSpdBonus: 0,
    isPlayer: false,
    armor: battle.enemy.armor,
    magicalTakenRate: (battle.enemy.buffs || []).reduce((sum, b) => sum + (b.magicalTakenRate || 0), 0),
    magicResist: battle.enemy.magicResist || 0,
    magicResistArmorOnly: Boolean(battle.enemy.magicResistArmorOnly),
    isBoss: Boolean(battle.enemy.isBoss),
    elementWeak: battle.enemy.elementWeak || null,
    elementResist: battle.enemy.elementResist || null,
    elementCollapse: (battle.enemy.elementCollapseTurns || 0) > 0,
    elementResistDown: (battle.enemy.elementResistDownTurns || 0) > 0 ? (battle.enemy.elementResistDown || 0) : 0,
  };
  return { pUnit, eUnit, eUnits, build };
}

export function getTimelinePreview(battle, player, data, hoverWeight = 1.0) {
  ensureBonusSlots(battle, 10);
  const { pUnit, eUnits } = getLiveUnits(battle, player, data);
  const activeId = battle.phase === "waiting_player" ? "player" : null;
  const order = predictTurnOrder([pUnit, ...eUnits], 8, activeId, hoverWeight);
  // C-08：自手番待ち中は turnCount が現在の手番を指すため、先頭は turnCount。
  // それ以外（次手番が未開始）は turnCount+1 から数える。
  const firstTurnNum = battle.phase === "waiting_player" ? battle.turnCount : battle.turnCount + 1;
  return order.map((entry, idx) => {
    const turnNum = firstTurnNum + idx;
    return {
      ...entry,
      turnNum,
      bonus: battle.bonusQueue[turnNum] || null,
    };
  });
}

export function getActualMpCost(skill, battle, effects) {
  if (effects.nextFreeMp) return 0;
  if (skill.mpCostMaxRate) {
    const rawMax = Math.ceil((battle.player.maxMp || 0) * skill.mpCostMaxRate);
    return effects.nextMpHalf ? Math.ceil(rawMax / 2) : rawMax;
  }
  // 竜騎士58pt: 跳躍系MP消費-2
  const jumpReduce = skill.jump ? (effects.jumpMpCostReduce || 0) : 0;
  const currentBonus = battle.bonusQueue[battle.turnCount];
  if (currentBonus && currentBonus.id === "free_mp") return 0;
  let base = skill.mpCost || 0;
  // 魔力増幅：魔力過負荷（消費150%）と魔力解放（消費2倍）は魔法のみ
  if (skill.damageType === "magical") {
    if (effects.overcharge) base = Math.ceil(base * 1.5);
    const rel = (battle.player.buffs || []).find((b) => b.mpCostMult);
    if (rel) base = Math.ceil(base * rel.mpCostMult);
  }
  const rateExtra = skill.mpCostCurRate ? Math.floor(battle.player.mp * skill.mpCostCurRate) : 0;
  const raw = base + rateExtra;
  const reduce = clamp(0, 0.5, effects.mpCostReduce || 0);
  let cost = Math.max(0, Math.round(raw * (1 - reduce))) - jumpReduce > 0 ? Math.max(0, Math.round(raw * (1 - reduce)) - jumpReduce) : 0;
  if (effects.nextMpHalf) cost = Math.ceil(cost / 2); // 聖域の光: 次のスキルMP半分
  return cost;
}

export function canUseSkill(skill, battle, player, data, action = {}) {
  if (!skill) return { ok: false, reason: "スキルが見つかりません" };
  const { build } = getLiveUnits(battle, player, data);
  const p = battle.player;
  if (skill.requireHpRateAtMost != null && p.hp / Math.max(1, p.maxHp) > skill.requireHpRateAtMost) {
    return { ok: false, reason: `HP${Math.round(skill.requireHpRateAtMost * 100)}%以下で発動` };
  }
  if (skill.maxUsesPerBattle && (p.usedBattleSkills?.[skill.id] || 0) >= skill.maxUsesPerBattle) {
    return { ok: false, reason: "使用済" };
  }
  if (skill.requireSunMoon != null && ((p.sunCount || 0) < skill.requireSunMoon || (p.moonCount || 0) < skill.requireSunMoon)) {
    return { ok: false, reason: `陽${p.sunCount || 0}/6 陰${p.moonCount || 0}/6` };
  }
  if (skill.requireHitShield && !(p.hitShield > 0)) return { ok: false, reason: "結界なし" };
  if (skill.requireNoSelfBuff && skill.selfBuff && p.buffs.some((b) => b.id === skill.selfBuff.id)) {
    return { ok: false, reason: "発動中" };
  }
  if (skill.addHitShield && p.hitShield > 0) return { ok: false, reason: "結界展開中" };
  if (skill.addHitShield && p.justLanded) return { ok: false, reason: "落下直後は障壁不可" };
  if (skill.jump && p.airborne) return { ok: false, reason: "滞空中" };
  if (skill.talismanCost && (p.talismans || []).length < skill.talismanCost) return { ok: false, reason: `札${skill.talismanCost}枚必要(${p.talismans?.length || 0})` };
  if (skill.talismanAll && !(p.talismans || []).length) return { ok: false, reason: "札なし" };
  if (skill.swordSeal && (p.swordSeal?.lockTurns || 0) > 0) return { ok: false, reason: `剣印切替不可(残${p.swordSeal.lockTurns}手番)` };
  if (skill.chantStart && p.chant) return { ok: false, reason: "詠唱中" };
  if (skill.flaskUse && (p.flasks || 0) < (action.flaskCount || 1)) return { ok: false, reason: `魔法瓶不足(${p.flasks || 0})` };
  if (skill.requireFlasks && (p.flasks || 0) < skill.requireFlasks) return { ok: false, reason: `魔法瓶${skill.requireFlasks}個必要(${p.flasks || 0})` };
  if (skill.amplifyItem && action.itemId === "con_mega_potion") return { ok: false, reason: "特効回復薬は増幅対象外" };
  const cd = p.cooldowns[skill.id] || 0;
  if (cd > 0) return { ok: false, reason: `CT:${cd}` };
  if (p.statuses.seal && ((skill.mpCost || 0) > 0 || skill.mpCostMaxRate)) return { ok: false, reason: `封印:${p.statuses.seal.turns}` };

  const mpCost = getActualMpCost(skill, battle, build.effects);
  if (p.mp < mpCost) return { ok: false, reason: `MP不足(${mpCost})` };

  if (skill.hpCostMaxRate) {
    const hpCost = Math.round(p.maxHp * skill.hpCostMaxRate);
    if (skill.requireHpAboveCost && p.hp <= hpCost) {
      return { ok: false, reason: `HP不足(要>${hpCost})` };
    }
  }
  if (skill.hpCostCurRate && p.hp <= 1) {
    return { ok: false, reason: "HP不足" };
  }
  return { ok: true, mpCost };
}

// C-22：装甲削りは各行動の全段終了後に一括適用される（破甲した一撃自体は
// 装甲軽減を受けたまま）。ブレイク（breakTurns=2）の減算は敵ターン終了時で、
// 速いビルドは敵2行動の間に複数回1.5倍で殴れる。現行仕様として明記する。
function shredEnemyArmor(battle, amount, reason = "") {
  const e = battle.enemy;
  if (e.maxArmor <= 0 || e.armor <= 0 || amount <= 0) return false;
  e.armor = Math.max(0, e.armor - amount);
  pushLog(battle, `[装甲削り] ${e.name}の鉄鋼装甲 -${amount} (残 ${e.armor}/${e.maxArmor})${reason ? ` [${reason}]` : ""}`, "highlight");
  emitVfx(battle, { type: "popup", target: "enemy", text: `装甲 -${amount}`, style: "shield" });

  if (e.armor === 0) {
    e.breakTurns = 2;
    const delayAmt = Math.round(60 * (1 - e.delayRes * 0.5));
    e.av += delayAmt;
    pushLog(battle, `【装甲解体】${e.name}の装甲が崩壊！ 行動大幅遅延(AV+${delayAmt})＆2行動の間、被ダメ150%！`, "highlight");
    emitVfx(battle, { type: "hit", target: "enemy", flash: "cyan" });
    emitVfx(battle, { type: "effect", kind: "armor_break" });
    emitVfx(battle, { type: "shake" });
    emitVfx(battle, {
      type: "cutin",
      tone: "break",
      speaker: "装甲解体",
      text: `${e.name}の鉄鋼装甲を完全粉砕！ 行動遅延＆与ダメージ150%！`,
      duration: 1350,
    });
    if (!e.voicedBuildReact) {
      e.voicedBuildReact = true;
      emitBossVoice(battle, "onBuildReact", "防壁突破");
    }
    return true;
  }
  return false;
}

function checkEnemyPhase2(battle) {
  const e = battle.enemy;
  if (!e.phase2 || e.phase2Active || e.hp <= 0) return;
  if (e.hp / e.maxHp <= (e.phase2.hpThreshold ?? 0.5)) {
    e.phase2Active = true;
    if (e.phase2.redeployArmor) {
      e.armor = e.phase2.redeployArmor;
      e.breakTurns = 0;
    }
    if (e.phase2.forcedSkillId) {
      e.nextIntent = chooseNextEnemyIntent(e, e.phase2.forcedSkillId, battle);
      // C-23：予告済み行動を強制技へ差し替えたら、タメ倍率は持ち越さない。
      e.chargeBonus = 0;
    }
    pushLog(
      battle,
      `【第二形態：${e.phase2.label || "本気"}】${e.name}が出力制限を解除！ 装甲再展開(${e.armor})＆火力上昇！`,
      "danger"
    );
    emitVfx(battle, { type: "hit", target: "enemy", flash: "red" });
    emitBossVoice(battle, "onPhase2", e.phase2.label || "フェーズ移行");
  }
}

// 1アクター分だけ戦闘を進める（非同期ステップ実行用）。
// 戻り値: { actor: "player" | "enemy" | null, phase: battle.phase }
// actor="player" のとき phase は waiting_player になっている（呼び出し側で
// 演出中ロック phase="animating" に差し替えてもよい）。
// opts.justParry: "just" | "miss" | "pass" | null
//   main.js のジャストパリィ予兆フェーズの判定結果。敵のダメージ攻撃
//   ステップでのみ意味を持つ。未指定（sim・自動テスト・2x/3x）は見送り扱い。
export function advanceBattleStep(battle, player, expedition, data, opts = {}) {
  if (battle.phase !== "running" && battle.phase !== "animating") {
    return { actor: null, phase: battle.phase };
  }
  trainingRefillEnemy(battle);
  trainingProtectPlayer(battle);
  if (battle.player.hp <= 0) {
    handlePlayerDefeat(battle, expedition);
    return { actor: null, phase: battle.phase };
  }
  if (allEnemiesDead(battle)) {
    finalizeVictory(battle, player, expedition, data);
    return { actor: null, phase: battle.phase };
  }
  ensureBattleTarget(battle);
  const { pUnit, eUnits } = getLiveUnits(battle, player, data);
  const candidates = [
    { unit: pUnit, isPlayer: true },
    ...eUnits.filter((u) => u.hp > 0).map((u) => ({ unit: u, isPlayer: false })),
  ].sort((a, b) =>
    a.unit.av !== b.unit.av ? a.unit.av - b.unit.av
    : b.unit.spd !== a.unit.spd ? b.unit.spd - a.unit.spd
    : a.isPlayer === b.isPlayer ? String(a.unit.id).localeCompare(String(b.unit.id))
    : a.isPlayer ? -1 : 1);
  const next = candidates[0];
  const delta = next.unit.av;
  battle.player.av = Math.max(0, battle.player.av - delta);
  for (const e of battle.enemies) if (e.hp > 0) e.av = Math.max(0, e.av - delta);
  battle.turnCount += 1;
  ensureBonusSlots(battle, 10);

  if (next.isPlayer) {
    battle.activeEnemyIndex = null;
    battle.player.parryStance = null;
    tickUnitStartTurn(battle, "player", player, data);
    if ((battle.player.stunTurns || 0) > 0) {
      battle.player.stunTurns -= 1;
      battle.player.actedDefensiveWindow = false;
      pushLog(battle, `${battle.player.name}は硬直して動けない！（残り${battle.player.stunTurns}ターン）`, "danger");
      emitVfx(battle, { type: "popup", target: "player", text: "硬直!", style: "danger" });
      const { build: stunBuild } = getLiveUnits(battle, player, data);
      battle.player.av = calcActionValue(stunBuild.stats.spd, 1.0, stunBuild.effects.ctbSpdBonus || 0);
      battle.phase = "running";
      syncBattleToExpedition(battle, expedition);
      return { actor: "player", phase: battle.phase };
    }
    trainingProtectPlayer(battle);
    if (battle.player.hp <= 0) {
      handlePlayerDefeat(battle, expedition);
      return { actor: "player", phase: battle.phase };
    }
    ensureBattleTarget(battle);
    battle.phase = "waiting_player";
    syncBattleToExpedition(battle, expedition);
    return { actor: "player", phase: battle.phase };
  }

  // 敵の手番：行動中の敵を battle.enemy として既存処理へ渡す。
  battle.activeEnemyIndex = next.unit.enemyIndex;
  try {
    executeEnemyTurn(battle, player, data, opts);
  } finally {
    battle.activeEnemyIndex = null;
  }
  updateDragonState(battle, player, data);
  trainingRefillEnemy(battle);
  trainingProtectPlayer(battle);
  if (battle.player.hp <= 0) {
    handlePlayerDefeat(battle, expedition);
    return { actor: "enemy", enemyIndex: next.unit.enemyIndex, phase: battle.phase };
  }
  if (allEnemiesDead(battle)) {
    finalizeVictory(battle, player, expedition, data);
    return { actor: "enemy", enemyIndex: next.unit.enemyIndex, phase: battle.phase };
  }
  ensureBattleTarget(battle);
  battle.phase = "running";
  syncBattleToExpedition(battle, expedition);
  return { actor: "enemy", enemyIndex: next.unit.enemyIndex, phase: battle.phase };
}

// 同期版（戦闘開始直後の即時進行やスモークテスト用に維持）。
export function advanceUntilPlayerTurn(battle, player, expedition, data) {
  let guardSteps = 0;
  while (battle.phase === "running" && guardSteps < 20) {
    guardSteps++;
    advanceBattleStep(battle, player, expedition, data);
  }
}

function handlePlayerDefeat(battle, expedition) {
  if (battle.isTraining) { trainingProtectPlayer(battle); battle.phase = "running"; return; }
  battle.player.buffs = battle.player.buffs.filter((b) => !b.permanent); // 暴竜化は戦闘終了で解除
  battle.phase = "defeat";
  emitBossVoice(battle, "onPlayerDefeat");
  pushLog(battle, "探索部隊が壊滅した……拠点へ強制送還されます。", "danger");
  syncBattleToExpedition(battle, expedition);
}

// 死線の暴竜（捨身38pt常在）の発動/解除を検知してログ・演出を出す。
// 倍率そのものは growth.js が hpRate から計算する（ここは表示のみ）。
function updateDragonState(battle, player, data) {
  const p = battle.player;
  const { build } = getLiveUnits(battle, player, data);
  const active = Boolean(build.effects.dragonActive);
  if (active === Boolean(p.dragonActive)) return;
  p.dragonActive = active;
  if (active) {
    pushLog(battle, "[死線の暴竜] HP20%以下——攻撃・速2倍の暴竜化！", "highlight");
    emitVfx(battle, { type: "hit", target: "player", flash: "red" });
    emitVfx(battle, { type: "shake" });
    emitVfx(battle, { type: "popup", target: "player", text: "暴竜化!", style: "danger" });
    emitVfx(battle, {
      type: "cutin", tone: "danger", speaker: "死線の暴竜",
      text: "HP20%以下——攻撃・速2倍！", duration: 1200,
    });
  } else {
    pushLog(battle, "[死線の暴竜] HPが20%を超え、暴竜化が解けた。", "muted");
  }
}

// C-06 持続の数え方（実効は従来どおり・表記側で合わせる）:
// 状態異常の turns は継続ダメージの残り回数。封印と、混乱・剥離・忘却・風圧・重圧の
// 付随効果（命中低下等）は手番開始時に turns が減ってから行動判定に入るため、
// 付与直後の表示（例: 封印3）に対して実効は1手番短い（封印は自手番2回分）。
// この数え方は取扱説明書（js/ui/index.js）にも明記する。
function tickUnitStartTurn(battle, who, player, data) {
  if (who === "player") {
    const p = battle.player;
    if (p.statuses.stun) p.attackStacks = 0; // 闘神の呼吸は行動不能でリセット
    for (const k of Object.keys(p.cooldowns)) {
      p.cooldowns[k] = Math.max(0, p.cooldowns[k] - 1);
      if (p.cooldowns[k] === 0) delete p.cooldowns[k];
    }
    const { build } = getLiveUnits(battle, player, data);
    // 不惜身命: 毎ターン開始時にMP-2。MPが尽きていれば終了する
    // （MP0で発動した場合は次の自ターン開始時に終了し、その行動には乗らない）。
    for (const b of [...p.buffs]) {
      if (!b.mpDrainPerTurn) continue;
      if (p.mp <= 0) {
        p.buffs = p.buffs.filter((x) => x !== b);
        pushLog(battle, `[${b.label}] MPが尽き、効果が終了した。`, "warn");
        emitVfx(battle, { type: "popup", target: "player", text: `${b.label}終了`, style: "muted" });
      } else {
        const drain = Math.min(b.mpDrainPerTurn, p.mp);
        p.mp -= drain;
        pushLog(battle, `[${b.label}] 維持のためMPを ${drain} 消費 (残MP ${p.mp})。`, "muted");
      }
    }
    updateDragonState(battle, player, data);
    for (const b of p.buffs) {
      if (b.regenMpFlat) {
        p.mp = Math.min(p.maxMp, p.mp + b.regenMpFlat);
        pushLog(battle, `[${b.label}] MPが ${b.regenMpFlat} 回復。`, "good");
      }
      if (b.regenHpRate) {
        const heal = Math.round(p.maxHp * b.regenHpRate * (1 + (build.effects.healMultBonus || 0)));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        pushLog(battle, `[${b.label || "リジェネ"}] HPが ${heal} 回復。`, "good");
        emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
      }
    }
    for (const [statusId, label] of [["poison", "毒"], ["burn", "灼熱"], ["frost", "凍傷"], ["gale", "風圧"], ["pressure", "重圧"], ["confusion", "混乱"], ["peel", "剥離"], ["oblivion", "忘却"]]) {
      if (!p.statuses[statusId]) continue;
      const dmg = Math.max(1, Math.round(p.maxHp * (p.statuses[statusId].dotHpRate || 0.06)));
      p.hp = Math.max(0, p.hp - dmg);
      p.statuses[statusId].turns -= 1;
      pushLog(battle, `[${label}] ${dmg} ダメージを受けた。`, "danger");
      emitVfx(battle, { type: "popup", target: "player", text: `-${dmg} ${label}`, style: "danger" });
      if (p.statuses[statusId].turns <= 0) delete p.statuses[statusId];
    }
    if (p.statuses.seal) {
      p.statuses.seal.turns -= 1;
      if (p.statuses.seal.turns <= 0) { delete p.statuses.seal; pushLog(battle, "[封印] 封印が解けた。", "good"); }
    }
  } else {
    const e = battle.enemy;
    e.guarding = false;
    // 敵側の継続ダメージ状態異常（魔力浸食等で付与）。毒は従来どおり装甲貫通表記。
    let dotTicked = false;
    for (const [statusId, label] of [["poison", "毒(装甲貫通)"], ["burn", "灼熱"], ["frost", "凍傷"], ["gale", "風圧"], ["pressure", "重圧"], ["confusion", "混乱"], ["peel", "剥離"], ["oblivion", "忘却"]]) {
      if (!e.statuses[statusId] || e.hp <= 0) continue;
      dotTicked = true;
      const dotBase = battle.isTraining ? TRAINING_REF_HP : e.maxHp;
      const dmg = Math.max(1, Math.round(dotBase * (e.statuses[statusId].dotHpRate || 0.06)));
      e.hp = Math.max(0, e.hp - dmg);
      e.statuses[statusId].turns -= 1;
      pushLog(battle, `[${label}] ${e.name}に ${dmg} ダメージ。`, "good");
      emitVfx(battle, { type: "popup", target: "enemy", text: `${dmg} ${label.replace("(装甲貫通)", "")}`, style: "good" });
      if (e.statuses[statusId].turns <= 0) delete e.statuses[statusId];
    }
    if (e.statuses.seal) {
      e.statuses.seal.turns -= 1;
      if (e.statuses.seal.turns <= 0) delete e.statuses.seal;
    }
    if (dotTicked) checkEnemyPhase2(battle);
  }
}

function tickBuffsAfterAction(unit, oldSpd, getNewSpd) {
  const kept = [];
  for (const b of unit.buffs) {
    if (b.permanent) { kept.push(b); continue; } // 暴竜化等は戦闘終了まで減衰しない
    if (b.justApplied) {
      delete b.justApplied;
      delete b.appliedByOpponent;
      kept.push(b);
      continue;
    }
    b.durationTurns -= 1;
    if (b.durationTurns > 0) kept.push(b);
  }
  unit.buffs = kept;
  if (oldSpd && getNewSpd) {
    const newSpd = getNewSpd();
    if (newSpd !== oldSpd && unit.av > 0) {
      unit.av = rescaleAV(unit.av, oldSpd, newSpd);
    }
  }
}

// opts.appliedByOpponent: 相手の行動中に付けられたバフ/デバフ。
// justApplied 免除により実効持続が durationTurns+1 手番になるため、
// 表示側（battleView）が残り手番を実効に合わせて出すための印（C-05）。
function applyBuff(unit, buffDef, opts = {}) {
  if (buffDef.stackable) {
    const cur = unit.buffs.find((b) => b.id === buffDef.id);
    if (cur) {
      cur.durationTurns = buffDef.durationTurns;
      cur.justApplied = true;
      if (opts.appliedByOpponent) cur.appliedByOpponent = true;
      if (buffDef.atkRate) {
        // 攻撃低下は盾撃(-20%)・旧結界圧(-10%)同枠で合計を積み、最大-40%まで
        cur.atkRate = Math.max(-0.4, (cur.atkRate || 0) + buffDef.atkRate);
        cur.stacks = 1;
        cur.label = `攻撃低下-${Math.round(-cur.atkRate * 100)}%`;
      } else {
        cur.stacks = Math.min(buffDef.maxStacks || 2, (cur.stacks || 1) + 1);
      }
      return;
    }
    unit.buffs.push({ ...buffDef, stacks: 1, justApplied: true, ...(opts.appliedByOpponent ? { appliedByOpponent: true } : {}) });
    return;
  }
  unit.buffs = unit.buffs.filter((b) => b.id !== buffDef.id);
  unit.buffs.push({ ...buffDef, justApplied: true, ...(opts.appliedByOpponent ? { appliedByOpponent: true } : {}) });
}

// スナイパー・先制照準（hook: onChargeStart）: 戦闘開始時と敵がタメ予兆に
// 入った瞬間に、次撃与ダメ+25%の1回消費バフを付与する（重複は上書き）。
function aimCap(build) { return 3 + (build?.effects?.aimCapBonus || 0); }
function gainAim(battle, build, amount, reason) {
  const p = battle.player;
  const before = p.aimStacks || 0;
  p.aimStacks = Math.min(aimCap(build), before + amount);
  if (p.aimStacks > before) {
    pushLog(battle, `[照準] ${reason}——照準 ${p.aimStacks}/${aimCap(build)}。`, "highlight");
    emitVfx(battle, { type: "popup", target: "player", text: `照準 ${p.aimStacks}`, style: "shield" });
  }
}
function gainShock(battle, build, damage) {
  const p = battle.player;
  if (!damage || damage <= 0) return;
  const gain = damage * 0.1 * (1 + (build?.effects?.shockGainBonus || 0));
  p.shock = Math.min(100, (p.shock || 0) + gain);
}
// スナイパー・先制照準（hook: onChargeStart）: 戦闘開始時と敵がタメ予兆に
// 入った瞬間に照準+1。
function grantReactiveAim(battle, build, data, reason) {
  for (const sid of build?.triggerSkillIds || []) {
    const sk = data.byId.skills[sid];
    if (!sk || sk.hook !== "onChargeStart" || !sk.aimGain) continue;
    gainAim(battle, build, sk.aimGain, `${reason}を捉えた`);
  }
}

// 次撃1回消費バフ（ロックオン／先制照準）を攻撃実行時に消費して効果を返す。
// 非攻撃行動では消費しない。多段攻撃では全段に適用される。
function consumeNextAttackBuffs(battle) {
  const p = battle.player;
  const consumed = p.buffs.filter((b) => b.consumeOnAttack);
  if (!consumed.length) return { forceCrit: false, defPenBonus: 0, dmgBonus: 0, randomInflict: null };
  p.buffs = p.buffs.filter((b) => !b.consumeOnAttack);
  const out = { forceCrit: false, defPenBonus: 0, dmgBonus: 0, randomInflict: null };
  for (const b of consumed) {
    if (b.guaranteedCrit) out.forceCrit = true;
    out.defPenBonus += b.nextAttackDefPen || 0;
    out.dmgBonus += b.nextAttackDmgBonus || 0;
    if (b.randomInflict && !out.randomInflict) out.randomInflict = { ...b.randomInflict, label: b.label };
    pushLog(battle, `[${b.label}] 次撃に効果を乗せた！`, "highlight");
  }
  return out;
}

// 魔力浸食: 次撃命中時にランダムな状態異常を付与する。
// 種類・継続量・遅延は敵側 inflict の既存値を流用し、付与率は
// calcStatusChance（技量差・敵の状態異常耐性・statusRateBonus）を通す。
const RANDOM_INFLICT_POOL = [
  { status: "poison", label: "毒", duration: 3, dotHpRate: 0.05 },
  { status: "burn", label: "灼熱", duration: 3, dotHpRate: 0.05 },
  { status: "frost", label: "凍傷", duration: 3, dotHpRate: 0.04, delay: 12 },
  { status: "pressure", label: "重圧", duration: 3, dotHpRate: 0.04, delay: 14 },
  { status: "confusion", label: "混乱", duration: 3, dotHpRate: 0.03, delay: 16 },
  { status: "peel", label: "剥離", duration: 3, dotHpRate: 0.03, delay: 14 },
  { status: "oblivion", label: "忘却", duration: 3, dotHpRate: 0.03, delay: 14 },
];
function applyRandomInflict(battle, player, data, randomInflict) {
  const e = battle.enemy;
  if (!randomInflict || e.hp <= 0) return;
  const pick = RANDOM_INFLICT_POOL[Math.floor(Math.random() * RANDOM_INFLICT_POOL.length)];
  const { pUnit, eUnit, build } = getLiveUnits(battle, player, data);
  const resVal = e.statusRes[pick.status] || 0;
  const chance = calcStatusChance(randomInflict.baseRate ?? 0.85, pUnit.tec, eUnit.tec, resVal, build.effects.statusRateBonus || 0);
  if (Math.random() < chance) {
    e.statuses[pick.status] = { turns: pick.duration, dotHpRate: pick.dotHpRate };
    if (pick.delay) e.av += Math.round(pick.delay * (1 - (e.delayRes || 0)));
    pushLog(battle, `[${randomInflict.label || "魔力浸食"}] ${e.name}に [${pick.label}] を付与！`, "highlight");
    emitVfx(battle, { type: "popup", target: "enemy", text: pick.label, style: "danger" });
    emitBossVoice(battle, "onStatus", "状態異常");
    firePlayerTriggers("onKillOrStatus", battle, player, data);
  } else {
    pushLog(battle, `[${randomInflict.label || "魔力浸食"}] ${e.name}は [${pick.label}] に抵抗した。`, "muted");
  }
}

// 大剣士の陽/陰カウント加算（上限6）。which: "sun" | "moon" | "lesser"
function gainSunMoonCount(battle, which, label) {
  const p = battle.player;
  let key = which === "sun" ? "sunCount" : which === "moon" ? "moonCount" : null;
  if (!key) key = p.sunCount <= p.moonCount ? "sunCount" : "moonCount"; // 同数は陽優先
  if (p[key] >= 6) return false;
  p[key] += 1;
  pushLog(
    battle,
    `[${label}] ${key === "sunCount" ? "陽" : "陰"}カウント ${p[key]}/6（陽${p.sunCount}/6 陰${p.moonCount}/6）`,
    p.sunCount >= 6 && p.moonCount >= 6 ? "highlight" : "good"
  );
  if (p.sunCount >= 6 && p.moonCount >= 6) {
    emitVfx(battle, { type: "popup", target: "player", text: "双刻完成!", style: "crit" });
  }
  return true;
}

// C-14: 撃破経路（反撃・パリィ反撃・ジャストパリィ反撃・DoT等）でも
// 「撃破または状態異常付与時」トリガーを発火させる共通入口。
// 同一行動内の二重発火は maxPerAction（マナリチャージ）側で防ぐ。
function fireOnKillOrStatusIfDead(battle, player, data) {
  if (battle.enemy.hp <= 0 && battle.player.hp > 0) {
    firePlayerTriggers("onKillOrStatus", battle, player, data);
  }
}

function firePlayerTriggers(hook, battle, player, data, ctx = {}) {
  const { pUnit, eUnit, build } = getLiveUnits(battle, player, data);
  // maxPerAction は「1行動につき1回」。多段攻撃（敵2連撃・自連撃）で
  // ヒットごとに呼ばれても二重発動しないよう、行動単位の集合を共有する。
  // 集合は executePlayerAction / executeEnemyTurn の冒頭でリセットする。
  if (!battle._actionTriggerIds) battle._actionTriggerIds = new Set();
  const triggeredIds = battle._actionTriggerIds;

  const followStance = battle.player.buffs.find((b) => b.followUpExtraRolls);
  const triggerIds = [...build.triggerSkillIds];
  if (followStance && hook === "onHit" && triggerIds.includes("sk_sub_follow_up")) {
    triggerIds.push("sk_sub_follow_up"); // 追撃の構え: 抽選2回（最大2回発動）
  }
  let followUpFired = 0;
  for (const sid of triggerIds) {
    const sk = data.byId.skills[sid];
    if (!sk || sk.hook !== hook) continue;
    if (sk.id === "sk_sub_follow_up" && followStance) {
      if (followUpFired >= 2) continue;
    } else if (sk.maxPerAction && triggeredIds.has(sid)) continue;
    if (sk.maxPerBattle && (battle.player.usedPerBattleTriggers[sid] || 0) >= sk.maxPerBattle) continue;

    // C-03: HP閾値系（自動応急処置・闘志燃焼）はダメージ適用後に判定する。
    // 被弾前（incomingDamageRef あり）の呼び出しでは発火させず、適用後の
    // ctx.postDamage 呼び出しでのみ閾値を見て発火する。逆に適用後の呼び出しでは
    // 軽減・反撃系を再発火させない。
    const isPostHpTrigger = Boolean(sk.requirePostHpRateBelow || sk.requireHpRateBelow);
    if (hook === "onDamaged" && isPostHpTrigger && !ctx.postDamage) continue;
    if (hook === "onDamaged" && ctx.postDamage && !isPostHpTrigger) continue;
    if (sk.requireHpRateBelow && battle.player.hp / battle.player.maxHp > sk.requireHpRateBelow) continue;
    if (sk.requirePostHpRateBelow && battle.player.hp / battle.player.maxHp > sk.requirePostHpRateBelow) continue;
    if (sk.requirePrevHpRateAbove && (ctx.prevHp || 0) / battle.player.maxHp < sk.requirePrevHpRateAbove) continue;

    if (sk.talismanGuard && !(battle.player.talismans || []).length) continue;
    let rate = calcTriggerChance(sk.baseRate ?? 1.0, pUnit.luk, build.effects.triggerBonus || 0);
    if (sk.id === "sk_sub_follow_up" && followStance) {
      rate = Math.min(0.95, rate + (followStance.followUpRateBonus || 0));
    }
    if (Math.random() >= rate) continue;

    triggeredIds.add(sid);
    if (sk.id === "sk_sub_follow_up") followUpFired += 1;
    if (sk.maxPerBattle) {
      battle.player.usedPerBattleTriggers[sid] = (battle.player.usedPerBattleTriggers[sid] || 0) + 1;
    }

    if (hook === "onLethal") {
      battle.player.hp = 1;
      pushLog(battle, `[反応：${sk.name}] 致死ダメージをHP1で踏みとどまった！`, "highlight");
      emitVfx(battle, { type: "cutin", tone: "warn", speaker: sk.name, text: "致死の一撃をHP1で耐え切った！", duration: 1100 });
      return true;
    }

    if (sk.talismanGuard) {
      battle.player.talismans.shift();
      pushLog(battle, `[反応：${sk.name}] 札1枚を消費（残り${battle.player.talismans.length}枚）。`, "highlight");
    }
    if (sk.mitigateOnTrigger && ctx.incomingDamageRef) {
      ctx.incomingDamageRef.value = sk.mitigateOnTrigger >= 1 ? 0 : Math.max(1, Math.round(ctx.incomingDamageRef.value * (1 - sk.mitigateOnTrigger)));
      pushLog(battle, `[反応：${sk.name}] ダメージ軽減！`, "highlight");
    }

    if (sk.bonusGoldPerLv) {
      const g = battle.enemy.lv * sk.bonusGoldPerLv;
      battle.bonusGold += g;
      pushLog(battle, `[反応：${sk.name}] 追加で ${g}G 獲得。`, "good");
    }

    if (sk.mpRecover) {
      battle.player.mp = Math.min(battle.player.maxMp, battle.player.mp + sk.mpRecover);
      pushLog(battle, `[反応：${sk.name}] MPが ${sk.mpRecover} 回復。`, "good");
    }
    if (sk.mpRecoverRate) {
      const rec = Math.max(1, Math.round(battle.player.maxMp * sk.mpRecoverRate));
      battle.player.mp = Math.min(battle.player.maxMp, battle.player.mp + rec);
      pushLog(battle, `[反応：${sk.name}] MPが ${rec} 回復。`, "good");
    }
    if (sk.mpRefundRate && battle.player.lastMpSpent > 0) {
      const ref = Math.round(battle.player.lastMpSpent * sk.mpRefundRate);
      battle.player.mp = Math.min(battle.player.maxMp, battle.player.mp + ref);
      pushLog(battle, `[反応：${sk.name}] 消費MP ${ref} 返還！`, "highlight");
    }
    if (sk.healHpRate) {
      const heal = Math.round(battle.player.maxHp * sk.healHpRate * (1 + (build.effects.healMultBonus || 0)));
      battle.player.hp = Math.min(battle.player.maxHp, battle.player.hp + heal);
      pushLog(battle, `[反応：${sk.name}] HPが ${heal} 回復！`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
    }
    if (sk.grantSelfBuff) {
      applyBuff(battle.player, sk.grantSelfBuff, { appliedByOpponent: hook === "onDamaged" });
      pushLog(battle, `[反応：${sk.name}] ${sk.grantSelfBuff.label} が発動！`, "highlight");
    }
    if (sk.selfAvReduceRate) {
      battle.player.av = Math.max(0, battle.player.av * (1 - sk.selfAvReduceRate));
      pushLog(battle, `[反応：${sk.name}] 残りAVを ${Math.round(sk.selfAvReduceRate * 100)}% 短縮！`, "highlight");
    }

    let attackSpec = sk.counter || sk.followUp;
    if (attackSpec && sk.counterElementFromSeal && battle.player.swordSeal) {
      attackSpec = { ...attackSpec, element: battle.player.swordSeal.element };
    }
    if (attackSpec && battle.enemy.hp > 0) {
      const extraMult = sk.counter ? 1 + (build.effects.counterMultBonus || 0) : 1.0;
      let totalCounterDmg = 0; let counterCrit = false;
      for (let ch = 0; ch < (attackSpec.hits || 1); ch++) {
        if (battle.enemy.hp <= 0) break;
        const res = calcAttack(pUnit, eUnit, attackSpec, {
          atkEffects: build.effects,
          extraMult,
          targetBroken: battle.enemy.breakTurns > 0,
          targetArmorMit: battle.enemy.armor > 0 ? battle.enemy.armorPhysMit : 0,
        });
        totalCounterDmg += res.damage; counterCrit = counterCrit || res.isCrit;
        battle.enemy.hp = Math.max(0, battle.enemy.hp - res.damage);
      }
      const res = { damage: totalCounterDmg, isCrit: counterCrit };
      pushLog(
        battle,
        `[反応：${sk.name}] ${res.isCrit ? "[会心] " : ""}${battle.enemy.name}に ${res.damage} ダメージ！`,
        "highlight"
      );
      emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
      emitVfx(battle, { type: "effect", kind: resolveEffectKind({ ...sk, element: attackSpec.element || sk.element }), target: "enemy", crit: res.isCrit });
      emitVfx(battle, {
        type: "popup",
        target: "enemy",
        text: `${res.damage}`,
        label: res.isCrit ? "会心!" : sk.name,
        style: res.isCrit ? "crit" : "normal",
      });
      if (sk.counter && build.effects.counterDelay && battle.enemy.hp > 0) {
        const d = Math.round(build.effects.counterDelay * (1 - battle.enemy.delayRes));
        battle.enemy.av += d;
      }
      checkEnemyPhase2(battle);
    }

    if (sk.gainLesserCount) {
      // 大剣士・斬り返し: 少ない方の刻印カウント+1（同数は陽優先、両方6ならなし）
      gainSunMoonCount(battle, "lesser", sk.name);
    }

    if (sk.echoMult && ctx.castSkill && battle.enemy.hp > 0) {
      const echoSkill = { ...ctx.castSkill, mult: (ctx.castSkill.mult ?? 1.0) * sk.echoMult, sureHit: true };
      const res = calcAttack(pUnit, eUnit, echoSkill, {
        atkEffects: build.effects,
        targetBroken: battle.enemy.breakTurns > 0,
      });
      battle.enemy.hp = Math.max(0, battle.enemy.hp - res.damage);
      pushLog(battle, `[反応：${sk.name}] 追撃魔導で ${res.damage} ダメージ！`, "highlight");
      emitVfx(battle, { type: "popup", target: "enemy", text: `${res.damage}`, label: "ECHO", style: "crit" });
      checkEnemyPhase2(battle);
    }
  }
  return false;
}


// --- v1.1第2段階: 新3職の核 ---
export const CHANT_MULTS = { 1: 1.5, 2: 3.2, 3: 5.5, 4: 7.5 };
const TALISMAN_ORDER = ["wind", "fire", "earth", "thunder", "water"]; // 木→火→土→金→水
export function applySwordSeal(battle, element, player, data) {
  const p = battle.player;
  if (battle.phase !== "waiting_player") return { ok: false, reason: "今は切替できない" };
  if (!ELEMENT_LABELS[element]) return { ok: false, reason: "属性が不正" };
  if ((p.swordSeal?.lockTurns || 0) > 0) return { ok: false, reason: `剣印は切替後2手番、再切替不可（残り${p.swordSeal.lockTurns}手番）` };
  if (p.mp < 12) return { ok: false, reason: "MP不足(12)" };
  p.mp -= 12;
  p.swordSeal = { element, justSwitched: true, lockTurns: 2 };
  pushLog(battle, `[剣印] 剣に${ELEMENT_LABELS[element]}属性を宿した。次の1撃は追撃200%（MP-12、行動消費なし）。`, "highlight");
  emitVfx(battle, { type: "popup", target: "player", text: `剣印・${ELEMENT_LABELS[element]}`, style: "shield" });
  return { ok: true };
}
function sealPursuit(battle, player, data, rate = 0.6) {
  const p = battle.player, e = battle.enemy;
  if (!p.swordSeal || e.hp <= 0) return 0;
  const { pUnit, eUnit, build } = getLiveUnits(battle, player, data);
  const weak = e.elementWeak === p.swordSeal.element;
  let mult = rate * (p.swordSeal.justSwitched ? 2 : 1);
  if (weak) mult *= 1 + (build.effects.weakElementBonus || 0);
  const shots = build.effects.sealDoublePursuit ? [1, 0.5] : [1];
  let total = 0;
  for (const f of shots) {
    if (e.hp <= 0) break;
    const res = calcAttack(pUnit, eUnit, { id: "seal_pursuit", name: "剣印追撃", damageType: "magical", scaling: { mag: 1.0 }, mult: mult * f, element: p.swordSeal.element, sureHit: true },
      { atkEffects: build.effects, targetBroken: e.breakTurns > 0 });
    e.hp = Math.max(0, e.hp - res.damage); total += res.damage;
    pushLog(battle, `[剣印追撃・${ELEMENT_LABELS[p.swordSeal.element]}] ${res.isWeak ? "[弱点] " : ""}${res.damage} ダメージ！`, "highlight");
    emitVfx(battle, { type: "popup", target: "enemy", text: `${res.damage}`, label: res.isWeak ? "弱点!" : "剣印追撃", style: "crit" });
  }
  p.swordSeal.justSwitched = false;
  if (build.effects.magicBreath && total > 0) {
    applyBuff(p, { id: "buff_magic_breath", label: "魔剣の呼吸 次物理+10%", durationTurns: 2, consumeOnAttack: true, nextAttackDmgBonus: 0.1 });
  }
  checkEnemyPhase2(battle);
  return total;
}
function releaseChant(battle, player, data, multOverride = null) {
  const p = battle.player, e = battle.enemy;
  const chant = p.chant; if (!chant) return;
  p.chant = null;
  const { pUnit, eUnit, build } = getLiveUnits(battle, player, data);
  const res = calcAttack(pUnit, eUnit, { id: "chant_release", name: chant.name, damageType: "magical", scaling: { mag: 1.0 }, mult: multOverride ?? chant.mult, sureHit: true, defPen: chant.defPen || 0 },
    { atkEffects: build.effects, targetBroken: e.breakTurns > 0 });
  e.hp = Math.max(0, e.hp - res.damage);
  pushLog(battle, `[${chant.name}] 詠唱完成——魔法${Math.round((multOverride ?? chant.mult) * 100)}%で ${res.damage} ダメージ！`, "highlight");
  emitVfx(battle, { type: "popup", target: "enemy", text: `${res.damage}`, label: chant.name, style: "crit" });
  if (chant.aoe && battle.enemies.length > 1) {
    for (const other of battle.enemies) {
      if (other === e || other.hp <= 0) continue;
      const oUnit = getLiveUnits(battle, player, data).eUnits[other.enemyIndex];
      const oRes = calcAttack(pUnit, oUnit, { id: "chant_release", name: chant.name, damageType: "magical", scaling: { mag: 1.0 }, mult: multOverride ?? chant.mult, sureHit: true, defPen: chant.defPen || 0 },
        { atkEffects: build.effects, targetBroken: other.breakTurns > 0 });
      other.hp = Math.max(0, other.hp - oRes.damage);
      pushLog(battle, `[${chant.name}・全体] ${other.name}に ${oRes.damage} ダメージ！`, "highlight");
      emitVfx(battle, { type: "popup", target: "enemy", enemyIndex: other.enemyIndex, text: `${oRes.damage}`, label: chant.name, style: "crit" });
      if (other.hp <= 0) pushLog(battle, `【撃破】${other.name}を倒した！`, "highlight");
    }
  }
  emitVfx(battle, { type: "shake" });
  if (build.effects.chantMastery) p.mp = Math.min(p.maxMp, p.mp + 5);
  checkEnemyPhase2(battle);
  if (e.hp > 0) firePlayerTriggers("onCastMagic", battle, player, data, {});
}

// opts.deferAdvance=true の場合、プレイヤー行動だけを実行して敵ターンへは
// 進めない（phase="animating" で操作ロックし、main.jsが間を置いて
// advanceBattleStep を呼ぶ）。既定は従来どおり同期で次手番まで進める。
export function executePlayerAction(battle, action, player, expedition, data, opts = {}) {
  if (battle.phase !== "waiting_player") return;
  // v1.2: 単体技の対象選択（タップ／キー）。全体技は全敵命中。
  if (action && Number.isInteger(action.targetIndex)) setBattleTarget(battle, action.targetIndex);
  ensureBattleTarget(battle);
  // C-18/C-27：却下される行動では恩恵枠の確保（drop_up確定等）や増幅MP消費
  // などの副作用を先に走らせない。副作用の前に行動の妥当性を検証する。
  {
    const reject = (msg) => {
      pushLog(battle, msg, "warn");
      battle.phase = "waiting_player";
    };
    if (!action || typeof action.type !== "string") { reject("その行動は実行できない。"); return; }
    if (action.type === "skill") {
      const sk = data.byId.skills[action.skillId];
      if (!sk) { reject("そのスキルは見つからない。"); return; }
      // 反応技の却下条件は行動処理側の判定に委ね、ここでは通常技のみ検証する。
      if (!sk.trigger) {
        const chk = canUseSkill(sk, battle, player, data, action);
        if (!chk.ok) { reject(chk.reason || "そのスキルは使えない。"); return; }
      }
    } else if (action.type === "pouch_item") {
      // v1.0.37：実呼び出しは itemId ではなく expedition.pouch の
      // pouchIndex を渡す。検証側も同じ形で解決する。
      const pouch = Array.isArray(expedition?.pouch) ? expedition.pouch : [];
      let pouchIndex = Number(action.pouchIndex);
      if (!Number.isInteger(pouchIndex) || pouchIndex < 0 || pouchIndex >= pouch.length) {
        pouchIndex = action.itemId ? pouch.indexOf(action.itemId) : -1;
      }
      const itemId = pouchIndex >= 0 ? pouch[pouchIndex] : action.itemId;
      const item = data.byId.consumables[itemId];
      if (!item || !item.effect || pouchIndex < 0) { reject("そのアイテムは使えない。"); return; }
      action.pouchIndex = pouchIndex;
      action.itemId = itemId;
      if (action.amplify) {
        const chk = canUseSkill(data.byId.skills.sk_al_amplify, battle, player, data, { itemId });
        if (!chk.ok) { reject(chk.reason || "錬金・増幅は使えない。"); return; }
      }
    } else if (action.type === "airborne") {
      if (!battle.player.airborne) { reject("滞空中ではない。"); return; }
      if (!["continue", "fall", "crash", "meteor"].includes(action.choice || "fall")) {
        reject("その落下行動は実行できない。");
        return;
      }
    } else if (!["basic", "guard", "chant_continue"].includes(action.type)) {
      // v1.0.37：通常攻撃の実アクション名は "basic"。
      // 旧検証の "attack" だけを許可していたため、1キーと
      // 通常攻撃ボタンがどちらも却下されていた。
      reject("その行動は実行できない。");
      return;
    }
  }
  battle._actionTriggerIds = new Set(); // maxPerAction 反応の行動単位リセット
  const { pUnit, eUnit, build } = getLiveUnits(battle, player, data);
  const oldSpd = pUnit.spd;
  const p = battle.player;
  const e = battle.enemy;
  const activeBonus = battle.bonusQueue[battle.turnCount] || null;

  if (activeBonus) {
    if (activeBonus.id === "drop_up") {
      battle.dropBonusTriggered = true;
      pushLog(battle, `[恩恵：${activeBonus.label}] この戦闘のドロップ率+50%を確保！`, "highlight");
    } else {
      pushLog(battle, `[恩恵：${activeBonus.label}] 発動！`, "highlight");
    }
  }

  let avWeight = 1.0;
  const trainingHpBefore = battle.isTraining ? battle.enemies.reduce((sum, x) => sum + x.hp, 0) : null;
  let avShortenFromHpCost = false;
  let avReduceRate = 0; // 双刻の構え等: 次行動AV短縮率
  let instantExtraTurn = false;
  p.lastMpSpent = 0;

  const wasJustLanded = Boolean(p.justLanded);
  // 錬金・増幅はポーチ使用として処理する（MP6・魔法瓶+1・増幅率付き）
  if (action.type === "skill" && data.byId.skills[action.skillId]?.amplifyItem) {
    const ampSkill = data.byId.skills[action.skillId];
    if (!expedition.pouch[action.pouchIndex]) return;
    const chk = canUseSkill(ampSkill, battle, player, data, { itemId: expedition.pouch[action.pouchIndex] });
    if (!chk.ok) return;
    p.mp = Math.max(0, p.mp - chk.mpCost);
    p.lastMpSpent = chk.mpCost;
    if (skill.maxUsesPerBattle && !skill.assassinUltimate && !skill.philosopherStone && !skill.requireSunMoon) {
      p.usedBattleSkills[skill.id] = (p.usedBattleSkills[skill.id] || 0) + 1;
    }
    if (skill.aimGain) gainAim(battle, build, skill.aimGain, skill.name);
    action = { type: "pouch_item", pouchIndex: action.pouchIndex, amplify: true };
  }
  if (action.type === "airborne") {
    const air = p.airborne;
    if (!air) return;
    const choice = action.choice || "fall";
    if (choice === "continue" && air.turnsLeft > 1) {
      air.turnsLeft -= 1;
      avWeight = air.airAvWeight / air.maxAirTurns;
      pushLog(battle, `[滞空] ${air.name}——空に留まる（残り${air.turnsLeft}手番）。`, "highlight");
      emitVfx(battle, { type: "popup", target: "player", text: "滞空継続", style: "shield" });
    } else {
      // 落下（通常／崩落槍／流星）
      const earlyBonus = (air.turnsLeft - 1) * 0.30;
      let fallMult = air.fallMult + earlyBonus;
      let armorBreakAmt = air.armorBreak || 0;
      let delayAmt = 0;
      let critBonus = build.effects.fallCritBonus || 0;
      let landingRate = air.landingAvRate || 0;
      let fallName = `${air.name}・落下`;
      if (choice === "crash" && build.effects.fallSkillCrash) {
        if (p.mp < 4) return;
        p.mp -= 4; fallMult -= 0.20; armorBreakAmt += 3; delayAmt = 25; fallName = "崩落槍";
      } else if (choice === "meteor" && build.effects.fallSkillMeteor) {
        if (p.mp < 8 || (p.cooldowns.sk_dr_meteor || 0) > 0) return;
        p.mp -= 8; p.cooldowns.sk_dr_meteor = 4; fallMult += 0.90; critBonus += 0.30; landingRate = 0; fallName = "流星";
      }
      p.airborne = null;
      p.justLanded = true;
      avWeight = 1.10 * (1 + landingRate);
      const fallSkill = {
        id: "dragoon_fall", name: fallName, damageType: "physical",
        scaling: { atk: 0.95, spd: 0.25 }, mult: fallMult,
        defPen: air.defPen || 0, sureHit: Boolean(air.sureHit),
        accBonus: build.effects.fallAccBonus || 0, critBonus,
      };
      const nextBuff = consumeNextAttackBuffs(battle);
      if (nextBuff.defPenBonus) fallSkill.defPen += nextBuff.defPenBonus;
      const extraMult = (activeBonus?.id === "dmg_up" ? 1.5 : 1.0) * (1 + nextBuff.dmgBonus) * (e.guarding ? 0.65 : 1.0);
      const res = calcAttack(pUnit, eUnit, fallSkill, {
        atkEffects: build.effects,
        forceCrit: activeBonus?.id === "crit" || nextBuff.forceCrit,
        extraMult,
        targetBroken: e.breakTurns > 0,
        targetArmorMit: e.armor > 0 ? e.armorPhysMit : 0,
      });
      if (res.isEvaded) {
        pushLog(battle, `[${fallName}] 落下攻撃（倍率${fallMult.toFixed(2)}）→ 回避された！`, "muted");
        emitVfx(battle, { type: "popup", target: "enemy", text: "MISS", style: "miss" });
      } else {
        e.hp = Math.max(0, e.hp - res.damage);
        pushLog(battle, `[${fallName}] ${res.isCrit ? "[会心] " : ""}落下攻撃（倍率${fallMult.toFixed(2)}${earlyBonus ? `・早期落下+${earlyBonus.toFixed(2)}` : ""}）→ ${res.damage} ダメージ！`, "highlight");
        emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
        emitVfx(battle, { type: "shake" });
        emitVfx(battle, { type: "popup", target: "enemy", text: `${res.damage}`, label: res.isCrit ? "落下会心!" : fallName, style: "crit" });
        p.mp = Math.min(p.maxMp, p.mp + 3);
        if (armorBreakAmt > 0 && e.hp > 0) shredEnemyArmor(battle, armorBreakAmt, fallName);
        if (delayAmt && e.hp > 0) { const d = Math.round(delayAmt * (1 - e.delayRes)); e.av += d; pushLog(battle, `敵の行動を AV+${d} 遅延させた。`, "good"); }
        if (air.cancelCharge && e.hp > 0 && (e.chargeBonus > 0 || e.nextIntent?.kind === "charge" || e.nextIntent?.isHeavy)) {
          e.chargeBonus = 0; e.nextIntent = e.skills[0];
          pushLog(battle, `[${fallName}] 敵の予兆を中断した！`, "highlight");
        }
        applyRandomInflict(battle, player, data, nextBuff.randomInflict);
        if (res.isCrit && build.effects.fallCritFollowUp && e.hp > 0) {
          p.mp = Math.min(p.maxMp, p.mp + 5);
          const fu = calcAttack(pUnit, eUnit, { id: "fall_follow", name: "落下の余波", damageType: "physical", scaling: { atk: 0.8 }, mult: 0.8, sureHit: true },
            { atkEffects: build.effects, targetBroken: e.breakTurns > 0, targetArmorMit: e.armor > 0 ? e.armorPhysMit : 0 });
          e.hp = Math.max(0, e.hp - fu.damage);
          pushLog(battle, `[落下の余波] 追撃 ${fu.damage} ダメージ＋MP+5！`, "highlight");
          emitVfx(battle, { type: "popup", target: "enemy", text: `${fu.damage}`, label: "余波!", style: "crit" });
        }
        checkEnemyPhase2(battle);
        if (e.hp > 0) firePlayerTriggers("onHit", battle, player, data);
      }
      // 滞空明けバフ（竜の血脈／空の支配者）
      if (build.effects.afterFallPhysDmg) applyBuff(p, { id: "buff_after_fall", label: "滞空明け 物理+12%", durationTurns: 1, physDmgMult: build.effects.afterFallPhysDmg });
      if (build.effects.afterFallMit) applyBuff(p, { id: "buff_after_fall_mit", label: "滞空明け 被ダメ-20%", durationTurns: 1, allMitFlat: build.effects.afterFallMit });
      p.actedDefensiveWindow = false;
    }
  } else if (action.type === "basic") {
    // 武闘家・体術の極意: 通常攻撃が2連化（各段0.60・各段会心判定）
    const basicHits = Math.max(1, Math.round(build.effects.normalAttackHits || 1));
    const basicSkill = {
      id: "basic", name: "通常攻撃", damageType: "physical", scaling: { atk: 1.0 },
      mult: basicHits > 1 ? (build.effects.normalAttackMult ?? 0.6) : 1.0,
    };
    const nextBuff = consumeNextAttackBuffs(battle);
    if (nextBuff.defPenBonus) basicSkill.defPen = nextBuff.defPenBonus;
    const stackMult = 1 + (build.effects.attackStackDmg || 0) * (p.attackStacks || 0);
    const extraMult = (activeBonus?.id === "dmg_up" ? 1.5 : 1.0) * (1 + nextBuff.dmgBonus) * stackMult;
    let anyHit = false;
    for (let h = 0; h < basicHits; h++) {
      if (e.hp <= 0) break;
      const res = calcAttack(pUnit, eUnit, basicSkill, {
        atkEffects: build.effects,
        forceCrit: activeBonus?.id === "crit" || nextBuff.forceCrit,
        extraMult: extraMult * (e.guarding ? 0.65 : 1.0),
        targetBroken: e.breakTurns > 0,
        targetArmorMit: e.armor > 0 ? e.armorPhysMit : 0,
      });
      if (res.isEvaded) {
        pushLog(battle, `通常攻撃${basicHits > 1 ? `(${h + 1}段目)` : ""} → 回避された！`, "muted");
        emitVfx(battle, { type: "popup", target: "enemy", text: "MISS", style: "miss" });
        continue;
      }
      anyHit = true;
      if (res.isCrit && build.effects.critAvReduce) p.critAvReducePending = true;
      e.hp = Math.max(0, e.hp - res.damage);
      pushLog(
        battle,
        `通常攻撃${basicHits > 1 ? `(${h + 1}/${basicHits})` : ""} → ${res.isCrit ? "[会心] " : ""}${res.lowHpActive ? "[背水x2] " : ""}${res.armorMitigated ? "[装甲軽減] " : ""}${res.damage} ダメージ！`,
        res.isCrit ? "highlight" : "normal"
      );
      emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
      emitVfx(battle, { type: "effect", kind: player.mainJobId === "main_monk" ? "blunt" : player.mainJobId === "main_sniper" ? "shot" : "slash", target: "enemy", crit: res.isCrit });
      if (res.isCrit || res.lowHpActive) emitVfx(battle, { type: "shake" });
      emitVfx(battle, {
        type: "popup",
        target: "enemy",
        text: `${res.damage}`,
        label: res.lowHpActive ? "背水x2!" : e.breakTurns > 0 ? "解体中!" : res.isCrit ? "会心!" : "",
        style: res.isCrit || res.lowHpActive || e.breakTurns > 0 ? "crit" : "normal",
      });
    }
    if (anyHit) {
      if (build.effects.magicBreath) p.mp = Math.min(p.maxMp, p.mp + 2);
      sealPursuit(battle, player, data);
      if (basicHits >= 2 && build.effects.multiHitMpRecover) p.mp = Math.min(p.maxMp, p.mp + build.effects.multiHitMpRecover);
      if ((build.effects.armorBreakBonus || 0) > 0 && e.hp > 0) {
        shredEnemyArmor(battle, build.effects.armorBreakBonus, "破甲武器");
      }
      applyRandomInflict(battle, player, data, nextBuff.randomInflict);
      checkEnemyPhase2(battle);
      if (e.hp > 0) firePlayerTriggers("onHit", battle, player, data);
    }
    if (build.effects.attackStackDmg) {
      p.attackStacks = Math.min(4, (p.attackStacks || 0) + 1);
    }
    p.actedDefensiveWindow = false; // 自ターン攻撃実行後に迎撃フラグをクリア
    const regen = (build.effects.mpRegenBonus || 0); // 基礎MP回復は撤去
    p.mp = Math.min(p.maxMp, p.mp + regen);
    if (build.effects.normalAttackHpBonus) p.hp = Math.min(p.maxHp, p.hp + build.effects.normalAttackHpBonus);
  } else if (action.type === "chant_continue") {
    if (!p.chant) { pushLog(battle, "詠唱中ではない。", "warn"); }
    else {
      p.chant.turnsLeft -= 1;
      if (p.chant.turnsLeft <= 0) releaseChant(battle, player, data);
      else {
        pushLog(battle, `[詠唱] ${p.chant.name}——残り${p.chant.turnsLeft}手番。`, "highlight");
        emitVfx(battle, { type: "popup", target: "player", text: `詠唱 残${p.chant.turnsLeft}`, style: "shield" });
      }
    }
    p.actedDefensiveWindow = false;
  } else if (action.type === "guard") {
    avWeight = 0.85;
    p.actedDefensiveWindow = true;
    if (p.attackStacks > 0) {
      p.attackStacks = 0; // 闘神の呼吸は防御コマンドでリセット
      pushLog(battle, "[闘神の呼吸] 防御で累積がリセットされた。", "muted");
    }
    applyBuff(p, { id: "buff_basic_guard", label: "防御", durationTurns: 1, allMitFlat: 0.30 });
    const regen = (build.effects.mpRegenBonus || 0); // 基礎MP回復は撤去
    p.mp = Math.min(p.maxMp, p.mp + regen);
    pushLog(battle, `防御態勢（次手番まで被ダメ-30%・MP+${regen}）。`, "good");
    emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
  } else if (action.type === "pouch_item") {
    const slotIndex = action.pouchIndex;
    const itemId = expedition.pouch[slotIndex];
    const item = data.byId.consumables[itemId];
    if (!item) return;

    // Consume from expedition pouch AND permanent stock
    expedition.pouch.splice(slotIndex, 1);
    player.consumables[itemId] = Math.max(0, (player.consumables[itemId] || 0) - 1);
    // 錬金・増幅: 1.6倍（同じ品の連続錬金は1.35→1.15へ逓減）、AV0.80×0.9、魔法瓶+1
    let amp = 1.0;
    if (action.amplify) {
      const streak = p.amplifyStreak?.itemId === itemId ? p.amplifyStreak.count : 0;
      amp = [1.6, 1.35, 1.15][Math.min(2, streak)];
      p.amplifyStreak = { itemId, count: streak + 1 };
      avWeight = 0.80 * (1 - (build.effects.alchemyAvReduce || 0));
      p.flasks = Math.min(3, (p.flasks || 0) + 1);
      pushLog(battle, `[錬金・増幅] ${item.name}を${amp}倍で増幅発動！（魔法瓶 ${p.flasks}/3）`, "highlight");
    } else {
      avWeight = item.avWeight || 0.65;
    }
    const fx = item.effect;

    if (fx.type === "healHpRate") {
      const rate = action.amplify ? Math.min(0.70, fx.value * amp) : fx.value;
      const heal = Math.round(p.maxHp * rate * (1 + (build.effects.healMultBonus || 0)));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      if (fx.cureStatus) p.statuses = {};
      pushLog(battle, `[ポーチ:${item.name}] HPが ${heal} 回復！${fx.cureStatus ? " 状態異常も解除した。" : ""}`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
    } else if (fx.type === "armorBreakDelay") {
      const d = Math.round((fx.delay || 35) * (action.amplify ? 1.5 : 1) * (1 - e.delayRes));
      if (fx.armorBreak) shredEnemyArmor(battle, fx.armorBreak + (action.amplify ? 1 : 0), item.name);
      e.av += d;
      pushLog(battle, `[ポーチ:${item.name}] 装甲を削り、敵の行動順を AV+${d} 遅延させた！`, "highlight");
      emitVfx(battle, { type: "hit", target: "enemy", flash: "cyan" });
      emitVfx(battle, { type: "shake" });
    } else if (fx.type === "healMpRate") {
      const rec = Math.round(p.maxMp * (action.amplify ? Math.min(0.70, fx.value * amp) : fx.value));
      p.mp = Math.min(p.maxMp, p.mp + rec);
      pushLog(battle, `[ポーチ:${item.name}] MPが ${rec} 回復！`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: `+${rec} MP`, style: "shield" });
    } else if (fx.type === "cureStatus") {
      p.statuses = {};
      const heal = Math.round(p.maxHp * (action.amplify ? 0.30 : (fx.healHpRate || 0)));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      pushLog(battle, `[ポーチ:${item.name}] 状態異常解除＆HP ${heal} 回復。`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
    } else if (fx.type === "cancelIntentAndDelay") {
      const d = Math.round((fx.delay || 40) * (action.amplify ? 1.5 : 1) * (1 - e.delayRes));
      e.av += d;
      if (fx.armorBreak) shredEnemyArmor(battle, fx.armorBreak + (action.amplify ? 1 : 0), item.name);
      if (e.chargeBonus > 0 || e.nextIntent?.kind === "charge" || e.nextIntent?.isHeavy) {
        e.chargeBonus = 0;
        e.nextIntent = e.skills[0];
        pushLog(battle, `[ポーチ:${item.name}] 敵の予兆を粉砕し、AV+${d} 遅延させた！`, "highlight");
        emitBossVoice(battle, "onStatus", "予兆妨害");
      } else {
        pushLog(battle, `[ポーチ:${item.name}] 敵の行動順を AV+${d} 遅延させた。`, "good");
      }
      emitVfx(battle, { type: "hit", target: "enemy", flash: "cyan" });
    } else if (fx.type === "shredArmorAndFragile") {
      if (fx.armorBreak) shredEnemyArmor(battle, fx.armorBreak + (action.amplify ? 1 : 0), item.name);
      const acidRate = action.amplify ? -0.30 : -0.20;
      applyBuff(e, { id: "debuff_acid", label: `腐食${Math.round(acidRate * 100)}%`, durationTurns: (fx.durationTurns || 3) + (action.amplify ? 1 : 0), defRate: acidRate, magRate: acidRate }, { appliedByOpponent: true });
      pushLog(battle, `[ポーチ:${item.name}] 敵の防御・魔力を${Math.round(-acidRate * 100)}%低下！`, "highlight");
      emitVfx(battle, { type: "hit", target: "enemy", flash: "cyan" });
      emitBossVoice(battle, "onStatus", "装甲腐食");
    } else if (fx.type === "healHpMpRate") {
      const cap = action.amplify ? 0.50 : 1;
      const heal = Math.round(p.maxHp * Math.min(cap, fx.hpRate * (action.amplify ? amp : 1)) * (1 + (build.effects.healMultBonus || 0)));
      const rec = Math.round(p.maxMp * Math.min(cap, fx.mpRate * (action.amplify ? amp : 1)));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.mp = Math.min(p.maxMp, p.mp + rec);
      pushLog(battle, `[ポーチ:${item.name}] HPが ${heal}、MPが ${rec} 回復！`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: `+${heal} / +${rec}MP`, style: "heal" });
    } else if (fx.type === "regen") {
      const rate = action.amplify ? 0.13 : fx.regenHpRate;
      const turns = fx.durationTurns + (action.amplify ? 1 : 0);
      applyBuff(p, { id: "buff_regen_salve", label: "再生", durationTurns: turns, regenHpRate: rate });
      pushLog(battle, `[ポーチ:${item.name}] ${turns}手番、手番ごとに最大HPの${Math.round(rate * 100)}%を回復する。`, "good");
    } else if (fx.type === "statusWard") {
      const bonus = action.amplify ? 0.65 : fx.statusResistBonus;
      const turns = fx.durationTurns + (action.amplify ? 1 : 0);
      applyBuff(p, { id: "buff_ward_amulet", label: "抗障", durationTurns: turns, statusResistBonus: bonus });
      pushLog(battle, `[ポーチ:${item.name}] ${turns}手番、状態異常耐性+${Math.round(bonus * 100)}%。`, "good");
    } else if (fx.type === "blindSmoke") {
      const down = action.amplify ? 0.25 : fx.accDown;
      const turns = fx.durationTurns + (action.amplify ? 1 : 0);
      applyBuff(e, { id: "debuff_blind_smoke", label: `命中低下${Math.round(down * 100)}%`, durationTurns: turns, accDown: down }, { appliedByOpponent: true });
      pushLog(battle, `[ポーチ:${item.name}] 敵の命中率を${Math.round(down * 100)}%低下させた！`, "highlight");
      emitVfx(battle, { type: "hit", target: "enemy", flash: "cyan" });
    } else if (fx.type === "haste") {
      avWeight = (item.avWeight || 0.25) * (action.amplify ? 0.7 : 1);
      pushLog(battle, `[ポーチ:${item.name}] 次の行動までの重さがとても軽くなった！`, "good");
    } else if (fx.type === "guardPowder") {
      const mit = action.amplify ? 0.40 : fx.mitRate;
      const turns = fx.durationTurns + (action.amplify ? 1 : 0);
      applyBuff(p, { id: "buff_guard_powder", label: `守り${Math.round(mit * 100)}%`, durationTurns: turns, allMitFlat: mit });
      pushLog(battle, `[ポーチ:${item.name}] ${turns}手番、被ダメージ-${Math.round(mit * 100)}%（完全無効ではない）。`, "good");
    } else if (fx.type === "dropOil") {
      const bonus = action.amplify ? 0.24 : fx.dropBonus;
      const battles = fx.battles + (action.amplify ? 1 : 0);
      expedition.dropOilBonus = bonus;
      expedition.dropOilBattlesLeft = battles;
      pushLog(battle, `[ポーチ:${item.name}] この戦闘を含む${battles}戦、素材ドロップ率+${Math.round(bonus * 100)}%。`, "good");
    } else if (fx.type === "dmgBuff") {
      const dustBonus = fx.dmgMultBonus + (action.amplify ? 0.10 : 0);
      const dustTurns = fx.durationTurns + (action.amplify ? 1 : 0);
      applyBuff(p, { id: "buff_power_dust", label: `狂戦+${Math.round(dustBonus * 100)}%`, durationTurns: dustTurns, dmgMultBonus: dustBonus });
      pushLog(battle, `[ポーチ:${item.name}] ${dustTurns}手番、与ダメージ+${Math.round(dustBonus * 100)}%！`, "good");
    }
  } else if (action.type === "skill") {
    const skill = data.byId.skills[action.skillId];
    if (!skill) return;
    const chk = canUseSkill(skill, battle, player, data, action);
    if (!chk.ok) return;

    p.mp = Math.max(0, p.mp - chk.mpCost);
    p.lastMpSpent = chk.mpCost;
    // C-04: 次スキルMP権利はフラグだけを消費し、同じバフに同居する軽減等の
    // 本体効果は残す。MP権利だけのバフ（聖域のMP半分枠）は消費で除去する。
    p.buffs = p.buffs.filter((b) => {
      if (!b.nextFreeMp && !b.nextMpHalf) return true;
      delete b.nextFreeMp;
      delete b.nextMpHalf;
      const metaKeys = new Set(["id", "label", "durationTurns", "justApplied", "appliedByOpponent", "stacks", "description", "permanent"]);
      return Object.keys(b).some((k) => !metaKeys.has(k));
    });

    if (skill.hpCostMaxRate) {
      const hpCost = Math.round(p.maxHp * skill.hpCostMaxRate);
      p.hp = Math.max(1, p.hp - hpCost);
      avShortenFromHpCost = Boolean(build.effects.hpCostAvReduce);
      pushLog(battle, `[自傷] HPを ${hpCost} 消費 (残HP ${p.hp}/${p.maxHp})。`, "warn");
      emitVfx(battle, { type: "hit", target: "player", flash: "red" });
      emitVfx(battle, { type: "popup", target: "player", text: `-${hpCost}`, style: "danger" });
      if (build.effects.lowHpDragon && p.hp <= p.maxHp * 0.20 && !p.dragonActive) {
        p.dragonActive = true;
        pushLog(battle, "[死線の暴竜] HP20%以下——攻撃・速2倍の暴竜化！", "highlight");
        emitVfx(battle, {
          type: "cutin",
          tone: "danger",
          speaker: "死線の暴竜",
          text: "HP20%以下——攻撃・速2倍！",
          duration: 1200,
        });
      }
    } else if (skill.hpCostCurRate) {
      const hpCost = Math.max(1, Math.floor(p.hp * skill.hpCostCurRate));
      p.hp = Math.max(1, p.hp - hpCost);
      avShortenFromHpCost = Boolean(build.effects.hpCostAvReduce);
      emitVfx(battle, { type: "hit", target: "player", flash: "red" });
      emitVfx(battle, { type: "popup", target: "player", text: `-${hpCost}`, style: "danger" });
    }

    if (skill.cooldownTurns) p.cooldowns[skill.id] = skill.cooldownTurns + 1;
    if (skill.assassinUltimate) {
      p.usedBattleSkills[skill.id] = (p.usedBattleSkills[skill.id] || 0) + 1;
      if (e.isBoss || battle.isTraining) {
        const cut = Math.ceil(e.hp / 2);
        e.hp = Math.max(1, e.hp - cut);
        e.statuses.stun = { turns: 2, dotHpRate: 0 };
        pushLog(battle, `[暗技・三日月] ${e.name}の現在HPの半分（${cut}）を削り、2手番スタンさせた！`, "highlight");
        emitVfx(battle, { type: "popup", target: "enemy", text: `${cut}`, label: "三日月!", style: "crit" });
        checkEnemyPhase2(battle);
      } else {
        e.hp = 0;
        pushLog(battle, `[暗技・三日月] ${e.name}を即死させた！`, "highlight");
        emitVfx(battle, { type: "popup", target: "enemy", text: "即死!", label: "三日月!", style: "crit" });
      }
      emitVfx(battle, { type: "shake" });
    }
    if (skill.enemyDebuff && (!skill.damageType || skill.damageType === "none") && e.hp > 0) {
      applyBuff(e, skill.enemyDebuff, { appliedByOpponent: true });
      const applied = e.buffs.find((b) => b.id === skill.enemyDebuff.id);
      pushLog(battle, `[${skill.name}] ${e.name}に ${applied?.label || skill.enemyDebuff.label} を付与。`, "good");
      emitVfx(battle, { type: "popup", target: "enemy", text: applied?.label || skill.enemyDebuff.label, style: "danger" });
    }
    if (skill.addHitShield) { const shared = (skill.cooldownTurns || 2) + 1; for (const other of Object.values(data.byId.skills)) if (other.addHitShield) p.cooldowns[other.id] = Math.max(p.cooldowns[other.id] || 0, shared); }
    avWeight = skill.avWeight ?? 1.0;
    if (skill.alchemy && build.effects.alchemyAvReduce) avWeight *= 1 - build.effects.alchemyAvReduce;
    if (skill.selfAvReduceRate) avReduceRate = skill.selfAvReduceRate;
    if (skill.gainFlask) {
      p.flasks = Math.min(3, (p.flasks || 0) + skill.gainFlask);
      pushLog(battle, `[魔法瓶] 魔法瓶を生成（${p.flasks}/3）。`, "good");
    }
    if (skill.jump) {
      const j = skill.jump;
      p.airborne = { name: skill.name, airAvWeight: j.airAvWeight, maxAirTurns: j.maxAirTurns,
        turnsLeft: j.maxAirTurns, mitigation: j.mitigation, fallMult: j.fallMult,
        defPen: j.defPen || 0, armorBreak: j.armorBreak || 0, cancelCharge: Boolean(j.cancelCharge),
        sureHit: Boolean(j.sureHit), landingAvRate: j.landingAvRate || 0 };
      avWeight = j.airAvWeight / j.maxAirTurns;
      pushLog(battle, `[${skill.name}] 空へ消えた！（滞空最大${j.maxAirTurns}手番・${j.mitigation >= 1 ? "ノーダメージ" : "被ダメ50%軽減"}、敵必殺で撃ち落とされる）`, "highlight");
      emitVfx(battle, { type: "popup", target: "player", text: "滞空!", style: "shield" });
    }
    if (skill.flaskUse) {
      const n = Math.max(1, Math.min(3, action.flaskCount || 1));
      p.flasks = Math.max(0, (p.flasks || 0) - n);
      if (n === 1 || n === 3) {
        const rec = n === 1 ? 5 : 10;
        p.mp = Math.min(p.maxMp, p.mp + rec);
        pushLog(battle, `[魔法瓶錬金術] 魔法瓶${n}個——MPが ${rec} 回復（残り瓶 ${p.flasks}）。`, "good");
        emitVfx(battle, { type: "popup", target: "player", text: `+${rec} MP`, style: "shield" });
      }
      if ((n === 2 || n === 3) && e.hp > 0) {
        const bombMult = n === 2 ? 1.5 : 2.0;
        const res = calcAttack(pUnit, eUnit, { id: "flask_bomb", name: "魔法瓶・爆撃", damageType: "magical", scaling: { mag: 1.0 }, mult: bombMult, sureHit: true },
          { atkEffects: build.effects, targetBroken: e.breakTurns > 0 });
        e.hp = Math.max(0, e.hp - res.damage);
        pushLog(battle, `[魔法瓶錬金術] 爆撃（魔力×${bombMult}）→ ${res.damage} ダメージ！（残り瓶 ${p.flasks}）`, "highlight");
        emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
        emitVfx(battle, { type: "shake" });
        emitVfx(battle, { type: "popup", target: "enemy", text: `${res.damage}`, label: "爆撃!", style: "crit" });
        checkEnemyPhase2(battle);
      }
    }
    if (skill.convertStance) {
      p.convertStance = { turns: 2 };
      pushLog(battle, `[錬金転換] 転換の構え——次の敵攻撃を、物理はHP回復・魔法はMP回復へ転換する（必殺は不可）。`, "highlight");
      emitVfx(battle, { type: "popup", target: "player", text: "錬金転換", style: "shield" });
    }
    if (skill.philosopherStone) {
      p.flasks = Math.max(0, (p.flasks || 0) - 3);
      p.usedBattleSkills[skill.id] = (p.usedBattleSkills[skill.id] || 0) + 1;
      applyBuff(p, { id: "buff_philosopher", label: "賢者の石", permanent: true, regenHpRate: 0.03, regenMpFlat: 5, atkRate: 0.15, magRate: 0.15,
        description: "毎ターンHP最大3%＋MP5自動回復、攻撃・魔力+15%（戦闘終了まで）" });
      pushLog(battle, `[錬成・賢者の石] 賢者の石が輝く——毎ターンHP・MP自動回復、攻撃・魔力+15%！`, "highlight");
      emitVfx(battle, { type: "cutin", tone: "shield", speaker: "錬成・賢者の石", text: "毎ターンHP・MP自動回復、攻撃・魔力+15%", duration: 1400 });
    }

    if (skill.addHitShield) {
      const maxS = skill.maxHitShield || 2;
      p.hitShield = Math.min(maxS, p.hitShield + skill.addHitShield);
      p.hitShieldLabel = skill.name;
      pushLog(battle, `[${skill.name}] 1回完全無効障壁を展開 (現在 ${p.hitShield}/${maxS} 枚)！`, "highlight");
      emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
      emitVfx(battle, { type: "cutin", tone: "shield", speaker: skill.name, text: `1回完全無効障壁を展開 (${p.hitShield}/${maxS})`, duration: 1050 });
    }
    if (skill.drainMagRatio) {
      const drain = Math.max(1, Math.round(pUnit.mag * skill.drainMagRatio));
      e.hp = Math.max(0, e.hp - drain);
      p.hp = Math.min(p.maxHp, p.hp + drain);
      pushLog(battle, `[${skill.name}] HPを ${drain} 吸収！`, "good");
      emitVfx(battle, { type: "popup", target: "enemy", text: `-${drain}`, style: "damage" });
    }
    if (skill.grantAbsorbMagRatio) {
      const val = Math.round(pUnit.mag * skill.grantAbsorbMagRatio);
      if (val >= p.absorbShield) p.absorbShieldLabel = skill.name;
      p.absorbShield = Math.max(p.absorbShield, val);
      pushLog(battle, `[${skill.name}] 吸収バリア ${val} を展開！`, "good");
      emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
    }
    if (skill.parryStance) {
      p.actedDefensiveWindow = true;
      p.parryStance = { ...skill.parryStance, skillName: skill.name };
      pushLog(battle, `[${skill.name}] パリィ待機！（次の敵攻撃に反応）`, "highlight");
      emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
    }
    if (skill.cureStatus) {
      p.statuses = {};
      pushLog(battle, `[${skill.name}] 状態異常を解除。`, "good");
    }
    if (skill.healHpRate) {
      const baseHeal = p.maxHp * skill.healHpRate + (skill.healMagRatio ? pUnit.mag * skill.healMagRatio : 0);
      const heal = Math.round(baseHeal * (1 + (build.effects.healMultBonus || 0)));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      pushLog(battle, `[${skill.name}] HPが ${heal} 回復！`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
    }
    if (skill.consumeHitShield && p.hitShield > 0) { p.hitShield -= 1; pushLog(battle, `[${skill.name}] 結界を消費した。`, "highlight"); }
    if (skill.mpRecover) { p.mp = Math.min(p.maxMp, p.mp + skill.mpRecover); pushLog(battle, `[${skill.name}] MPが ${skill.mpRecover} 回復。`, "good"); }
    if (skill.mpRecoverRate) {
      const rec = Math.round(p.maxMp * skill.mpRecoverRate);
      p.mp = Math.min(p.maxMp, p.mp + rec);
      pushLog(battle, `[${skill.name}] MPが ${rec} 回復。`, "good");
    }
    if (skill.selfBuff) {
      applyBuff(p, skill.selfBuff);
      if (skill.selfBuff2) applyBuff(p, skill.selfBuff2);
      if (skill.selfBuff.overrideDefTo != null || skill.selfBuff.convertNonEquipDefToAtk) {
        const after = computePlayerBuild(player, data, { buffs: p.buffs, meal: battle.meal, hpRate: p.hp / Math.max(1, p.maxHp) });
        const conv = after.effects._defConvertedAtk || 0;
        if (skill.selfBuff.convertNonEquipDefToAtk) {
          pushLog(battle, `[${skill.name}] 装備分を除く防御を0にし、攻撃が +${conv} 上昇！(毎ターンMP-${skill.selfBuff.mpDrainPerTurn || 0}、MPが尽きると終了)`, "highlight");
        } else {
          pushLog(battle, `[${skill.name}] 防御を1にし、攻撃が +${conv} 上昇！(2手番)`, "highlight");
        }
        emitVfx(battle, {
          type: "cutin",
          tone: "danger",
          speaker: `${skill.name}・防御を攻撃へ`,
          text: `防御 → ${after.stats.def} / 攻撃 +${conv} 変換完了！`,
          duration: 1200,
        });
      } else {
        pushLog(battle, `[${skill.name}] ${skill.selfBuff.label}${skill.selfBuff2 ? `＋${skill.selfBuff2.label}（次手番まで被ダメ-25%）` : ""} を付与。`, "good");
      }
    }

    if (!skill.damageType || skill.damageType === "none") {
      const k = resolveEffectKind(skill, "buff");
      emitVfx(battle, { type: "effect", kind: k, target: k === "debuff" ? "enemy" : "player", ultimate: isUltimateSkill(skill) });
    }
    if (skill.chantStart) {
      const maxTurns = build.effects.chantCompression ? 4 : 3;
      const turns = Math.max(1, Math.min(maxTurns, Math.floor(action.chantTurns) || 2));
      p.chant = { turnsTotal: turns, turnsLeft: turns, mult: CHANT_MULTS[turns], name: "オーバーチャージ", defPen: 0 };
      pushLog(battle, `[オーバーチャージ] ${turns}手番詠唱を開始（完成で魔法${Math.round(CHANT_MULTS[turns] * 100)}%・必中）。詠唱中は被ダメージ+25%、被弾ごとに20%で中断。`, "highlight");
      emitVfx(battle, { type: "popup", target: "player", text: `詠唱 ${turns}手番`, style: "shield" });
    }
    if (skill.chantApocalypse) {
      p.chant = { turnsTotal: 2, turnsLeft: 2, mult: 4.0, name: "アポカリプス", defPen: 0.5, aoe: true };
      pushLog(battle, `[アポカリプス] 2手番詠唱を開始（完成で魔法400%・必中・防御貫通50%）。詠唱中は被ダメージ+25%、被弾ごとに20%で中断。`, "highlight");
      emitVfx(battle, { type: "popup", target: "player", text: "詠唱 2手番", style: "shield" });
    }
    let chantReleased = false;
    if (skill.grandBurst && p.chant) {
      const elapsed = Math.max(1, p.chant.turnsTotal - p.chant.turnsLeft + 1);
      releaseChant(battle, player, data, p.chant.name === "アポカリプス" ? 2.0 * elapsed : CHANT_MULTS[Math.min(4, elapsed)]);
      chantReleased = true;
    }
    if (skill.damageType && skill.damageType !== "none" && !skill.chantApocalypse && !chantReleased) {
      let anyHit = false;
      let allCrit = true;
      let totalSkillDamage = 0;

      const liveNow = getLiveUnits(battle, player, data);
      // スナイパー・照準消費 / 重騎士・衝撃消費（主職技のみ。サブ技には乗せない）
      let aimUsed = 0;
      if (skill.aimConsume) {
        aimUsed = p.aimStacks || 0;
        p.aimStacks = 0;
        if (aimUsed > 0) pushLog(battle, `[照準] 照準${aimUsed}段を消費した。`, "highlight");
      }
      let shockRate = 0;
      if (skill.shockRelease) {
        shockRate = Math.min(1, (p.shock || 0) / 100);
        pushLog(battle, `[衝撃解放] 衝撃${Math.floor(p.shock || 0)}を全部放つ！`, "highlight");
        p.shock = 0;
      } else if (skill.shockCost) {
        const spent = Math.min(p.shock || 0, skill.shockCost);
        shockRate = skill.shockCost ? spent / skill.shockCost : 0;
        p.shock = Math.max(0, (p.shock || 0) - spent);
        if (spent > 0) pushLog(battle, `[衝撃] 衝撃${Math.floor(spent)}を消費（残り${Math.floor(p.shock)}）。`, "highlight");
      }
      // 重剣撃・五月雨斬: ランダム多段（衝撃消費後の shockRate で下限が上がる）。
      // v1.2.00: shockRate 宣言前に参照して例外になっていたため、消費処理の後へ移動。
      const shockMinHits = skill.randomHits && shockRate > 0
        ? Math.round(skill.randomHits.min + (skill.randomHits.max - skill.randomHits.min) * shockRate)
        : skill.randomHits?.min;
      const hits = skill.randomHits
        ? shockMinHits + Math.floor(Math.random() * (skill.randomHits.max - shockMinHits + 1))
        : skill.hits || 1;
      const hasStatus = Object.keys(e.statuses).length > 0;
      const nextBuff = consumeNextAttackBuffs(battle);
      let effSkill = nextBuff.defPenBonus
        ? { ...skill, defPen: (skill.defPen || 0) + nextBuff.defPenBonus }
        : skill;
      if (skill.elementSelectable) {
        const allowed = skill.selectableElements || skill.talismanElements || Object.keys(ELEMENT_LABELS);
        const chosen = allowed.includes(action.element) ? action.element : allowed[0];
        effSkill = { ...effSkill, element: chosen };
      }
      if (skill.elementFromSeal && p.swordSeal) {
        effSkill = { ...effSkill, element: p.swordSeal.element };
        if (e.elementWeak === p.swordSeal.element && skill.weakBonusMult) {
          effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * skill.weakBonusMult * (1 + (build.effects.weakElementBonus || 0)) };
        }
      }
      if ((skill.damageType === "magical" || skill.damageType === "hybrid") && p.nextMagicBonus > 0) {
        effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * (1 + p.nextMagicBonus) };
        pushLog(battle, `[マナリチャージ] 次の魔法の威力${Math.round((1 + p.nextMagicBonus) * 100)}%！`, "highlight");
        p.nextMagicBonus = 0;
      }
      let extraMult = (activeBonus?.id === "dmg_up" ? 1.5 : 1.0) * (1 + nextBuff.dmgBonus);
      if (effSkill.element && effSkill.element === p.talismanBonusElement && skill.damageType === "magical") extraMult *= 1.2;
      if (skill.damageType === "physical" && build.effects.lowEnemyHpPhysDmg && e.hp / e.maxHp <= 0.5) {
        extraMult *= 1 + build.effects.lowEnemyHpPhysDmg;
      }
      // 闘神の呼吸: 攻撃累積スタック分の与ダメ上昇
      extraMult *= 1 + (liveNow.build.effects.attackStackDmg || 0) * (p.attackStacks || 0);
      // 条件強化（終焉の一射: 敵HP50%以下/ブレイク中×1.35、無想百烈掌: ブレイク中×1.30）
      if (skill.condMult && ((skill.condMultHpRate != null && e.hp / e.maxHp <= skill.condMultHpRate) ||
          (skill.condMultOnBreak && e.breakTurns > 0))) {
        extraMult *= skill.condMult;
        pushLog(battle, `[${skill.name}] 条件強化 ×${skill.condMult}！`, "highlight");
      }
      if (skill.talismanDetonate && p.talismanBuffTurns > 0) effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * 1.3 };
      if (skill.talismanAll) effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * (1 + 0.15 * (p.talismans || []).length) };
      if (aimUsed > 0) {
        effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * (1 + 0.2 * aimUsed), defPen: (effSkill.defPen || 0) + 0.15 * aimUsed };
        if (aimUsed >= 3 && build.effects.aimArmorIgnore) effSkill = { ...effSkill, ignoreArmorMit: true };
      }
      if (shockRate > 0) {
        const shockBonus = skill.shockRelease ? 1.2 * shockRate : 0.35 * shockRate;
        effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * (1 + shockBonus) };
      }
      // 魔力増幅：魔力圧・魔力過負荷・魔力解放は掛け算、合計上限180%
      if (skill.damageType === "magical") {
        let ampMult = 1.0;
        if (build.effects.magicAmpByMp) ampMult *= chk.mpCost >= 20 ? 1.2 : chk.mpCost >= 10 ? 1.1 : 1.0;
        if (build.effects.overcharge) ampMult *= 1.25;
        const relBuff = p.buffs.find((b) => b.ampReleaseMult);
        if (relBuff) ampMult *= relBuff.ampReleaseMult;
        ampMult = Math.min(1.8, ampMult);
        if (ampMult > 1) extraMult *= ampMult;
        if (skill.ampBurst) extraMult *= 1 + Math.min(0.6, (p.lastMagicMpSpent || 0) * 0.02);
      }
      if (skill.talismanTag) {
        extraMult *= 1 + (build.effects.talismanDmgBonus || 0);
        if (build.effects.talismanStack) extraMult *= 1 + Math.min(0.3, (p.talismanStackCount || 0) * 0.1);
      }
      if (effSkill.element && e.elementWeak === effSkill.element && build.effects.weakDmgBonus) extraMult *= 1 + build.effects.weakDmgBonus;
      if (skill.weakBonusMult && effSkill.element && e.elementWeak === effSkill.element) {
        effSkill = { ...effSkill, mult: (effSkill.mult ?? 1.0) * skill.weakBonusMult };
      }
      const defensiveWindowActive = Boolean(skill.defensiveWindowMult && p.actedDefensiveWindow);
      if (defensiveWindowActive) { extraMult *= skill.defensiveWindowMult; if (skill.mpRecoverOnDefensive) { p.mp = Math.min(p.maxMp, p.mp + skill.mpRecoverOnDefensive); pushLog(battle, `[${skill.name}] MPが ${skill.mpRecoverOnDefensive} 回復。`, "good"); } }
      if (e.guarding) extraMult *= 0.65;
      if (hasStatus) {
        if (skill.statusBonusMult) extraMult *= skill.statusBonusMult;
        if (liveNow.build.effects.statusTargetDmgMult) extraMult *= 1 + liveNow.build.effects.statusTargetDmgMult;
      }
      let forceCrit = activeBonus?.id === "crit" || nextBuff.forceCrit || aimUsed >= 3;
      if (skill.executeHpRate && e.hp / e.maxHp <= skill.executeHpRate) {
        extraMult *= skill.executeMult || 2.0;
        forceCrit = true;
      }

      for (let h = 0; h < hits; h++) {
        if (e.hp <= 0) break;
        const hitSkill = skill.elementHits ? { ...effSkill, element: skill.elementHits[h % skill.elementHits.length],
          mult: (effSkill.mult ?? 1.0) * (skill.weakHitBonusMult && e.elementWeak === skill.elementHits[h % skill.elementHits.length] ? skill.weakHitBonusMult : 1) } : effSkill;
        const res = calcAttack(liveNow.pUnit, liveNow.eUnit, hitSkill, {
          atkEffects: liveNow.build.effects,
          forceCrit,
          extraMult,
          targetBroken: e.breakTurns > 0,
          targetArmorMit: e.armor > 0 ? e.armorPhysMit : 0,
        });
        if (res.isEvaded) {
          allCrit = false;
          pushLog(battle, `[${skill.name}] ${hits > 1 ? `(${h + 1}段目) ` : ""}回避された！`, "muted");
          emitVfx(battle, { type: "popup", target: "enemy", text: "MISS", style: "miss" });
          continue;
        }
        anyHit = true;
        totalSkillDamage += res.damage;
        if (res.isCrit && build.effects.critAvReduce) p.critAvReducePending = true;
        if (!res.isCrit) allCrit = false;
        e.hp = Math.max(0, e.hp - res.damage);

        const tags = [];
        if (res.isCrit) tags.push("[会心]");
        if (res.lowHpActive) tags.push("[背水x2]");
        if (e.breakTurns > 0) tags.push("[解体中]");
        if (res.armorMitigated) tags.push("[装甲軽減]");
        if (res.isWeak) tags.push(`[弱点・${ELEMENT_LABELS[res.element] || ""}]`);
        if (res.isResisted) tags.push(`[耐性・${ELEMENT_LABELS[res.element] || ""}]`);
        if (defensiveWindowActive) tags.push(`[迎撃x${skill.defensiveWindowMult}]`);
        if (skill.gamble) tags.push(`[x${res.variance.toFixed(2)}]`);
        pushLog(
          battle,
          `[${skill.name}] ${hits > 1 ? `(${h + 1}/${hits}) ` : ""}${tags.join(" ")} ${res.damage} ダメージ！`,
          res.isCrit || res.lowHpActive || e.breakTurns > 0 ? "highlight" : "normal"
        );
        emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
        emitVfx(battle, { type: "effect", kind: resolveEffectKind({ ...skill, element: hitSkill.element || skill.element }), target: "enemy", weak: res.isWeak, crit: res.isCrit, ultimate: isUltimateSkill(skill) });
        if (res.isCrit || res.lowHpActive) emitVfx(battle, { type: "shake" });
        emitVfx(battle, {
          type: "popup",
          target: "enemy",
          text: `${res.damage}`,
          label: res.isWeak ? "弱点!" : res.lowHpActive ? "背水x2!" : e.breakTurns > 0 ? "解体中!" : res.isCrit ? "会心!" : "",
          style: res.isCrit || res.lowHpActive || e.breakTurns > 0 ? "crit" : "normal",
        });

        // v1.2 全体攻撃：対象以外の生存敵にも同じ技で命中判定・ダメージ。
        if (skill.aoe && battle.enemies.length > 1) {
          for (const other of battle.enemies) {
            if (other === e || other.hp <= 0) continue;
            const oUnit = getLiveUnits(battle, player, data).eUnits[other.enemyIndex];
            const oRes = calcAttack(liveNow.pUnit, oUnit, hitSkill, {
              atkEffects: liveNow.build.effects,
              forceCrit,
              extraMult: extraMult * (other.guarding ? 0.65 : 1.0),
              targetBroken: other.breakTurns > 0,
              targetArmorMit: other.armor > 0 ? other.armorPhysMit : 0,
            });
            if (oRes.isEvaded) {
              pushLog(battle, `[${skill.name}・全体] ${other.name}には回避された！`, "muted");
              emitVfx(battle, { type: "popup", target: "enemy", enemyIndex: other.enemyIndex, text: "MISS", style: "miss" });
              continue;
            }
            other.hp = Math.max(0, other.hp - oRes.damage);
            totalSkillDamage += oRes.damage;
            pushLog(battle, `[${skill.name}・全体] ${oRes.isCrit ? "[会心] " : ""}${oRes.isWeak ? "[弱点] " : ""}${other.name}に ${oRes.damage} ダメージ！`, oRes.isCrit ? "highlight" : "normal");
            emitVfx(battle, { type: "hit", target: "enemy", enemyIndex: other.enemyIndex, flash: "white" });
            emitVfx(battle, { type: "effect", kind: resolveEffectKind({ ...skill, element: hitSkill.element || skill.element }), target: "enemy", enemyIndex: other.enemyIndex, weak: oRes.isWeak, crit: oRes.isCrit, ultimate: isUltimateSkill(skill) });
            emitVfx(battle, { type: "popup", target: "enemy", enemyIndex: other.enemyIndex, text: `${oRes.damage}`, label: oRes.isWeak ? "弱点!" : oRes.isCrit ? "会心!" : "", style: oRes.isCrit ? "crit" : "normal" });
            if (other.hp <= 0) pushLog(battle, `【撃破】${other.name}を倒した！`, "highlight");
            else {
              const prevIdx = battle.activeEnemyIndex;
              battle.activeEnemyIndex = other.enemyIndex;
              checkEnemyPhase2(battle);
              battle.activeEnemyIndex = prevIdx;
            }
          }
        }
        // 重剣撃: 1回ごとにスタン付与判定
        if (skill.inflictPerHit && e.hp > 0) {
          const inf = skill.inflictPerHit;
          const chance = calcStatusChance(inf.baseRate, liveNow.pUnit.tec, liveNow.eUnit.tec,
            e.statusRes[inf.status] || 0, liveNow.build.effects.statusRateBonus || 0);
          if (Math.random() < chance) {
            e.statuses[inf.status] = { turns: inf.duration || 1, dotHpRate: inf.dotHpRate || 0.06 };
            pushLog(battle, `${e.name}に [スタン] を付与！`, "highlight");
            emitBossVoice(battle, "onStatus", "状態異常");
            firePlayerTriggers("onKillOrStatus", battle, player, data);
          }
        }
        if (res.coinResult === "lose" && skill.coinFlip?.loseHealRate) {
          const heal = Math.round(p.maxHp * skill.coinFlip.loseHealRate);
          p.hp = Math.min(p.maxHp, p.hp + heal);
          emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
        }
      }

      if (anyHit) {
        if (skill.elementCollapse) {
          e.elementCollapseTurns = 5;
          pushLog(battle, `[属性崩壊] 5手番、敵の全属性耐性が弱点化した！`, "highlight");
        }
        if (skill.elementResistDown) {
          e.elementResistDown = Math.max(e.elementResistDown || 0, skill.elementResistDown);
          e.elementResistDownTurns = 3;
          pushLog(battle, `[${skill.name}] 敵の全属性耐性が3手番低下した。`, "highlight");
        }
        if (effSkill.element && e.elementWeak === effSkill.element) {
          if (build.effects.weakMpRecover) p.mp = Math.min(p.maxMp, p.mp + build.effects.weakMpRecover);
          if (build.effects.elementPenetration && e.hp > 0) {
            e.elementResistDown = Math.min(0.3, (e.elementResistDown || 0) + build.effects.elementPenetration);
            e.elementResistDownTurns = Math.max(e.elementResistDownTurns || 0, 2);
          }
        }
        if (skill.talismanTag && build.effects.talismanStack) p.talismanStackCount = Math.min(3, (p.talismanStackCount || 0) + 1);
        if (aimUsed >= 3 && e.hp > 0) {
          const d = Math.round(calcActionValue(getEffectiveEnemyStats(e).spd, 0.3) * (1 - e.delayRes));
          e.av += d;
          pushLog(battle, `[照準] 敵の次の行動を遅らせた（行動の重さ+30%）。`, "highlight");
          if ((e.chargeBonus > 0 || e.nextIntent?.kind === "charge") && (p.aimInterruptsUsed || 0) < 3) {
            e.chargeBonus = 0;
            e.nextIntent = e.skills[0];
            p.aimInterruptsUsed = (p.aimInterruptsUsed || 0) + 1;
            p.aimStacks = Math.min(aimCap(build), (p.aimStacks || 0) + 1);
            pushLog(battle, `[照準] 予兆を中断した！（${p.aimInterruptsUsed}/3回・照準1段が戻る）`, "highlight");
          }
        }
        if (skill.talismanGain && effSkill.element) {
          const prev = p.talismans[p.talismans.length - 1];
          let gain = 1;
          if (build.effects.talismanSosei && prev && TALISMAN_ORDER[(TALISMAN_ORDER.indexOf(prev) + 1) % 5] === effSkill.element) gain += 1;
          if (build.effects.talismanReading && e.nextIntent?.kind === "charge") gain += 1;
          if (p.talismanBuffTurns > 0) gain += 0; // 起爆後バフは威力側（下記）
          for (let i = 0; i < gain && p.talismans.length < 10; i++) p.talismans.push(effSkill.element);
          p.talismanBonusElement = effSkill.element;
          if (build.effects.talismanReading) p.mp = Math.min(p.maxMp, p.mp + 3);
          pushLog(battle, `[式神符] ${ELEMENT_LABELS[effSkill.element]}の札を貼った（札 ${p.talismans.length}/10）。`, "good");
          emitVfx(battle, { type: "popup", target: "player", text: `札 ${p.talismans.length}/10`, style: "shield" });
        }
        if (skill.talismanCost) {
          p.talismans.splice(0, skill.talismanCost);
          p.talismanBuffTurns = 3;
          pushLog(battle, `[五芒星陣] 札${skill.talismanCost}枚を起爆（残り${p.talismans.length}枚）。3手番、札の威力+30%・MP+4/手番。`, "highlight");
        }
        if (skill.talismanAll) {
          const n = p.talismans.length; p.talismans = [];
          e.buffs = (e.buffs || []).filter((b) => b.appliedByOpponent);
          pushLog(battle, `[天地開闢] 札${n}枚を全解放し、敵の強化を解除した。`, "highlight");
        }
        if (skill.damageType === "physical" && build.effects.magicBreath) p.mp = Math.min(p.maxMp, p.mp + 2);
        if (skill.damageType === "physical" && e.hp > 0) sealPursuit(battle, player, data, skill.sealPursuitRate || 0.6);
        // 賢者・マナリチャージ：属性魔法全般で履歴が溜まり、異なる3属性で発動
        if (effSkill.element && (skill.damageType === "magical" || skill.damageType === "hybrid")) {
          if (!p.elementHistory.includes(effSkill.element)) p.elementHistory.push(effSkill.element);
          const recharge = data.byId.skills.sk_sg_mana_recharge;
          const learned = build.triggerSkillIds?.includes("sk_sg_mana_recharge");
          if (learned && p.elementHistory.length >= 3) {
            const rec = Math.max(1, Math.round(p.maxMp * (recharge.mpRecoverRate || 0.1)));
            p.mp = Math.min(p.maxMp, p.mp + rec);
            p.nextMagicBonus = 0.25;
            p.elementHistory = [];
            pushLog(battle, `[マナリチャージ] 3属性を当てた——MPが ${rec} 回復し、次の魔法の威力が125%になる！`, "highlight");
            emitVfx(battle, { type: "popup", target: "player", text: `MP+${rec}`, label: "マナリチャージ!", style: "heal" });
          }
        }
        if (skill.postHitBuff) applyBuff(p, skill.postHitBuff);
        if (hits >= 2 && build.effects.multiHitMpRecover) {
          p.mp = Math.min(p.maxMp, p.mp + build.effects.multiHitMpRecover);
          pushLog(battle, `[連撃の呼吸] MPが ${build.effects.multiHitMpRecover} 回復。`, "good");
        }
        // Armor shredding from skill.armorBreak, defPen skill, or armorBreakBonus trait
        const isPhysOrHybrid = skill.damageType === "physical" || skill.damageType === "hybrid";
        const baseShred = (skill.armorBreak || (skill.defPen > 0 && isPhysOrHybrid ? 1 : 0)) + (skill.aimArmorBreak ? aimUsed : 0);
        const traitShred = isPhysOrHybrid ? (liveNow.build.effects.armorBreakBonus || 0) : 0;
        const totalShred = baseShred + traitShred;
        if (totalShred > 0 && e.hp > 0) {
          shredEnemyArmor(battle, totalShred, skill.name);
        }

        // Magic Delay trait
        if (skill.damageType === "magical" && (liveNow.build.effects.magicDelay || 0) > 0 && e.hp > 0) {
          const d = Math.round(liveNow.build.effects.magicDelay * (1 - e.delayRes));
          e.av += d;
          pushLog(battle, `[魔遅延] ${e.name}の行動順を AV+${d} 遅延！`, "good");
        }

        if (skill.detonatePoisonRate && e.statuses.poison && e.hp > 0) {
          const bonusDmg = Math.round((battle.isTraining ? TRAINING_REF_HP : e.maxHp) * skill.detonatePoisonRate * e.statuses.poison.turns);
          delete e.statuses.poison;
          e.hp = Math.max(0, e.hp - bonusDmg);
          pushLog(battle, `[${skill.name}] 固定 ${bonusDmg} ダメージ！`, "highlight");
          emitVfx(battle, { type: "popup", target: "enemy", text: `${bonusDmg}`, label: "毒起爆!", style: "crit" });
        }
        if (skill.drainOnHit && p.hp > 0) {
          const heal = Math.round((p.maxHp * skill.drainOnHit.hpRate + totalSkillDamage * skill.drainOnHit.dmgRate)
            * (1 + (build.effects.healMultBonus || 0)));
          p.hp = Math.min(p.maxHp, p.hp + heal);
          pushLog(battle, `[${skill.name}] HPを ${heal} 吸収！`, "good");
          emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
        }
        if (skill.poisonExecute && e.hp > 0) {
          if (e.statuses.poison) {
            if (e.isBoss || battle.isTraining) {
              const fixed = Math.round((battle.isTraining ? TRAINING_REF_HP : e.maxHp) * 0.08);
              e.hp = Math.max(0, e.hp - fixed);
              pushLog(battle, `[急所・毒穿ち] ボスには即死無効——固定 ${fixed} ダメージ！`, "highlight");
              emitVfx(battle, { type: "popup", target: "enemy", text: `${fixed}`, label: "毒穿ち!", style: "crit" });
            } else {
              const chance = Math.min(0.50, (1 - e.hp / Math.max(1, e.maxHp)) * 0.5);
              if (Math.random() < chance) {
                e.hp = 0;
                pushLog(battle, `[急所・毒穿ち] 猛毒の急所を穿ち、${e.name}を即死させた！`, "highlight");
                emitVfx(battle, { type: "popup", target: "enemy", text: "即死!", label: "毒穿ち!", style: "crit" });
              } else {
                pushLog(battle, `[急所・毒穿ち] 即死判定は外れた。`, "muted");
              }
            }
          } else {
            e.statuses.poison = { turns: 3, dotHpRate: 0.08 };
            pushLog(battle, `[急所・毒穿ち] ${e.name}に [猛毒] を付与！`, "highlight");
            emitBossVoice(battle, "onStatus", "状態異常");
            firePlayerTriggers("onKillOrStatus", battle, player, data);
          }
          checkEnemyPhase2(battle);
        }
        if (skill.delay && e.hp > 0) {
          const delayBase = skill.delay * (skill.delayShieldMult && p.hitShield > 0 ? skill.delayShieldMult : 1) * (1 + 0.5 * shockRate);
          const d = Math.round(delayBase * (skill.delayIgnoreRes ? 1 : (1 - e.delayRes)));
          e.av += d;
          pushLog(battle, `敵の行動を AV+${d} 遅延させた。`, "good");
          emitBossVoice(battle, "onStatus", "駆動遅延");
        }
        if (skill.shockRelease && e.hp > 0) {
          const d = Math.round((20 + 60 * shockRate) * (1 - e.delayRes));
          e.av += d;
          pushLog(battle, `[衝撃解放] 敵の行動を遅延させた。`, "highlight");
          if (Math.random() < 0.2 + 0.5 * shockRate) {
            e.statuses.stun = { turns: 1, dotHpRate: 0 };
            pushLog(battle, `[衝撃解放] スタンを付与！`, "highlight");
          }
        }
        if (skill.cancelCharge && e.hp > 0 && (e.chargeBonus > 0 || e.nextIntent?.kind === "charge" || e.nextIntent?.isHeavy)) {
          e.chargeBonus = 0;
          e.nextIntent = e.skills[0];
          pushLog(battle, `[${skill.name}] 敵のタメ・強撃をキャンセルした！`, "highlight");
        }
        if (skill.enemyDebuff && e.hp > 0) {
          applyBuff(e, skill.enemyDebuff, { appliedByOpponent: true });
          const applied = e.buffs.find((b) => b.id === skill.enemyDebuff.id);
          pushLog(battle, `${e.name}に ${applied?.label || skill.enemyDebuff.label} を付与。`, "good");
        }
        if (skill.inflict && e.hp > 0) {
          const inf = skill.inflict;
          const resVal = e.statusRes[inf.status] || 0;
          const chance = calcStatusChance(inf.baseRate, liveNow.pUnit.tec, liveNow.eUnit.tec, resVal, liveNow.build.effects.statusRateBonus || 0);
          if (Math.random() < chance) {
            e.statuses[inf.status] = { turns: inf.duration || 2, dotHpRate: inf.dotHpRate || 0.06 };
            pushLog(battle, `${e.name}に [${inf.status === "poison" ? "毒" : "スタン"}] を付与！`, "highlight");
            emitBossVoice(battle, "onStatus", "状態異常");
            firePlayerTriggers("onKillOrStatus", battle, player, data);
          }
        }
        // v1.2 全体攻撃の付随効果（デバフ・状態異常・遅延・予兆中断・属性崩壊）も全敵へ。
        if (skill.aoe && battle.enemies.length > 1) {
          for (const other of battle.enemies) {
            if (other === e || other.hp <= 0) continue;
            if (skill.elementCollapse) other.elementCollapseTurns = 5;
            if (skill.elementResistDown) { other.elementResistDown = Math.max(other.elementResistDown || 0, skill.elementResistDown); other.elementResistDownTurns = 3; }
            if (skill.enemyDebuff) applyBuff(other, skill.enemyDebuff, { appliedByOpponent: true });
            if (skill.inflict) {
              const inf = skill.inflict;
              const chance = calcStatusChance(inf.baseRate, liveNow.pUnit.tec, other.baseStats.tec || 0, other.statusRes[inf.status] || 0, liveNow.build.effects.statusRateBonus || 0);
              if (Math.random() < chance) {
                other.statuses[inf.status] = { turns: inf.duration || 2, dotHpRate: inf.dotHpRate || 0.06 };
                pushLog(battle, `${other.name}に [${inf.status === "poison" ? "毒" : "スタン"}] を付与！`, "highlight");
              }
            }
            if (skill.delay) other.av += Math.round(skill.delay * (skill.delayIgnoreRes ? 1 : (1 - other.delayRes)));
            if (skill.shockRelease) {
              other.av += Math.round((20 + 60 * shockRate) * (1 - other.delayRes));
              if (Math.random() < 0.2 + 0.5 * shockRate) other.statuses.stun = { turns: 1, dotHpRate: 0 };
            }
            if (skill.cancelCharge && (other.chargeBonus > 0 || other.nextIntent?.kind === "charge" || other.nextIntent?.isHeavy)) {
              other.chargeBonus = 0;
              other.nextIntent = other.skills[0];
              pushLog(battle, `[${skill.name}] ${other.name}のタメ・強撃をキャンセルした！`, "highlight");
            }
            if (skill.talismanAll) other.buffs = (other.buffs || []).filter((b) => b.appliedByOpponent);
          }
        }
        applyRandomInflict(battle, player, data, nextBuff.randomInflict);
        if (skill.delay && build.effects.delayHitAvReduce) {
          avReduceRate = Math.min(0.6, avReduceRate + build.effects.delayHitAvReduce);
          pushLog(battle, `[時渡り] 遅延命中——自分の次の行動までの待ち時間-${Math.round(build.effects.delayHitAvReduce * 100)}%。`, "highlight");
        }
        if (skill.allCritBonus && allCrit && hits >= 3) {
          p.mp = Math.min(p.maxMp, p.mp + chk.mpCost);
          instantExtraTurn = true;
          pushLog(battle, `[${skill.name} 全段会心！] MP全額返還＆即再行動！`, "highlight");
        } else if (skill.failStunTurns && e.hp > 0) {
          p.stunTurns = (p.stunTurns || 0) + skill.failStunTurns;
          pushLog(battle, `[${skill.name}] 全段会心ならず——発動後${skill.failStunTurns}ターン硬直！`, "danger");
          emitVfx(battle, { type: "popup", target: "player", text: "硬直!", style: "danger" });
        }

        checkEnemyPhase2(battle);
        if (e.hp > 0) {
          firePlayerTriggers("onHit", battle, player, data);
          if (skill.damageType === "magical") {
            firePlayerTriggers("onCastMagic", battle, player, data, { castSkill: skill });
          }
        }
      }
      // 大剣士: 刻印斬の命中でカウント+1（上限6）
      if (anyHit && skill.sunCountGain) gainSunMoonCount(battle, "sun", skill.name);
      if (anyHit && skill.moonCountGain) gainSunMoonCount(battle, "moon", skill.name);
      // 1戦闘1回限定（終極の一閃）: 使用済みにしてカウントを0へ戻す
      if (skill.maxUsesPerBattle) {
        p.usedBattleSkills[skill.id] = (p.usedBattleSkills[skill.id] || 0) + 1;
        if (skill.requireSunMoon != null) {
          p.sunCount = 0;
          p.moonCount = 0;
          pushLog(battle, `[${skill.name}] 双刻の力を放ち切った。カウントは0に戻る。`, "highlight");
        }
      }
      // 闘神の呼吸: 攻撃行動ごとに累積（最大4重）
      if (build.effects.attackStackDmg) {
        p.attackStacks = Math.min(4, (p.attackStacks || 0) + 1);
      }
    }
  }

  // 死線の暴竜: 攻撃確定後に永続バフを付与する（初撃は付与前のDEFで計算済み）。
  if (action.type === "skill") {
    const sk = data.byId.skills[action.skillId];
    if (sk?.postAttackBuff && p.hp > 0) {
      const already = p.buffs.some((b) => b.id === sk.postAttackBuff.id);
      applyBuff(p, sk.postAttackBuff);
      if (already) {
        pushLog(battle, `[${sk.name}] 暴竜化は継続中（倍率は重ならない）。`, "warn");
      } else {
        pushLog(battle, `[${sk.name}] 暴竜化！ 攻撃・速2倍（戦闘終了まで継続）`, "highlight");
        emitVfx(battle, { type: "hit", target: "player", flash: "red" });
        emitVfx(battle, { type: "shake" });
        emitVfx(battle, { type: "popup", target: "player", text: "暴竜化!", style: "danger" });
        emitVfx(battle, {
          type: "cutin", tone: "danger", speaker: `${sk.name}・暴竜化`,
          text: "攻撃・速2倍（戦闘終了まで継続）", duration: 1400,
        });
      }
    }
    if (sk?.damageType === "magical") p.lastMagicMpSpent = p.lastMpSpent;
    if (sk?.damageType && sk.damageType !== "none") p.actedDefensiveWindow = false;
    // C-15: 城壁返しの迎撃条件は「直前の敵ターン」限定。防御・パリィ構え以外の
    // 自行動（回復・アイテム・非ダメージスキル等）を挟んだら失効させる。
    // 防御・パリィ構え自体は次の敵ターンへ条件を持ち越すため残す。
    if (!(action.type === "skill" && sk?.parryStance)) p.actedDefensiveWindow = false;
    // 不落の要塞（鉄壁70pt常在）: アクティブスキルを撃つたび防御+10（上限+100、戦闘中のみ）
    const perActive = build.effects.fortressDefPerActive || 0;
    if (perActive && p.hp > 0) {
      const cur = p.buffs.find((b) => b.id === "buff_fortress");
      const total = Math.min(100, (cur?.defFlat || 0) + perActive);
      if (cur) {
        cur.defFlat = total;
        cur.label = `不落の要塞+${total}`;
      } else {
        p.buffs.push({
          id: "buff_fortress", label: `不落の要塞+${total}`, defFlat: total,
          permanent: true, justApplied: true,
          description: "アクティブスキルを撃つたび防御+10（上限+100、戦闘終了まで）",
        });
      }
      pushLog(battle, `[不落の要塞] 防御+${perActive}（累積+${total}）。`, "good");
    }
  }

  // C-15（続き）: スキル以外の自行動でも、防御以外は迎撃条件を失効させる。
  if (action.type !== "guard" && action.type !== "skill") p.actedDefensiveWindow = false;

  const postBuild = computePlayerBuild(player, data, { buffs: p.buffs, meal: battle.meal, hpRate: p.hp / Math.max(1, p.maxHp) });
  if (postBuild.effects.turnEndMpRegenRate) {
    const rec = Math.max(1, Math.round(p.maxMp * postBuild.effects.turnEndMpRegenRate));
    p.mp = Math.min(p.maxMp, p.mp + rec);
  }
  if (postBuild.effects.mpRegenBonus && action.type === "skill") {
    p.mp = Math.min(p.maxMp, p.mp + postBuild.effects.mpRegenBonus);
  }

  if (p.swordSeal?.lockTurns > 0) p.swordSeal.lockTurns -= 1;
  if (p.talismanBuffTurns > 0) { p.talismanBuffTurns -= 1; p.mp = Math.min(p.maxMp, p.mp + 4); }
  tickBuffsAfterAction(p, oldSpd, () => computePlayerBuild(player, data, { buffs: p.buffs, meal: battle.meal, hpRate: p.hp / Math.max(1, p.maxHp) }).stats.spd);

  const finalBuild = computePlayerBuild(player, data, { buffs: p.buffs, meal: battle.meal, hpRate: p.hp / Math.max(1, p.maxHp) });
  if (wasJustLanded && action.type !== "airborne") p.justLanded = false;
  if (!(action.type === "pouch_item" && action.amplify)) p.amplifyStreak = null;
  let nextAv = instantExtraTurn
    ? 0
    : calcActionValue(finalBuild.stats.spd, avWeight, finalBuild.effects.ctbSpdBonus || 0);
  if (p.critAvReducePending && finalBuild.effects.critAvReduce) {
    nextAv *= 1 - finalBuild.effects.critAvReduce;
    pushLog(battle, `[追い風] 会心の勢いで次行動AV-${Math.round(finalBuild.effects.critAvReduce * 100)}%。`, "good");
  }
  p.critAvReducePending = false;
  if (avShortenFromHpCost) {
    nextAv *= 1 - (finalBuild.effects.hpCostAvReduce || 0.2);
  }
  if (avReduceRate) nextAv *= 1 - avReduceRate;
  p.av = nextAv;

  if (battle.isTraining && battle.training) {
    const dealt = Math.max(0, trainingHpBefore - battle.enemies.reduce((sum, x) => sum + x.hp, 0));
    const t = battle.training;
    t.totalDamage += dealt;
    t.maxHit = Math.max(t.maxHit, dealt);
    t.playerActions += 1;
    t.elapsedAv += nextAv;
    trainingRefillEnemy(battle);
    trainingProtectPlayer(battle);
  }

  if (e.hp <= 0 && battle.enemies.length > 1 && !allEnemiesDead(battle)) {
    pushLog(battle, `【撃破】${e.name}を倒した！`, "highlight");
    fireOnKillOrStatusIfDead(battle, player, data);
    ensureBattleTarget(battle);
  }
  if (allEnemiesDead(battle)) {
    fireOnKillOrStatusIfDead(battle, player, data);
    finalizeVictory(battle, player, expedition, data);
    return;
  }
  ensureBattleTarget(battle);

  if (opts.deferAdvance) {
    battle.phase = "animating"; // 操作ロック。敵ターンは main.js が間を置いて実行
    syncBattleToExpedition(battle, expedition);
    return;
  }
  battle.phase = "running";
  advanceUntilPlayerTurn(battle, player, expedition, data);
}

function executeEnemyTurn(battle, player, data, opts = {}) {
  battle._actionTriggerIds = new Set(); // maxPerAction 反応の行動単位リセット
  const e = battle.enemy;
  const p = battle.player;
  const trainingHpBefore = battle.isTraining ? e.hp : null;
  if (battle.isTraining && opts.justParry) {
    recordTrainingParry(battle, opts.justParry, opts.justParryDiffMs ?? null);
  }
  tickUnitStartTurn(battle, "enemy", player, data);
  if (e.hp <= 0) { fireOnKillOrStatusIfDead(battle, player, data); return; }

  if (e.statuses.stun) {
    // C-16：スタン中はバフ・ブレイク・転換構えの残り手番が減らない（行動を
    // 飛ばすだけで持続は延命する）。現行仕様として明記し、変更は要確認。
    e.statuses.stun.turns -= 1;
    if (e.statuses.stun.turns <= 0) delete e.statuses.stun;
    pushLog(battle, `${e.name}はスタンして動けない！`, "good");
    e.av = calcActionValue(getEffectiveEnemyStats(e).spd, 1.0);
    return;
  }

  const intent = e.nextIntent || e.skills[0];
  const { pUnit, eUnit, build } = getLiveUnits(battle, player, data);
  const activeBonus = battle.bonusQueue[battle.turnCount] || null;
  let forcedNextId = null;

  if (intent.kind === "heal") {
    const heal = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * (intent.healHpRate || 0.05)));
    e.hp += heal;
    pushLog(battle, `${e.name}の [${intent.name}] → HPが ${heal} 回復した。`, "warn");
    emitVfx(battle, { type: "popup", target: "enemy", text: `+${heal}`, style: "heal" });
    if (p.parryStance) {
      pushLog(battle, `[${p.parryStance.skillName}] 非攻撃のためパリィ空振り！`, "warn");
      p.parryStance = null;
    }
  } else if (intent.kind === "dispel") {
    // 記録改竄: プレイヤーのバフを消去する。buffGuard特性で確率無効化（バフ維持）。
    const dispellable = p.buffs.filter((b) => !b.permanent);
    if (dispellable.length && Math.random() < Math.min(0.85, build.effects.buffGuard || 0)) {
      pushLog(battle, `${e.name}の [${intent.name}] → 改竄防止の備えがバフを守った！`, "good");
      emitVfx(battle, { type: "popup", target: "player", text: "改竄無効", style: "shield" });
    } else if (dispellable.length) {
      const removed = dispellable.slice(0, intent.dispelCount || 2);
      p.buffs = p.buffs.filter((b) => !removed.includes(b));
      pushLog(battle, `${e.name}の [${intent.name}] → バフ「${removed.map((b) => b.label).join("・")}」が書き換えられて消えた！`, "danger");
      emitVfx(battle, { type: "popup", target: "player", text: "バフ消去", style: "danger" });
    } else {
      pushLog(battle, `${e.name}の [${intent.name}] → 消すバフがなく、記録は空振りした。`, "muted");
    }
    if (p.parryStance) {
      pushLog(battle, `[${p.parryStance.skillName}] 非攻撃のためパリィ空振り！`, "warn");
      p.parryStance = null;
    }
  } else if (intent.kind === "guard") {
    e.guarding = true;
    pushLog(battle, `${e.name}の [${intent.name}] → 防御態勢。`, "muted");
    if (p.parryStance) {
      pushLog(battle, `[${p.parryStance.skillName}] 非攻撃のためパリィ空振り！`, "warn");
      p.parryStance = null;
    }
  } else if (intent.kind === "charge") {
    e.chargeBonus = intent.chargeDmgBonus || 0.30;
    forcedNextId = intent.nextSkillId;
    pushLog(battle, `${e.name}の [${intent.name}] → 大技準備中！ 閃光玉・パリィ・耐爆で備えよ！`, "danger");
    emitBossVoice(battle, "onHeavyIntent", "大技予兆");
    grantReactiveAim(battle, build, data, "敵のタメ予兆");
    if (p.parryStance) {
      pushLog(battle, `[${p.parryStance.skillName}] タメ行動のためパリィ空振り！`, "warn");
      p.parryStance = null;
    }
  } else {
    emitVfx(battle, { type: "enemy_lunge" });
    if (intent.isUltimate) {
      emitBossVoice(battle, "onHeavyCast", intent.name);
    }

    const hits = intent.hits || 1;
    let extraMult = (1 + (e.chargeBonus || 0)) * (activeBonus?.id === "dmg_up" ? 1.5 : 1.0);
    e.chargeBonus = 0;

    let parryHandled = false;
    let parryFailMult = 1.0;

    if (p.parryStance) {
      const ps = p.parryStance;
      p.parryStance = null;
      const typeOk = ps.acceptTypes.includes(intent.damageType);
      const sureOk = ps.allowSureHit || !intent.sureHit;

      if (!typeOk || !sureOk) {
        pushLog(battle, `[${ps.skillName}] ${intent.name}には対応できずパリィ失敗！`, "warn");
      } else if (ps.gambleParryBaseRate != null) {
        const rate = Math.min(ps.gambleParryCap ?? 0.95,
          calcTriggerChance(ps.gambleParryBaseRate, pUnit.luk, build.effects.triggerBonus || 0));
        if (Math.random() < rate) {
          parryHandled = true;
          handleParrySuccess(battle, ps, intent, pUnit, eUnit, build, extraMult, player, data);
        } else {
          parryFailMult = ps.failDamageMult || 1.25;
          if (ps.failStunTurns) p.stunTurns = (p.stunTurns || 0) + ps.failStunTurns;
          pushLog(battle, `[${ps.skillName} 失敗！] 賭けに外れダメージ増加${ps.failStunTurns ? `＋${ps.failStunTurns}ターン行動不能` : ""}！`, "danger");
        }
      } else {
        parryHandled = true;
        handleParrySuccess(battle, ps, intent, pUnit, eUnit, build, extraMult, player, data);
      }
    }

    // ジャストパリィ判定（スキル版パリィ構え中は main.js 側で予兆自体を
    // スキップするが、ここでもスキル版優先を担保する）。
    // 優先順: スキル版パリィ → JUST → 回避 → 1回無効障壁 → 吸収 → 被弾反応
    const jp = !parryHandled && classifyJustParryAttack(intent, e) ? opts.justParry : null;
    const jpJust = jp === "just";
    const jpMiss = jp === "miss";
    let jpCounterShown = false;
    if (jpJust) {
      p.actedDefensiveWindow = true;
      pushLog(battle, `[ジャストパリィ] ${intent.name}の着弾を見切った！ 被ダメージ75%軽減＆軽反撃！`, "highlight");
      emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
      emitVfx(battle, { type: "effect", kind: "parry" });
      emitVfx(battle, { type: "popup", target: "player", text: "JUST PARRY!", style: "shield" });
    }

    if (!parryHandled) {
      // 2連撃（hitSpecs）: 段ごとに倍率・防御貫通・付随異常が異なる多段攻撃。
      // 障壁判定はヒットごとに行うため、1段目で1回無効障壁を消費させ、
      // 2段目で本命を通す。ジャストパリィ受付は1行動1回（1段目着弾）で、
      // JUST時は両段に軽減が乗り障壁も消費しない（下記 jpJust 処理は全段共通）。
      const isDoubleHit = Boolean(intent.doubleHit || intent.hitSpecs);
      if (isDoubleHit) {
        pushLog(battle, `${e.name}の [${intent.name}] [2連撃] 障壁1枚では防ぎきれない！`, "warn");
      }
      for (let h = 0; h < hits; h++) {
        // C-01: 反撃等で敵が倒れたら残り段は撃たない。
        if (p.hp <= 0 || e.hp <= 0) break;
        const hitSpec = intent.hitSpecs?.[h] || null;
        const hitIntent = hitSpec
          ? { ...intent, ...hitSpec, hits: 1, inflict: hitSpec.inflict || null }
          : intent;
        // JUST時は受け流し扱い：回避判定を行わず（障壁も消費しない）
        // 訓練木馬の固定ダメージは計算式を通さず固定値で処理する
        const res = intent.fixedDamage != null
          ? { damage: intent.fixedDamage, isEvaded: false, isCrit: false, heavyMitApplied: false }
          : calcAttack(eUnit, pUnit, jpJust ? { ...hitIntent, sureHit: true } : hitIntent, {
          // 敵側の混乱・剥離・忘却はプレイヤー側と同じ命中低下
          atkEffects: { accBonus: -((e.statuses.confusion ? 0.15 : 0) + (e.statuses.peel ? 0.1 : 0) + (e.statuses.oblivion ? 0.08 : 0) + (e.buffs || []).reduce((s, b) => s + (b.accDown || 0), 0)) },
          defEffects: (p.statuses.gale || p.statuses.pressure || p.statuses.peel)
            ? { ...build.effects,
                evadeFlat: (build.effects.evadeFlat || 0) - (p.statuses.gale ? 0.12 : 0) - (p.statuses.peel ? 0.08 : 0),
                physMitFlat: (build.effects.physMitFlat || 0) - (p.statuses.pressure ? 0.18 : 0) }
            : build.effects,
          forceCrit: activeBonus?.id === "crit",
          extraMult: extraMult * parryFailMult,
        });
        if (res.isEvaded) {
          pushLog(battle, `${e.name}の [${intent.name}]${hits > 1 ? ` (${h + 1}/${hits})` : ""} → 回避！`, "good");
          emitVfx(battle, { type: "popup", target: "player", text: "MISS", style: "miss" });
          firePlayerTriggers("onEvade", battle, player, data);
          continue;
        }

        if (!jpJust && intent.barrierPierce && p.hitShield > 0 && h === 0) {
          pushLog(battle, `[障壁貫通] ${intent.name}は完全無効障壁を貫通する！`, "danger");
          emitVfx(battle, { type: "popup", target: "player", text: "障壁貫通!", style: "danger" });
        }
        if (!jpJust && !intent.barrierPierce && p.hitShield > 0) {
          p.actedDefensiveWindow = true;
          p.hitShield -= 1;
          pushLog(battle, `[${p.hitShieldLabel || "障壁"}] ${e.name}の攻撃${hits > 1 ? ` (${h + 1}/${hits})` : ""}を1回完全無効化！(残障壁 ${p.hitShield})`, "highlight");
          emitVfx(battle, { type: "cutin", tone: "shield", speaker: p.hitShieldLabel || "障壁", text: `${e.name}の攻撃を1回完全無効化！`, duration: 900 });
          emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
          emitVfx(battle, { type: "popup", target: "player", text: "BLOCK", style: "shield" });
          firePlayerTriggers("onShieldBreak", battle, player, data);
          continue;
        }

        // 竜騎士・滞空: 必殺以外は軽減/ノーダメージ。必殺命中で撃ち落とし。
        if (p.airborne && !jpJust) {
          if (intent.isUltimate) {
            const airName = p.airborne.name;
            p.airborne = null;
            p.justLanded = true;
            p.av += calcActionValue(pUnit.spd, 0.30, build.effects.ctbSpdBonus || 0);
            pushLog(battle, `[撃ち落とし] ${intent.name}が滞空中の${airName}を撃ち落とした！ 落下攻撃キャンセル＋着地硬直（次行動AV+30%）。`, "danger");
            emitVfx(battle, { type: "popup", target: "player", text: "撃ち落とし!", style: "danger" });
            emitVfx(battle, { type: "shake" });
          } else if (p.airborne.mitigation >= 1) {
            pushLog(battle, `[滞空] ${e.name}の [${intent.name}] は空を切った（ノーダメージ）。`, "good");
            emitVfx(battle, { type: "popup", target: "player", text: "滞空回避", style: "shield" });
            continue;
          } else {
            res.damage = Math.max(1, Math.round(res.damage * (1 - p.airborne.mitigation)));
            pushLog(battle, `[滞空] 被ダメージ50%軽減。`, "good");
          }
        }
        // 錬金転換: 次の敵攻撃1回を回復へ転換（必殺は不可）
        if (p.convertStance && !intent.isUltimate && !jpJust) {
          p.convertStance = null;
          p.actedDefensiveWindow = true;
          if (hitIntent.damageType === "magical") {
            const rec = Math.min(Math.round(p.maxMp * 0.30), Math.round(res.damage * 0.5));
            p.mp = Math.min(p.maxMp, p.mp + rec);
            pushLog(battle, `[錬金転換] ${intent.name}をMPへ転換——MPが ${rec} 回復！`, "highlight");
            emitVfx(battle, { type: "popup", target: "player", text: `+${rec} MP`, style: "shield" });
          } else {
            const heal = Math.round(res.damage * 0.5);
            p.hp = Math.min(p.maxHp, p.hp + heal);
            pushLog(battle, `[錬金転換] ${intent.name}をHPへ転換——HPが ${heal} 回復！`, "highlight");
            emitVfx(battle, { type: "popup", target: "player", text: `+${heal}`, style: "heal" });
          }
          continue;
        }
        const dmgRef = { value: res.damage };
        const prevHp = p.hp;
        if (jpJust) {
          // 75%軽減（既存軽減と乗算・合計上限90%）。多段は全段に適用。
          dmgRef.value = Math.max(1, Math.round(dmgRef.value * justParryDamageMult(build, hitIntent)));
        }

        if (res.heavyMitApplied && hitIntent.isHeavy && !e.voicedBuildReact) {
          e.voicedBuildReact = true;
          emitBossVoice(battle, "onBuildReact", "耐爆防具");
        }

        let absorbedAmt = 0;
        // C-12：吸収で全量受けた場合は「当たらなかった」と誤表示しないための集計。
        battle._jpAbsorbedTotal = (battle._jpAbsorbedTotal || 0);
        if (p.absorbShield > 0) {
          const absorbed = Math.min(p.absorbShield, dmgRef.value);
          absorbedAmt = absorbed;
          p.absorbShield -= absorbed;
          dmgRef.value -= absorbed;
          if (absorbed > 0) {
            battle._jpAbsorbedTotal += absorbed;
            pushLog(battle, `[${p.absorbShieldLabel || "吸収バリア"}] ${absorbed} 吸収。`, "good");
          }
        }

        if (dmgRef.value > 0 || absorbedAmt > 0) p.actedDefensiveWindow = true;
        if (dmgRef.value > 0) {
          firePlayerTriggers("onDamaged", battle, player, data, { incomingDamageRef: dmgRef, prevHp });
          if (jpMiss && dmgRef.value > 0) {
            // 早押しカウンターヒット：回避・障壁・吸収を通過した実ダメージに2.0倍
            dmgRef.value = Math.max(1, Math.round(dmgRef.value * JUST_PARRY_CONFIG.counterHitMult));
            if (!jpCounterShown) {
              jpCounterShown = true;
              pushLog(battle, `[パリィ失敗] タイミングが早い！ カウンター被弾（${JUST_PARRY_CONFIG.counterHitMult.toFixed(1)}倍）`, "danger");
              emitVfx(battle, { type: "popup", target: "player", text: `COUNTER!! ×${JUST_PARRY_CONFIG.counterHitMult.toFixed(1)}`, style: "counter" });
              emitVfx(battle, { type: "hit", target: "player", flash: "red" });
              emitVfx(battle, { type: "shake" });
            }
          }
          if (p.chant && dmgRef.value > 0) {
            const chantMult = build.effects.chantMastery ? 1.125 : 1.25;
            dmgRef.value = Math.max(1, Math.round(dmgRef.value * chantMult));
          }
          p.hp = Math.max(0, p.hp - dmgRef.value);
          gainShock(battle, build, dmgRef.value);
          if (p.chant && dmgRef.value > 0 && p.hp > 0) {
            const interruptRate = build.effects.chantCompression ? 0.1 : 0.2;
            if (Math.random() < interruptRate) {
              pushLog(battle, `[詠唱中断] ${p.chant.name}の詠唱が崩れた！`, "danger");
              emitVfx(battle, { type: "popup", target: "player", text: "詠唱中断!", style: "danger" });
              p.chant = null;
            }
          }
          pushLog(
            battle,
            `${e.name}の [${intent.name}]${isDoubleHit ? " [2連撃]" : ""} ${hits > 1 ? `(${h + 1}/${hits}) ` : ""}${res.heavyMitApplied ? "[耐爆軽減] " : ""}→ ${res.isCrit ? "[会心] " : ""}${dmgRef.value} ダメージ！`,
            "danger"
          );
          emitVfx(battle, { type: "hit", target: "player", flash: "red" });
          emitVfx(battle, { type: "effect", kind: resolveEffectKind(hitIntent), target: "player", crit: res.isCrit, ultimate: Boolean(hitIntent.isUltimate) });
          if (hitIntent.isHeavy || hitIntent.isUltimate || res.isCrit) emitVfx(battle, { type: "shake" });
          emitVfx(battle, {
            type: "popup",
            target: "player",
            text: `-${dmgRef.value}`,
            label: res.heavyMitApplied ? "耐爆!" : res.isCrit ? "会心!" : "",
            style: "danger",
          });
        }

        if (p.hp <= 0) {
          const survived = firePlayerTriggers("onLethal", battle, player, data, { prevHp });
          if (survived) {
            // C-03: 致死を耐えた場合も、適用後HPで閾値系を判定してから打ち切る。
            firePlayerTriggers("onDamaged", battle, player, data, { prevHp, postDamage: true });
            break;
          }
        } else if (dmgRef.value > 0) {
          // C-03: 自動応急処置・闘志燃焼はダメージ適用後のHPで判定・発火する。
          firePlayerTriggers("onDamaged", battle, player, data, { prevHp, postDamage: true });
        }

        if (hitIntent.inflict && p.hp > 0) {
          const resistKey = { burn: "heatResist", frost: "iceResist", seal: "sealResist", gale: "windResist", pressure: "pressureResist", confusion: "confusionResist", peel: "peelResist", oblivion: "oblivionResist" }[hitIntent.inflict.status] || "poisonResist";
          const wardBonus = (battle.player.buffs || []).reduce((s, b) => s + (b.statusResistBonus || 0), 0);
          const resist = (build.effects[resistKey] || 0) + wardBonus;
          let chance = calcStatusChance(hitIntent.inflict.baseRate, eUnit.tec, pUnit.tec, Math.min(0.8, resist));
          if (jpJust) chance *= JUST_PARRY_CONFIG.justStatusRateMult; // 現行は等倍（半減は撤去済み）
          if (Math.random() < chance) {
            p.statuses[hitIntent.inflict.status] = { turns: hitIntent.inflict.duration, dotHpRate: hitIntent.inflict.dotHpRate };
            if (hitIntent.inflict.status === "stun") p.attackStacks = 0; // 闘神の呼吸リセット
            if (hitIntent.inflict.delay) p.av += hitIntent.inflict.delay;
            const msg = { burn: "は灼熱に焼かれている！", frost: "は凍傷で動きが鈍った！", seal: "は封印され、MPを使うスキルが使えない！", gale: "は風圧に煽られ、足場が崩れた！", pressure: "は重圧に押し潰され、動きが鈍った！", confusion: "は混乱し、狙いが定まらない！", peel: "は名前を剥がされ、狙いと足場が崩れた！", oblivion: "は真名を奪われ、名乗りが揺らいだ！" }[hitIntent.inflict.status] || "は毒に侵された！";
            pushLog(battle, `${battle.player.name}${msg}`, "danger");
          }
        }
      }

      if (jpMiss && !jpCounterShown && p.hp > 0) {
        // C-12：吸収結界で全量吸収された攻撃は吸収として出す。
        pushLog(battle, (battle._jpAbsorbedTotal || 0) > 0
          ? `[早押し] 構えは崩れたが、攻撃は吸収結界に吸収された。`
          : `[早押し] 構えは崩れたが、攻撃は当たらなかった。`, "muted");
      }
      battle._jpAbsorbedTotal = 0;

      if (jpJust && p.hp > 0) {
        // JUST報酬：MP回復・装甲削り・必中軽反撃（1攻撃につき1回）。
        // 返し眼（counterMultBonus / parryArmorBreak）と返しの構えバフ
        // （buffのcounterMultBonusはbuild.effectsへ合算済み）も適用する。
        const mpRec = JUST_PARRY_CONFIG.justMpRecover;
        p.mp = Math.min(p.maxMp, p.mp + mpRec);
        pushLog(battle, `[ジャストパリィ] MPが ${mpRec} 回復。`, "good");
        if (build.effects.justParryEnemyDelay && e.hp > 0) {
          const d = Math.round(build.effects.justParryEnemyDelay * (1 - e.delayRes));
          e.av += d;
          pushLog(battle, `[縫い止めの眼] パリィ成功——${e.name}の行動を AV+${d} 遅延させた。`, "highlight");
        }
        const shred = JUST_PARRY_CONFIG.justArmorBreak + (build.effects.parryArmorBreak || 0);
        if (e.hp > 0) shredEnemyArmor(battle, shred, "ジャストパリィ");
        if (e.hp > 0) {
          const cRes = calcAttack(
            pUnit,
            eUnit,
            {
              id: "just_parry_counter",
              name: "ジャストパリィ反撃",
              damageType: "physical",
              scaling: { ...JUST_PARRY_CONFIG.justCounterScaling },
              mult: JUST_PARRY_CONFIG.justCounterMult,
              sureHit: true,
            },
            {
              atkEffects: build.effects,
              extraMult: 1 + (build.effects.counterMultBonus || 0),
              targetBroken: e.breakTurns > 0,
              targetArmorMit: e.armor > 0 ? e.armorPhysMit : 0,
            }
          );
          e.hp = Math.max(0, e.hp - cRes.damage);
          pushLog(
            battle,
            `[ジャストパリィ反撃] ${cRes.isCrit ? "[会心] " : ""}${e.name}に ${cRes.damage} ダメージ！`,
            "highlight"
          );
          emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
          emitVfx(battle, { type: "effect", kind: "slash", target: "enemy", crit: cRes.isCrit });
          emitVfx(battle, { type: "popup", target: "enemy", text: `${cRes.damage}`, label: "JUST!", style: "crit" });
          checkEnemyPhase2(battle);
        }
      }
    }
  }

  // C-14: 敵の手番中の反撃・ジャストパリィ反撃・パリィ反撃で倒した場合も発火。
  fireOnKillOrStatusIfDead(battle, player, data);

  // Decrement break turns after enemy completes a turn (or recovers armor once break ends)
  if (e.breakTurns > 0) {
    e.breakTurns -= 1;
    if (e.breakTurns === 0 && e.maxArmor > 0) {
      e.armor = e.maxArmor;
      pushLog(battle, `${e.name}の鉄鋼装甲が再展開された (残 ${e.armor})。`, "warn");
    }
  }

  if (battle.isTraining && battle.training) {
    // 反撃・毒など敵の手番中に与えたダメージも累計へ（最大単発は自行動のみ）
    battle.training.totalDamage += Math.max(0, trainingHpBefore - e.hp);
    trainingRefillEnemy(battle);
    trainingProtectPlayer(battle);
  }
  if (p.convertStance) {
    p.convertStance.turns -= 1;
    if (p.convertStance.turns <= 0) { p.convertStance = null; pushLog(battle, "[錬金転換] 構えが解けた。", "muted"); }
  }
  // スナイパー：敵が行動するたび照準+1、予兆（タメ）で+2
  if (player.mainJobId === "main_sniper" && e.hp > 0 && p.hp > 0) {
    gainAim(battle, build, intent.kind === "charge" ? 2 : 1, intent.kind === "charge" ? "敵の予兆を見た" : "敵の動きを読んだ");
  }
  if (e.elementCollapseTurns > 0) e.elementCollapseTurns -= 1;
  if (e.elementResistDownTurns > 0) {
    e.elementResistDownTurns -= 1;
    if (e.elementResistDownTurns <= 0) e.elementResistDown = 0;
  }
  tickBuffsAfterAction(e);
  e.nextIntent = chooseNextEnemyIntent(e, forcedNextId, battle);
  e.av = calcActionValue(getEffectiveEnemyStats(e).spd, intent.avWeight || 1.0);
}

function handleParrySuccess(battle, ps, intent, pUnit, eUnit, build, extraMult, player, data) {
  const p = battle.player;
  p.actedDefensiveWindow = true;
  const e = battle.enemy;

  emitVfx(battle, { type: "hit", target: "player", flash: "cyan" });
  emitVfx(battle, { type: "effect", kind: "parry" });
  emitVfx(battle, {
    type: "cutin",
    tone: "shield",
    speaker: `パリィ成功・${ps.skillName}`,
    text: `${intent.name}を見切った！ 装甲粉砕＆カウンター！`,
    duration: 1200,
  });

  if (ps.mitigate < 1.0) {
    const reduced = calcAttack(eUnit, pUnit, intent, { defEffects: build.effects, extraMult: extraMult * (1 - ps.mitigate) });
    p.hp = Math.max(1, p.hp - reduced.damage);
    pushLog(battle, `[${ps.skillName} 成功！] ${intent.name}を90%軽減(${reduced.damage}ダメ)！`, "highlight");
  } else {
    pushLog(battle, `[${ps.skillName} 成功！] ${intent.name}を完全無効化！`, "highlight");
  }

  // Parry shreds 2 armor + parryArmorBreak trait!
  const parryBreakTrait = build.effects.parryArmorBreak || 0;
  shredEnemyArmor(battle, 2 + parryBreakTrait, ps.skillName);
  if (parryBreakTrait > 0) {
    const mpRec = parryBreakTrait * 8;
    p.mp = Math.min(p.maxMp, p.mp + mpRec);
    pushLog(battle, `[盾破甲特性] パリィ成功でMP +${mpRec} 回復！`, "good");
  }

  if (ps.counter && e.hp > 0) {
    const cRes = calcAttack(pUnit, eUnit, ps.counter, {
      atkEffects: build.effects,
      extraMult: 1 + (build.effects.counterMultBonus || 0),
      targetBroken: e.breakTurns > 0,
      targetArmorMit: e.armor > 0 ? e.armorPhysMit : 0,
    });
    e.hp = Math.max(0, e.hp - cRes.damage);
    pushLog(battle, `[${ps.skillName} 反撃] ${cRes.isCrit ? "[会心] " : ""}${e.name}に ${cRes.damage} ダメージ！`, "highlight");
    emitVfx(battle, { type: "hit", target: "enemy", flash: "white" });
    emitVfx(battle, { type: "popup", target: "enemy", text: `${cRes.damage}`, label: "パリィ!", style: "crit" });
    checkEnemyPhase2(battle);
  }
  if (ps.enemyDelay && e.hp > 0) {
    const d = Math.round(ps.enemyDelay * (1 - e.delayRes));
    e.av += d;
  }
  if (ps.selfAvReduceRate) {
    p.av = Math.max(0, p.av * (1 - ps.selfAvReduceRate));
  }
  if (ps.inflict && e.hp > 0) {
    // C-13: 状態異常付与は baseRate を calcStatusChance に通す（空蝉は基礎90%）。
    // 貫通バフの defPenBonus は growth.js が effects.defPen へ集計し calc.js が
    // 消費する現行経路が正（次撃消費型 nextAttackDefPen とは別枠）。実効は変えない。
    const chance = calcStatusChance(ps.inflict.baseRate ?? 1.0, pUnit.tec, eUnit.tec,
      e.statusRes[ps.inflict.status] || 0, build.effects.statusRateBonus || 0);
    if (Math.random() < chance) {
      e.statuses[ps.inflict.status] = { turns: ps.inflict.duration, dotHpRate: ps.inflict.dotHpRate };
      pushLog(battle, `[${ps.skillName}] ${e.name}に [毒] を付与！`, "highlight");
      emitBossVoice(battle, "onStatus", "状態異常");
      firePlayerTriggers("onKillOrStatus", battle, player, data);
    } else {
      pushLog(battle, `[${ps.skillName}] ${e.name}は [毒] に抵抗した。`, "muted");
    }
  }
  if (ps.grantNextBuff) applyBuff(p, ps.grantNextBuff, { appliedByOpponent: true });
}

function finalizeVictory(battle, player, expedition, data) {
  if (battle.isTraining) { trainingRefillEnemy(battle); battle.phase = "running"; return; }
  if (expedition.isVirtual) {
    if (battle.result || battle._victoryFinalized) return;
    battle._victoryFinalized = true;
    battle.player.buffs = battle.player.buffs.filter((b) => !b.permanent);
    battle.phase = "victory";
    emitVfx(battle, { type: "enemy_defeat" });
    if (battle.enemy.isBoss) emitVfx(battle, { type: "shake" });
    const enemyDef = data.byId.enemies[battle.enemyId];
    player.virtualRecords = player.virtualRecords || { clears: {}, rushBest: 0, rushClears: 0 };
    const key = virtualClearKey(battle.enemyId, expedition.virtualTier);
    const first = !(player.virtualRecords.clears[key] > 0);
    const reward = virtualReward(enemyDef, {
      tier: expedition.virtualTier, rush: expedition.virtualMode === "rush", first,
    });
    player.virtualRecords.clears[key] = (player.virtualRecords.clears[key] || 0) + 1;
    expedition.virtualDefeatedCount = (expedition.virtualDefeatedCount || 0) + 1;
    addPendingLoot(expedition, { gold: reward.gold, materials: reward.materials });
    syncBattleToExpedition(battle, expedition);
    battle.result = {
      exp: 0, gold: reward.gold, leveledUp: [], droppedMats: reward.materials,
      droppedEquip: null, extraTriggered: false, questUpdates: [], pendingScenarios: [],
      virtualFirst: first,
    };
    pushLog(battle, `【記録再現・撃破】${battle.enemy.name}の記録を解体！ 報酬 +${reward.gold}G${first ? "（初回記録・素材多め）" : ""}`, "highlight");
    return;
  }
  // C-26: 報酬・撃破数・クエスト進捗の二重加算を防ぐ冪等ガード。
  if (battle.result || battle._victoryFinalized) return;
  battle._victoryFinalized = true;
  battle.player.buffs = battle.player.buffs.filter((b) => !b.permanent); // 暴竜化は戦闘終了で解除
  battle.phase = "victory";
  emitVfx(battle, { type: "enemy_defeat" });
  if (battle.enemies.some((x) => x.isBoss)) emitVfx(battle, { type: "shake" });
  const e = battle.enemy;
  const { pUnit, build } = getLiveUnits(battle, player, data);

  const rewardMult = expedition.rewardMult || 1;
  const totalGoldBase = battle.enemies.reduce((sum, x) => sum + (x.gold || 0), 0);
  const gold = Math.round((totalGoldBase + battle.bonusGold) * rewardMult * (expedition.goldMult || 1) * chapterGoldScale(expedition.act || 1));
  const expGain = Math.round(battle.enemies.reduce((sum, x) => sum + (x.exp || 0), 0) * (expedition.expMult || 1));
  const leveledUp = gainExp(player, expGain);
  if (expedition.isLabyrinth) expedition.labyrinthExpTotal = (expedition.labyrinthExpTotal || 0) + expGain;
  const prevKillsById = {};
  for (const x of battle.enemies) if (x.defId) prevKillsById[x.defId] = player.defeatedEnemies[x.defId] || 0;
  const prevKills = prevKillsById[battle.enemyId] || 0;

  // Material drops go into expedition pendingLoot (confirmed on base return / clear)
  // 剥ぎ取りの香油（v1.0.07）：残り戦闘数がある間だけ加算し、合計上昇に上限65%を設ける
  const oilActive = (expedition.dropOilBattlesLeft || 0) > 0;
  const dropMult = Math.min(0.65,
    (build.effects.dropRateMult || 0) +
    (battle.dropBonusTriggered ? 0.50 : 0) +
    (expedition.courseDropBonus || 0) +
    (oilActive ? (expedition.dropOilBonus || 0) : 0));
  if (oilActive) expedition.dropOilBattlesLeft -= 1;
  const materialDropMult = expedition.materialDropMult || 1;
  const droppedMats = [];
  let firstKillGuaranteed = false;
  const rollDrops = (isExtra = false) => {
   for (const enemyUnit of battle.enemies) {
    for (const d of enemyUnit.drops) {
      // ボス固有素材などは初回撃破時のみ確定（追加抽選では重複しない）
      if (d.firstKillGuaranteed && (prevKillsById[enemyUnit.defId] || 0) === 0) {
        if (!isExtra) {
          droppedMats.push(d.itemId);
          firstKillGuaranteed = true;
        }
        continue;
      }
      const rate = calcDropRate(d.baseRate * materialDropMult, pUnit.luk, dropMult);
      if (Math.random() < rate) droppedMats.push(d.itemId);
    }
   }
  };
  rollDrops();
  const extraChance = calcExtraDropChance(pUnit.luk, build.effects.extraDropBonus || 0);
  let extraTriggered = false;
  if (Math.random() < extraChance) {
    extraTriggered = true;
    rollDrops(true);
  }

  // v1.0.26 補助導線：章ボス15%（銀箱テーブル）／中ボス8%（木箱テーブル）で
  // 換金アイテム1枠を低確率ドロップする。
  for (const enemyUnit of battle.enemies) {
    if (!enemyUnit.isBoss) continue;
    const isChapterBoss = Boolean(enemyUnit.isChapterBoss);
    if (Math.random() < (isChapterBoss ? 0.15 : 0.08)) {
      droppedMats.push(rollValuable(isChapterBoss ? "silver" : "wood"));
    }
  }

  // 装備ドロップは全マップ撤去（装備は素材で鍛造＋強化する）
  const droppedEquip = null;

  // 謎の刻印（v1.2.02）：ラスボス『アスモダイ』初回撃破の確定ドロップ。
  // 仮想戦闘はこの経路に入らず、再戦では初回判定にならないため重複しない。
  let mysterySigilDropped = false;
  if (!expedition.isLabyrinth
      && battle.enemies.some((x) => x.defId === "mob_boss_nameless_king"
        && (prevKillsById[x.defId] || 0) === 0)) {
    mysterySigilDropped = grantMysterySigil(player).granted;
  }

  addPendingLoot(expedition, { gold, materials: droppedMats, equip: droppedEquip });

  // 刻印ドロップ（v1.2第4段階）：迷宮のみ。通常・属性特化戦は20%で1個、
  // ボス戦は1〜2個確定。中身はドロップ時点で確定して未鑑定ルーン石として
  // 隠し、完走後の鑑定画面で開く。未鑑定も所持上限500に数える。
  let sigilDrops = 0;
  let sigilDropCapped = 0;
  if (expedition.isLabyrinth) {
    const stepKind = expedition.steps?.[expedition.stepIdx]?.labyrinthKind;
    const wanted = stepKind === "boss"
      ? 1 + (Math.random() < 0.5 ? 1 : 0)
      : (Math.random() < LABYRINTH_SIGIL_DROP_RATE ? 1 : 0);
    expedition.unidentifiedSigils = Array.isArray(expedition.unidentifiedSigils)
      ? expedition.unidentifiedSigils : [];
    const weights = labyrinthTierDef(expedition.labyrinthTier).sigilWeights;
    for (let i = 0; i < wanted; i++) {
      const owned = (player.sigils?.length || 0) + expedition.unidentifiedSigils.length;
      if (owned >= SIGIL_MAX_OWNED) { sigilDropCapped += 1; continue; }
      const def = rollSigilDef(data, { weights });
      const inst = def ? createSigilInstance(def, { identified: false, locked: false }) : null;
      if (inst) { expedition.unidentifiedSigils.push(inst); sigilDrops += 1; }
    }
  }

  // Heal small amount on level-up during expedition so leveling feels good
  if (leveledUp.length > 0) {
    const newBuild = computePlayerBuild(player, data, { meal: expedition.meal });
    battle.player.maxHp = newBuild.stats.maxHp;
    battle.player.maxMp = newBuild.stats.maxMp;
    battle.player.hp = Math.min(battle.player.maxHp, battle.player.hp + Math.round(battle.player.maxHp * 0.30));
    battle.player.mp = Math.min(battle.player.maxMp, battle.player.mp + Math.round(battle.player.maxMp * 0.30));
  }
  syncBattleToExpedition(battle, expedition);

  const questUpdates = [];
  const pendingScenarios = [];
  for (const enemyUnit of battle.enemies) {
    if (!enemyUnit.defId) continue;
    player.defeatedEnemies[enemyUnit.defId] = (player.defeatedEnemies[enemyUnit.defId] || 0) + 1;
    questUpdates.push(...recordQuestKill(player, enemyUnit.defId, data));
    if ((prevKillsById[enemyUnit.defId] || 0) === 0) {
      pendingScenarios.push(...checkPendingScenarios(player, { type: "onFirstClear", targetId: enemyUnit.defId }, data));
    }
  }
  if (leveledUp.length > 0) {
    pendingScenarios.push(...checkPendingScenarios(player, { type: "onReachLv" }, data));
  }

  battle.result = {
    exp: expGain,
    gold,
    leveledUp,
    droppedMats,
    droppedEquip,
    extraTriggered,
    questUpdates,
    pendingScenarios,
    sigilDrops,
    sigilDropCapped,
    mysterySigilDropped,
    unidentifiedSigils: expedition.isLabyrinth ? expedition.unidentifiedSigils.length : 0,
  };

  pushLog(battle, `【撃破】${battle.enemies.map((x) => x.name).join("、")}を解体！ EXP+${expGain} / 未確定戦利品 +${gold}G`, "highlight");
  if (sigilDrops > 0) {
    pushLog(battle, `【刻印】未鑑定のルーン石を${sigilDrops}個拾った（所持 ${expedition.unidentifiedSigils.length}個。鑑定は迷宮の主を倒した後）。`, "highlight");
  }
  if (sigilDropCapped > 0) {
    pushLog(battle, `【刻印】刻印石の所持上限（${SIGIL_MAX_OWNED}個）に達しているため、ルーン石を持ちきれなかった。`, "muted");
  }
  if (firstKillGuaranteed) {
    pushLog(battle, `【初回撃破】固有素材を確実に回収した。`, "highlight");
  }
  if (mysterySigilDropped) {
    pushLog(battle, `【ドロップ】謎の刻印を手に入れた！（最大HP・MP+20%／最初のパッシブ枠専用、効果はLv.100で枠が解放されてから）`, "highlight");
  }
}

