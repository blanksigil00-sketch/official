import {
  SLOT_LABELS,
  STAT_KEYS,
  STAT_LABELS,
  canEquipOffhand,
  computePlayerBuild,
  resolveEquipmentInstance,
} from "../growth.js";
import { EQUIP_PRESET_NAME_MAX, getPouchCapacity, normalizeEquipPresets } from "../state.js";
import { renderMaterialsView, renderPouchBoxView } from "./townView.js";
import { WEAPON_TYPES, esc, fmtStatsInline, getEquipRarity, getEquipRarityClasses, isDropEquip, cleanTraitText, rarityLabel, weaponTypeLabel, weaponTypeOf } from "./common.js";
import { renderItemSprite, renderVisualSlot } from "./svgAssets.js";

// 装備画面：[武具・マイセット]／[ポーチ]／[素材] の3サブ切替（v1.0.25）。
// 素材・納品品はポーチ画面から分離し、[素材]タブで確認する。
export function renderBuildView(app) {
  const sub = ["gear", "pouch", "materials"].includes(app.equipSubTab) ? app.equipSubTab : "gear";
  const p = app.player;
  const seg = `
    <div class="seg-bar seg-bar-equip-sub">
      <button class="seg-btn ${sub === "gear" ? "is-active" : ""}" data-action="set-equip-sub" data-sub="gear">武具・マイセット</button>
      <button class="seg-btn ${sub === "pouch" ? "is-active" : ""}" data-action="set-equip-sub" data-sub="pouch">ポーチ <span class="num">${(p.pouch || []).length}/${getPouchCapacity(p)}</span></button>
      <button class="seg-btn ${sub === "materials" ? "is-active" : ""}" data-action="set-equip-sub" data-sub="materials">素材</button>
    </div>`;
  if (sub === "pouch") {
    const msgHtml = app.itemMsg ? `<p class="item-msg" role="status">${esc(app.itemMsg)}</p>` : "";
    return `<div style="grid-column: 1 / -1;">${seg}${msgHtml}</div>${renderPouchBoxView(app)}`;
  }
  if (sub === "materials") {
    return `<div style="grid-column: 1 / -1;">${seg}</div>${renderMaterialsView(app)}`;
  }
  return `<div style="grid-column: 1 / -1;">${seg}</div>${renderPaperdollSubView(app)}`;
}
export const renderEquipView = renderBuildView;

// [武具・マイセット]：ステータス要約 → 現在装備スロット5枠 → マイセット5枠（最下段）。
// 常設の全所持装備一覧は廃止し、スロットタップで該当部位だけの選択モーダルを開く。
const EQUIP_SLOT_ORDER = ["weapon", "offhand", "head", "body", "legs", "accessory"];

