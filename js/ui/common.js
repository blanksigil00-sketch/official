import { STAT_LABELS } from "../growth.js";
import { ELEMENT_LABELS } from "../calc.js";

// セリフ・シナリオ・チュートリアル文言の {{name}} をプレイヤー名へ置換する。
// 種別用語「白紙（ブランク）」はプレースホルダーではないのでそのまま残る。
// HTML表示時は esc(formatDialogText(text, player)) の順で呼ぶこと
// （名前側の < > 等もエスケープされる）。
export function formatDialogText(text, player) {
  return String(text ?? "").replaceAll("{{name}}", player?.name || "白紙");
}


export function elementChip(element, kindLabel = "") {
  if (!element || !ELEMENT_LABELS[element]) return "";
  return `<span class="element-chip is-${element}" title="${kindLabel}${ELEMENT_LABELS[element]}属性"><img src="assets/elements/element_${element}.webp" alt="" loading="lazy">${kindLabel}${ELEMENT_LABELS[element]}</span>`;
}

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function fmtStatsInline(stats) {
  return Object.entries(stats || {})
    .filter(([, v]) => v !== 0)
    .map(([k, v]) => `${STAT_LABELS[k] || k}${v > 0 ? "+" : ""}${v}`)
    .join("・");
}

// Tier2以上のレシピはバルドの設計図解禁が必要（購入 or ギルド依頼報酬）。
// 既存セーブは移行時に解禁済み扱いになる。
export function isBlueprintUnlocked(player) {
  return Boolean(player?.blueprintUnlocked || player?.flags?.blueprint_tier2);
}

// 武器種カテゴリ（工房の2段目フィルタ・装備画面の小タグ用）。
// 装備制限ではなく分類・視認性のためのタグで、全職装備可能なまま。
// weaponType 未設定・未知コードの武器は other（その他）として扱い、エラーにしない。
// equipments.json に該当武器を足すだけで、工房のタブは自動で出現する。
export const WEAPON_TYPES = [
  { id: "sword", label: "剣" },
  { id: "greatsword", label: "大剣" },
  { id: "dagger", label: "短剣" },
  { id: "axe", label: "斧・槌" },
  { id: "spear", label: "槍" },
  { id: "staff", label: "杖" },
  { id: "bow", label: "弓" },
  { id: "crossbow", label: "弩・銃" },
  { id: "fist", label: "拳甲" },
  { id: "magic_sword", label: "魔剣" },
  { id: "fan", label: "扇" },
  { id: "ritual", label: "法具" },
  { id: "grimoire", label: "魔導書" },
  { id: "other", label: "その他" },
];

const WEAPON_TYPE_LABELS = Object.fromEntries(WEAPON_TYPES.map((t) => [t.id, t.label]));

export function weaponTypeOf(eq) {
  const t = eq?.weaponType;
  return t && WEAPON_TYPE_LABELS[t] ? t : "other";
}

export function weaponTypeLabel(eq) {
  return WEAPON_TYPE_LABELS[weaponTypeOf(eq)];
}

export function canCraftEquip(eq, player) {
  if (!eq || eq.craftable === false || !eq.recipe) return false;
  if ((player.inventory || []).some((it) => it.baseId === eq.id)) return false; // 所持済み装備は再作成不可（v1.0.47）
  if ((eq.tier || 0) >= 2 && !isBlueprintUnlocked(player)) return false;
  if (player.gold < eq.recipe.gold) return false;
  return eq.recipe.materials.every((m) => (player.materials[m.itemId] || 0) >= m.qty);
}

export function getEquipRarity(eq) {
  if (!eq) return "common";
  if (eq.rarity) return eq.rarity;
  if ((eq.tier || 0) >= 3) return "epic";
  if ((eq.tier || 0) >= 2) return "rare";
  return "common";
}

// レア度順ソート（v1.1.14）：レア度→階位→強化値→名前の順で比べる。
// dir=1で高い順、dir=-1で低い順。
export function equipRarityRank(eq) {
  return { common: 0, rare: 1, epic: 2 }[getEquipRarity(eq)] ?? 0;
}

export function compareEquipRarity(a, b, dir = 1) {
  const d = (equipRarityRank(b) - equipRarityRank(a))
    || ((b.tier || 0) - (a.tier || 0))
    || ((b.plus || b.enhanceLv || 0) - (a.plus || a.enhanceLv || 0));
  if (d) return d * dir;
  return String(a.name).localeCompare(String(b.name), "ja");
}

export function isDropEquip(eq) {
  return Boolean(eq && eq.source === "drop");
}

