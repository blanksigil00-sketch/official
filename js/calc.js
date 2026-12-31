export const CALC_CONFIG = {
  actionDistance: 10000,
  cSpd: 55,
  cDef: 100,
  cTecSkill: 200,
  cTecCrit: 150,
  cEvadeOffset: 80,
  evadeCap: 0.65,
  critCap: 0.90,
  statusCap: 0.95,
  triggerCap: 0.95,
  extraDropCap: 0.45,
};

// 戦闘速度 1x / 2x / 3x。waitMult=行動間の待機、vfxMult=ポップアップ等の
// CSS/JS演出時間、cutinMult=カットイン表示時間（視認性のため下限あり）の倍率。
export const BATTLE_SPEED_DEFS = {
  1: { label: "1x", waitMult: 1.0, vfxMult: 1.0, cutinMult: 1.0 },
  2: { label: "2x", waitMult: 0.5, vfxMult: 0.55, cutinMult: 0.48 },
  3: { label: "3x", waitMult: 0.25, vfxMult: 0.35, cutinMult: 0.42 },
};

// 旧セーブの battleSpeed（"normal" / "fast"）も 1 / 2 へ移行して受け付ける。
export function normalizeBattleSpeed(v) {
  if (v === "fast") return 2;
  if (v === "normal") return 1;
  const n = Number(v);
  return BATTLE_SPEED_DEFS[n] ? n : 1;
}

export function battleSpeedDef(v) {
  return BATTLE_SPEED_DEFS[normalizeBattleSpeed(v)];
}

// 行動間の待機時間。3xでも100msを下限にして演出が潰れないようにする。
export function battleWaitFor(speed, normalMs) {
  return Math.max(100, Math.round(normalMs * battleSpeedDef(speed).waitMult));
}

// カットイン表示時間。2x/3xでも0.62〜0.8秒程度は見えるようにする。
export function cutinDurationFor(speed, normalMs) {
  return Math.max(620, Math.round(normalMs * battleSpeedDef(speed).cutinMult));
}

// 恩恵枠（3手番ごと）：確定会心・与ダメ150%はその手番の行動者に付くため、
// 敵の手番に当たると敵が恩恵を受ける（C-07：現行仕様として明記。変更は
// バランス判断が要るため要確認）。MP消費0・ドロップ+50%は自手番でのみ有効。
export const BONUS_SLOTS = [
  { id: "crit", label: "確定会心", short: "会心", desc: "この手番の行動者の攻撃が確定で会心になる（敵の手番では敵が会心）" },
  { id: "free_mp", label: "MP消費0", short: "MP0", desc: "自手番ならこの手番のスキル消費MPが0になる" },
  { id: "dmg_up", label: "与ダメ150%", short: "150%", desc: "この手番の行動者の与ダメージが150%になる（敵の手番では敵が150%）" },
  { id: "drop_up", label: "ドロップ+50%", short: "泥+", desc: "自手番でこの枠に行動すると戦闘終了時の戦利品率が上がる" },
];

// 属性（v1.1第1段階）：炎・水・風・雷・土・闇・光。
// 弱点は通常140%／ボス120%、耐性は通常70%／ボス85%。無効・吸収なし。
export const ELEMENT_DEFS = [
  { id: "fire", label: "炎" }, { id: "water", label: "水" }, { id: "wind", label: "風" },
  { id: "thunder", label: "雷" }, { id: "earth", label: "土" }, { id: "dark", label: "闇" },
  { id: "light", label: "光" },
];
export const ELEMENT_LABELS = Object.fromEntries(ELEMENT_DEFS.map((e) => [e.id, e.label]));
export function elementMultiplier(element, defender) {
  if (!element || !defender) return 1.0;
  const boss = Boolean(defender.isBoss);
  const weakMult = boss ? 1.2 : 1.4;
  if (defender.elementCollapse) return weakMult; // 属性崩壊：全耐性を弱点化
  let mult = 1.0;
  if (defender.elementWeak === element) mult = weakMult;
  else if (defender.elementResist === element) mult = boss ? 0.85 : 0.7;
  // 属性浸透・百鬼封印：耐性低下分だけ倍率が戻る（弱点倍率が上限）
  if (defender.elementResistDown) mult = Math.min(weakMult, mult + defender.elementResistDown);
  return mult;
}