function renderPaperdollSubView(app) {
  const p = app.player;
  const data = app.data;
  const invByUid = Object.fromEntries(p.inventory.map((it) => [it.uid, it]));
  const curBuild = computePlayerBuild(p, data);
  const st = curBuild.stats;

  const renderSlotRow = (slotKey) => {
    const uid = p.equips[slotKey];
    const res = uid ? resolveEquipmentInstance(invByUid[uid], data) : null;
    const rarityCls = res ? getEquipRarityClasses(res) : "";
    const drop = isDropEquip(res);
    const rarity = res ? getEquipRarity(res) : "common";
    const badges = res
      ? (res.traits || []).slice(0, 2).map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.short || t.label))}</span>`).join("")
      : "";
    const shownStats = res && slotKey === "offhand" && res.slot === "weapon"
      ? Object.fromEntries(Object.entries(res.stats).map(([k, v]) => [k, Math.round(v * 0.3)]))
      : res?.stats;
    const statText = res ? fmtStatsInline(shownStats) : "";
    return `
      <button type="button" class="equip-slot-row ${res ? `is-filled ${rarityCls}` : "is-empty"}"
           data-action="open-equip-slot" data-slot="${slotKey}" aria-haspopup="dialog">
        <span class="equip-slot-main">
          ${renderItemSprite(res?.icon, `slot_${slotKey}`, "vs-icon", res?.name || "")}
          <span class="tag is-strong">${SLOT_LABELS[slotKey]}</span>
          <span class="equip-slot-name ${res ? (drop ? "equip-name-drop" : `rarity-text-${rarity}`) : "muted"}">${res && slotKey === "weapon" ? `<span class="tag weapon-type-tag">[${weaponTypeLabel(res)}]</span> ` : ""}${res ? esc(res.name) : "— 未装備 —"}${res?.plus ? ` <span class="num">+${res.plus}</span>` : ""}</span>
          ${res ? `<span class="num muted equip-slot-tier">${drop ? `<span class="drop-badge">戦利品</span>` : `階位${res.tier}`}</span>` : ""}
        </span>
        <span class="equip-slot-sub">
          ${statText ? `<span class="num">${esc(statText)}</span>` : `<span class="muted">タップして装備を選ぶ</span>`}
          ${badges}
        </span>
        <span class="equip-slot-change">変更 &gt;</span>
      </button>`;
  };

  const fx = curBuild.effects;
  const keyTraits = [
    fx.heavyMitFlat ? `耐爆(強撃軽減) -${Math.round(fx.heavyMitFlat * 100)}%` : "",
    fx.armorBreakBonus ? `通常/物理 装甲削り+${fx.armorBreakBonus}` : "",
    fx.defPen ? `防御貫通 +${Math.round(fx.defPen * 100)}%` : "",
    fx.parryArmorBreak ? `パリィ追加破甲+${fx.parryArmorBreak}` : "",
    fx.breakDmgBonus ? `ブレイク追撃 +${Math.round(fx.breakDmgBonus * 100)}%` : "",
    fx.magicDelay ? `魔法遅延 +${fx.magicDelay}（行動の重さ）` : "",
    fx.dropRateMult ? `ドロップ率 +${Math.round(fx.dropRateMult * 100)}%` : "",
  ].filter(Boolean);

  return `
    <div class="panel equip-status-panel" style="grid-column: 1 / -1;">
      <div class="panel-head">
        <span>ステータス要約</span>
        <span class="num muted">${esc(p.name)} Lv.${p.lv}</span>
      </div>
      <div class="equip-status-strip num">
        <span>HP <strong class="c-hp">${st.maxHp}</strong></span>
        <span>MP <strong class="c-mp">${st.maxMp}</strong></span>
        <span>攻撃 <strong>${st.atk}</strong></span>
        <span>魔力 <strong>${st.mag}</strong></span>
        <span>防御 <strong>${st.def}</strong></span>
        <span>技 <strong>${st.tec}</strong></span>
        <span>素早さ <strong>${st.spd}</strong></span>
        <span>運 <strong>${st.luk}</strong></span>
      </div>
      <div class="equip-key-traits">
        ${keyTraits.length
          ? keyTraits.map((t) => `<span class="tag is-hp">${esc(t)}</span>`).join("")
          : `<span class="muted" style="font-size:12px;">発動中の対策特性なし。鍛冶屋で耐爆・破甲装備を鍛えましょう。</span>`}
      </div>
    </div>

    <div class="panel equip-slots-panel" style="grid-column: 1 / -1;">
      <div class="panel-head">
        <span>現在装備（スロットをタップして変更）</span>
      </div>
      <div class="equip-slot-list">
        ${EQUIP_SLOT_ORDER.map(renderSlotRow).join("")}
      </div>
    </div>

    <div style="grid-column: 1 / -1;">${renderEquipPresets(app, invByUid)}</div>
    ${app.equipSlotModal ? renderEquipSlotModal(app, invByUid, curBuild) : ""}
  `;
}

// スロットタップで開く装備選択モーダル（スマホはボトムシート風）。
// 該当部位の所持武具だけを差分付きで並べ、1タップ換装で自動で閉じる。
function renderEquipSlotModal(app, invByUid, curBuild) {
  const p = app.player;
  const data = app.data;
  const slot = EQUIP_SLOT_ORDER.includes(app.equipSlotModal) ? app.equipSlotModal : "weapon";
  const currentUid = p.equips[slot];
  const currentRes = currentUid ? resolveEquipmentInstance(invByUid[currentUid], data) : null;
  const allCandidates = p.inventory
    .map((inst) => ({ inst, res: resolveEquipmentInstance(inst, data) }))
    .filter(({ inst, res }) => res && (slot === "offhand"
      ? canEquipOffhand(p.mainJobId, res) && inst.uid !== p.equips.weapon
      : res.slot === slot));

  // 武器スロットのみ weaponType フィルタチップ（所持がある種別だけ）
  let typeChips = "";
  let candidates = allCandidates;
  if (slot === "weapon") {
    const counts = {};
    for (const { res } of allCandidates) counts[weaponTypeOf(res)] = (counts[weaponTypeOf(res)] || 0) + 1;
    const visible = WEAPON_TYPES.filter((t) => (counts[t.id] || 0) > 0);
    const filter = visible.some((t) => t.id === app.equipWeaponTypeFilter) ? app.equipWeaponTypeFilter : "all";
    if (filter !== "all") candidates = allCandidates.filter(({ res }) => weaponTypeOf(res) === filter);
    typeChips = `<div class="equip-type-chips" role="group" aria-label="武器種フィルタ">
      <button class="btn is-sm equip-type-chip ${filter === "all" ? "is-primary" : ""}" data-action="set-equip-weapon-type" data-weapon-type="all">すべて(${allCandidates.length})</button>
      ${visible.map((t) => `<button class="btn is-sm equip-type-chip ${filter === t.id ? "is-primary" : ""}" data-action="set-equip-weapon-type" data-weapon-type="${t.id}">${t.label}(${counts[t.id]})</button>`).join("")}
    </div>`;
  }

  const candidateCards = candidates.map(({ inst, res }) => {
    const isEquipped = currentUid === inst.uid;
    const drop = isDropEquip(res);
    const rarity = getEquipRarity(res);
    const rCls = getEquipRarityClasses(res);
    const preview = computePlayerBuild(p, data, { equipsOverride: { ...p.equips, [slot]: inst.uid } });
    const diffHtml = STAT_KEYS.map((k) => {
      const d = preview.stats[k] - curBuild.stats[k];
      if (d === 0) return "";
      return `<span class="${d > 0 ? "c-hp" : "c-danger"}">${STAT_LABELS[k]}${d > 0 ? "+" : ""}${d}</span>`;
    }).filter(Boolean).join("・");
    return `
      <div class="card equip-candidate ${rCls} ${isEquipped ? "is-selected" : ""}">
        <div class="panel-head">
          <span style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            ${renderItemSprite(res.icon, `slot_${res.slot}`, "vs-icon", res.name)}
            ${drop ? `<span class="drop-badge">戦利品</span>` : `<span class="tag rarity-tag-${rarity}">${res.source === "starter" ? "初期" : "鍛造品"}</span>`}
            ${res.slot === "weapon" ? `<span class="tag weapon-type-tag">[${weaponTypeLabel(res)}]</span>` : ""}
            <strong class="${drop ? "equip-name-drop" : `rarity-text-${rarity}`}">${esc(res.name)}${res.plus ? ` +${res.plus}` : ""}</strong>
          </span>
          <span class="num muted">${isEquipped ? "[装備中]" : `${res.sellPrice}G`}</span>
        </div>
        <div class="num" style="font-size:12px;">性能: ${esc(fmtStatsInline(slot === "offhand" && res.slot === "weapon" ? Object.fromEntries(Object.entries(res.stats).map(([k, v]) => [k, Math.round(v * 0.3)])) : res.stats) || "—")}${slot === "offhand" && res.slot === "weapon" ? "（左手30%反映）" : ""}</div>
        ${(res.traits || []).length ? `<div style="margin-top:4px;">${res.traits.map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.label))}</span>`).join("")}</div>` : ""}
        ${!isEquipped ? `<div class="num" style="font-size:11px; margin-top:4px;">差分: ${diffHtml || "ステータス差なし"}</div>` : ""}
        <div class="btn-row" style="margin-top:6px;">
          ${isEquipped
            ? `<button class="btn is-sm" disabled>装備中</button>`
            : `<button class="btn is-sm is-primary" data-action="equip-item" data-uid="${esc(inst.uid)}" data-slot="${slot}">装備する</button>`}
          <button class="btn is-sm" data-action="toggle-lock-item" data-uid="${esc(inst.uid)}">${inst.locked ? "ロック解除" : "ロック"}</button>
          ${!isEquipped && !inst.locked ? `<button class="btn is-sm is-danger" data-action="sell-equip" data-uid="${esc(inst.uid)}">売却(${res.sellPrice}G)</button>` : ""}
        </div>
      </div>`;
  }).join("");

  return `
    <div class="battle-modal-overlay equip-slot-overlay" data-action="close-equip-slot-modal">
      <div class="battle-modal equip-slot-sheet" role="dialog" aria-modal="true" aria-label="${SLOT_LABELS[slot]}を変更">
        <div class="panel-head equip-sheet-head">
          <span>${SLOT_LABELS[slot]}を変更</span>
          <span class="equip-sheet-actions">
            ${currentRes ? `<button class="btn is-sm" data-action="unequip-slot" data-slot="${slot}">外す</button>` : ""}
            <button class="btn is-sm" data-action="close-equip-slot-modal" aria-label="閉じる">×</button>
          </span>
        </div>
        <div class="equip-sheet-current num">現在：${currentRes ? `${esc(currentRes.name)}${currentRes.plus ? ` +${currentRes.plus}` : ""}（${esc(fmtStatsInline(currentRes.stats) || "—")}）` : "未装備"}</div>
        ${typeChips}
        <div class="equip-candidate-list" data-scroll-key="equip-slot-candidates">
          ${candidateCards || `<p class="muted" style="font-size:12px;">この部位の所持装備がありません（鍛冶屋で作成できます）</p>`}
        </div>
      </div>
    </div>`;
}