export function getEquipRarityClasses(eq) {
  const r = getEquipRarity(eq);
  return `rarity-${r}${isDropEquip(eq) ? " is-drop" : ""}`;
}

export function getSkillRoleClass(sk) {
  if (!sk) return "role-phys";
  if (
    sk.hpCostMaxRate ||
    sk.hpCostCurRate ||
    sk.selfBuff?.overrideDefTo != null ||
    sk.allCritBonus ||
    (sk.mpCost || 0) >= 24
  ) {
    return "role-crimson";
  }
  if (sk.healHpRate || sk.cureStatus) {
    return "role-heal";
  }
  if (sk.parryStance || sk.addHitShield || sk.grantAbsorbMagRatio || sk.selfBuff?.allMitFlat) {
    return "role-guard";
  }
  if (sk.inflict || sk.enemyDebuff || sk.cancelCharge || sk.detonatePoisonRate || sk.selfBuff?.randomInflict) {
    return "role-debuff";
  }
  if (sk.damageType === "magical") {
    return "role-magic";
  }
  return "role-phys";
}

// ヘッダー／タイトルに残すのはミュート用の小ボタン1つだけ。
// 個別のON/OFFと音量は設定タブに集約する。
export function renderMuteButton(app) {
  const snd = app.sound || { bgm: true, se: true };
  const anyOn = snd.bgm || snd.se;
  return `<button class="btn is-sm sound-toggle" data-action="toggle-mute" title="音の入／切（詳しくは設定タブ）">音:${anyOn ? "入" : "切"}</button>`;
}

// 設定タブ用の個別トグル
export function renderSoundToggles(app) {
  const snd = app.sound || { bgm: true, se: true };
  return `
    <button class="btn is-sm sound-toggle" data-action="toggle-bgm" title="BGMの入／切">BGM:${snd.bgm ? "入" : "切"}</button>
    <button class="btn is-sm sound-toggle" data-action="toggle-se" title="効果音の入／切">SE:${snd.se ? "入" : "切"}</button>`;
}

export function rarityLabel(rarity) {
  return { common: "通常", rare: "希少", epic: "英雄級" }[rarity] || "通常";
}

// 旧セーブに残る装備特性の旧表記を表示時に整える
export function cleanTraitText(text) {
  return String(text ?? "")
    .replace(/^OP:/, "特性：")
    .replace(/^TRG/, "反応")
    .replace(/\/\//g, "・");
}

// v1.0.25 消耗品の固定表示順（回復→補助→妨害）。consumables.json の
// 配列順と sortOrder を正とし、道具屋・ポーチ・図鑑・戦闘ポーチで共通化する。
export function sortConsumables(list) {
  return [...(list || [])].sort((a, b) =>
    (Number(a?.sortOrder) || 9999) - (Number(b?.sortOrder) || 9999));
}

// v1.0.34：戦闘スキルの表示とキーボード対応を同一リストで決める。
// 錬金・増幅（amplifyItem）はポーチ詳細側で使うためスキルデッキに出さず、
// 魔法瓶錬金術（flaskUse）は x1/x2/x3 の3ボタンへ展開する。
// キーは6枠1ページ（上段QWE／下段ASD）。6件を超える場合は
// ←→キー／マウスホイール／前後ボタンでページ送りし、
// keyLabelはページ内の位置で決まる。ZXCはスキルキーに使わない
// （Zはジャストパリィ専用）。
export const BATTLE_SKILL_KEYS = "qweasd";
export const BATTLE_SKILL_PAGE_SIZE = 6;
export function battleSkillEntries(build, data) {
  const skills = (build?.activeSkillIds || [])
    .map((id) => data?.byId?.skills?.[id])
    .filter(Boolean)
    .filter((sk) => !sk.amplifyItem);
  const entries = [];
  for (const sk of skills) {
    if (sk.flaskUse) {
      for (const n of [1, 2, 3]) {
        entries.push({
          skill: {
            ...sk,
            name: `魔法瓶錬金術 x${n}`,
            description:
              n === 1
                ? "魔法瓶1個：MP+5回復"
                : n === 2
                  ? "魔法瓶2個：爆撃（魔力の150%・必中）"
                  : "魔法瓶3個：MP+10＋爆撃（魔力の200%）",
          },
          flaskCount: n,
        });
      }
    } else {
      entries.push({ skill: sk, flaskCount: 0 });
    }
  }
  return entries.map((entry, i) => ({
    ...entry,
    keyLabel: BATTLE_SKILL_KEYS[i % BATTLE_SKILL_PAGE_SIZE].toUpperCase(),
  }));
}