export const clamp = (min, max, v) => Math.max(min, Math.min(max, v));

export function calcActionValue(spd, skillWeight = 1.0, ctbSpdBonus = 0) {
  const effSpd = Math.max(1, spd + (ctbSpdBonus || 0));
  return (CALC_CONFIG.actionDistance / (effSpd + CALC_CONFIG.cSpd)) * skillWeight;
}

export function rescaleAV(currentAv, oldSpd, newSpd) {
  const oldEff = Math.max(1, oldSpd);
  const newEff = Math.max(1, newSpd);
  return currentAv * ((oldEff + CALC_CONFIG.cSpd) / (newEff + CALC_CONFIG.cSpd));
}

export function predictTurnOrder(units, count = 8, activeId = null, hoverWeight = 1.0) {
  const sim = units
    .filter((u) => u.hp > 0)
    .map((u) => ({
      id: u.id,
      name: u.name,
      av: u.av,
      spd: u.spd,
      ctbSpdBonus: u.ctbSpdBonus || 0,
      tec: u.tec,
      isPlayer: u.isPlayer,
      enemyIndex: u.enemyIndex,
      defId: u.defId,
    }));

  const order = [];
  if (sim.length === 0) return order;

  for (let i = 0; i < count; i++) {
    // C-08：実進行（battle.js advanceBattleStep）と同じタイブレークに統一する。
    // AV同値ならSPDが高い方、SPDも同値ならプレイヤー優先（TECは見ない）。
    sim.sort((a, b) =>
      a.av !== b.av
        ? a.av - b.av
        : b.spd !== a.spd
        ? b.spd - a.spd
        : a.isPlayer !== b.isPlayer
        ? a.isPlayer
          ? -1
          : 1
        : String(a.id).localeCompare(String(b.id))
    );
    const actor = sim[0];
    const delta = actor.av;
    for (const u of sim) u.av -= delta;
    order.push({ id: actor.id, name: actor.name, isPlayer: actor.isPlayer, enemyIndex: actor.enemyIndex, defId: actor.defId });

    const w = i === 0 && actor.id === activeId ? hoverWeight : 1.0;
    actor.av = calcActionValue(actor.spd, w, actor.ctbSpdBonus);
  }
  return order;
}

export function calcEvadeChance(atkTec, defSpd, accBonus = 0, evadeFlat = 0, evadeCapBonus = 0) {
  const num = Math.max(0, defSpd - atkTec * 0.5);
  const raw = num / (defSpd + atkTec + CALC_CONFIG.cEvadeOffset) + evadeFlat - accBonus;
  return clamp(0, CALC_CONFIG.evadeCap + (evadeCapBonus || 0), raw);
}

// C-24：会心率は最低3%、状態異常付与率は最低5%の下限がある（完全耐性でも
// わずかに通る現行仕様。取扱説明書にも明記する）。
export function calcCritChance(atkLuk, defLuk, critBonus = 0) {
  const raw = 0.03 + (atkLuk / (100 + defLuk)) * 0.55 + critBonus;
  return clamp(0.03, CALC_CONFIG.critCap, raw);
}

export function calcCritMultiplier(atkTec, critMultFlat = 0) {
  return 1.4 + (atkTec / (atkTec + CALC_CONFIG.cTecCrit)) * 1.2 + (critMultFlat || 0);
}

export function calcStatusChance(baseRate, atkTec, defTec, targetRes = 0, rateBonus = 0) {
  const raw = (baseRate + rateBonus) * ((atkTec + 50) / (defTec * 0.8 + 50)) * (1 - targetRes);
  return clamp(0.05, CALC_CONFIG.statusCap, raw);
}

export function calcTriggerChance(baseRate, luk, triggerBonus = 0) {
  if (baseRate >= 1) return 1;
  const raw = baseRate * (1 + (luk / (luk + 120)) * 1.8) + (triggerBonus || 0);
  return clamp(0, CALC_CONFIG.triggerCap, raw);
}