// 装備マイセット（5枠）：保存・呼出・名前変更・消去をコンパクトに集約する。
// 登録装備名は title（ホバー）と枠内の小表示の両方で確認できる。
function renderEquipPresets(app, invByUid) {
  const p = app.player;
  const data = app.data;
  const presets = normalizeEquipPresets(p.equipPresets);
  const slotKeys = ["weapon", "offhand", "head", "body", "legs", "accessory"];
  const rows = presets
    .map((preset, idx) => {
      const names = slotKeys.map((slot) => {
        const uid = preset.equips[slot];
        if (!uid) return `${SLOT_LABELS[slot]}:空き`;
        const inst = invByUid[uid];
        if (!inst) return `${SLOT_LABELS[slot]}:売却済み`;
        const res = resolveEquipmentInstance(inst, data);
        return `${SLOT_LABELS[slot]}:${res?.name || inst.name || uid}`;
      });
      const summary = preset.saved ? names.join("／") : "未保存";
      return `
      <div class="preset-row" title="${esc(summary)}">
        <span class="tag is-strong num">${idx + 1}</span>
        <input class="input preset-name-input" id="preset-name-${idx}" type="text"
               maxlength="${EQUIP_PRESET_NAME_MAX}" value="${esc(app.presetNameDrafts?.[idx] ?? preset.name)}"
               aria-label="マイセット${idx + 1}の名前" />
        <span class="preset-summary muted" title="${esc(summary)}">${esc(summary)}</span>
        <span class="preset-actions">
          <button class="btn is-sm is-primary" data-action="preset-apply" data-index="${idx}" ${preset.saved ? "" : "disabled"}>呼出</button>
          <button class="btn is-sm" data-action="preset-save" data-index="${idx}">保存</button>
          <button class="btn is-sm" data-action="preset-rename" data-index="${idx}">名前変更</button>
          <button class="btn is-sm is-danger" data-action="preset-clear" data-index="${idx}" ${preset.saved ? "" : "disabled"}>消去</button>
        </span>
      </div>`;
    })
    .join("");
  return `
    <div class="panel preset-panel">
      <div class="panel-head">
        <span>装備マイセット（1〜5）</span>
        <span class="muted" style="font-size:11px;">全身6部位を一括切替。名前は${EQUIP_PRESET_NAME_MAX}文字まで</span>
      </div>
      ${rows}
      ${app.presetMsg ? `<p class="preset-msg" role="status">${esc(app.presetMsg)}</p>` : ""}
    </div>`;
}