export function calcMitigation(defender, skill) {
  if (skill.damageType === "true") return 1.0;
  let rawDef = defender.def;
  if (skill.damageType === "magical") {
    rawDef = defender.def * 0.4 + defender.mag * 0.6;
  } else if (skill.damageType === "hybrid") {
    const mdef = defender.def * 0.4 + defender.mag * 0.6;
    rawDef = defender.def * 0.5 + mdef * 0.5;
  }
  const effDef = Math.max(0, rawDef * (1 - clamp(0, 0.9, skill.defPen || 0)));
  return CALC_CONFIG.cDef / (CALC_CONFIG.cDef + effDef);
}

export function rollLuckyUnit(luk, rng = Math.random) {
  const p = 1 + Math.max(0, luk) / 150;
  return Math.pow(rng(), 1 / p);
}

export function calcMpRegen(unit, rate = 0.08, minRegen = 4) {
  return Math.max(minRegen, Math.round(unit.maxMp * rate));
}

export function calcAttack(attacker, defender, skill, opts = {}) {
  const rng = opts.rng || Math.random;
  const atkFx = opts.atkEffects || {};
  const defFx = opts.defEffects || {};

  const isPhys = skill.damageType === "physical";
  const isMag = skill.damageType === "magical";

  const accBonus =
    (skill.accBonus ?? (isMag ? 0.15 : 0)) +
    (atkFx.accBonus || 0) +
    (isPhys ? atkFx.physAccBonus || 0 : 0);

  if (
    !skill.sureHit &&
    rng() < calcEvadeChance(attacker.tec, defender.spd, accBonus, defFx.evadeFlat || 0, defFx.evadeCapBonus || 0)
  ) {
    return { isEvaded: true, isCrit: false, damage: 0, variance: 1 };
  }

  const s = skill.scaling || (isMag ? { mag: 1 } : { atk: 1 });
  const power = skill.defFixedDamage != null
    ? (defender.baseAtk ?? defender.atk) * skill.defFixedDamage
    :
    attacker.atk * (s.atk || 0) +
    attacker.mag * (s.mag || 0) +
    attacker.def * (s.def || 0) +
    attacker.spd * (s.spd || 0) +
    attacker.tec * (s.tec || 0) +
    attacker.luk * (s.luk || 0) +
    attacker.maxHp * (s.hp || 0) +
    attacker.maxMp * (s.maxMp || 0) +
    (attacker.mp || 0) * (s.curMp || 0);

  // 城壁返し等の固定ダメージ: 敵の元の攻撃値（攻撃低下デバフ前）×係数が基礎値で、
  // 敵DEF減算・TEC補正・会心・乱数幅を受けない（ブレイク/与ダメバフは乗る）。
  const defFixed = skill.defFixedDamage != null;
  const tecMult = defFixed ? 1.0 : 1 + (attacker.tec / (attacker.tec + CALC_CONFIG.cTecSkill)) * 0.8;
  const totalDefPen = clamp(0, 0.9, (skill.defPen || 0) + (atkFx.defPen || 0));
  // ignoreDef（終極の一閃等）は防御を完全に無視する（貫通上限90%を超える）
  const defMit = defFixed || skill.ignoreDef ? 1.0 : calcMitigation(defender, { ...skill, defPen: totalDefPen });

  const forceCrit = Boolean(skill.forceCrit || opts.forceCrit);
  const critChance = calcCritChance(attacker.luk, defender.luk, (skill.critBonus || 0) + (atkFx.critBonus || 0));
  const isCrit = !defFixed && (forceCrit || rng() < critChance);
  const critMult = isCrit
    ? calcCritMultiplier(attacker.tec, atkFx.critMultFlat || 0) * (1 + (atkFx.critDmgBonus || 0))
    : 1.0;

  let variance = defFixed ? 1.0 : 0.95 + rng() * 0.1;
  let coinResult = null;
  if (skill.coinFlip) {
    const winProb = clamp(0.5, 0.82, 0.5 + (attacker.luk / (attacker.luk + 220)) * 0.35);
    const win = rng() < winProb;
    coinResult = win ? "win" : "lose";
    variance = win ? skill.coinFlip.winMult : skill.coinFlip.loseMult;
  } else if (skill.gamble) {
    const minG = Math.min(skill.gamble.max, skill.gamble.min + (atkFx.gambleMinFloorBonus || 0));
    variance = minG + (skill.gamble.max - minG) * rollLuckyUnit(attacker.luk, rng);
  }

  // Damage multipliers
  let dmgMult = 1 + (atkFx.dmgMultBonus || 0);
  if (isPhys && atkFx.physDmgMult) dmgMult *= 1 + atkFx.physDmgMult;
  if (isMag && atkFx.magicalDmgMult) dmgMult *= 1 + atkFx.magicalDmgMult;
  if (opts.extraMult) dmgMult *= opts.extraMult;

  // Armor Break bonus damage when target is broken
  if (opts.targetBroken) {
    dmgMult *= 1.5 + (atkFx.breakDmgBonus || 0);
  }

  // Low HP double damage (装備特性 lowHpDoubleDmg。捨身ラインからは削除済み)
  const lowHpActive = Boolean(atkFx.lowHpDoubleDmg && attacker.hp <= attacker.maxHp * 0.25);
  if (lowHpActive) dmgMult *= 2.0;

  // Flat mitigations on defender
  let flatMit = 1.0;
  if (defFx.allMitFlat) flatMit *= Math.max(0.15, 1 - defFx.allMitFlat);
  if (isPhys && defFx.physMitFlat) flatMit *= Math.max(0.25, 1 - defFx.physMitFlat);
  if (isMag && defFx.magMitFlat) flatMit *= Math.max(0.25, 1 - defFx.magMitFlat);
  // 魔力拡散: 敵の魔法被ダメージ増加
  if (isMag && defender.magicalTakenRate) flatMit *= 1 + defender.magicalTakenRate;

  // 敵固有の魔法耐性（9章ベリアル・10章アスモダイの magicResist）。
  // 純魔法ダメージのみ軽減し、物理・複合（hybrid）・真ダメージには無影響
  // （複合主体の賭博王等、他職の勝率を落とさないため）。
  // magicResistArmorOnly の場合は鉄鋼装甲残存時のみ有効（方式B用、現行データ未使用）。
  const magicResist = clamp(0, 0.9, defender.magicResist || 0);
  if (magicResist > 0 && isMag
    && (!defender.magicResistArmorOnly || (defender.armor || 0) > 0)) {
    flatMit *= 1 - magicResist;
  }

  // Heavy attack / blast mitigation (耐爆防具)
  let heavyMitApplied = false;
  if (skill.isHeavy && defFx.heavyMitFlat) {
    const hm = clamp(0, 0.70, defFx.heavyMitFlat);
    flatMit *= 1 - hm;
    heavyMitApplied = true;
  }

  // Enemy Iron Armor mitigation (physical attacks reduced unless broken; magic & DoT bypass)
  // ignoreArmorMit（終極の一閃）は装甲軽減を完全無視、armorMitIgnoreRate
  // （スナイパー零距離の静寂 0.5）は軽減率をその割合だけ無視する。
  let armorMitigated = false;
  if (isPhys && opts.targetArmorMit && opts.targetArmorMit > 0 && !skill.ignoreArmorMit) {
    const ignoreRate = clamp(0, 0.9, atkFx.armorMitIgnoreRate || 0);
    const effMit = clamp(0, 0.85, opts.targetArmorMit) * (1 - ignoreRate);
    if (effMit > 0) {
      flatMit *= 1 - effMit;
      armorMitigated = true;
    }
  }

  const elemMult = elementMultiplier(skill.element, defender);
  const rawDamage = power * (skill.mult ?? 1.0) * tecMult * defMit * critMult * dmgMult * flatMit * variance * elemMult;
  const damage = Math.max(1, Math.round(rawDamage));

  return {
    isEvaded: false,
    isCrit,
    damage,
    variance,
    coinResult,
    lowHpActive,
    heavyMitApplied,
    armorMitigated,
    element: skill.element || null,
    elementMult: elemMult,
    isWeak: elemMult > 1,
    isResisted: elemMult < 1,
  };
}

export function calcDropRate(baseRate, luk, dropRateMult = 0) {
  // LUK補正は最大1.5倍まで（旧: 最大約3.0倍でほぼ毎戦落ちていた）
  const lukMult = 1 + (luk / (luk + 200)) * 0.5;
  return Math.min(1.0, baseRate * lukMult * (1 + (dropRateMult || 0)));
}

export function calcExtraDropChance(luk, extraBonus = 0) {
  return Math.min(CALC_CONFIG.extraDropCap, luk / (luk + 150) + (extraBonus || 0));
}
