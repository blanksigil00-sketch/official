import {
  SLOT_LABELS,
  STAT_KEYS,
  STAT_LABELS,
  canEquipOffhand,
  computePlayerBuild,
  resolveEquipmentInstance,
  MYSTERY_SIGIL_ID,
  SIGIL_MAX_OWNED,
  SIGIL_RARITIES,
  SIGIL_RARITY_LABELS,
  SIGIL_SLOTS,
  getSigilCatalog,
  isSigilSlotUnlocked,
  resolveSigilInstance,
  sigilIconPath,
  sigilRarityRank,
} from "../growth.js";
import { EQUIP_PRESET_NAME_MAX, getPouchCapacity, normalizeEquipPresets, sigilEquippedSlot } from "../state.js";
import { renderMaterialsView, renderPouchBoxView } from "./townView.js";
import { WEAPON_TYPES, esc, fmtStatsInline, getEquipRarity, getEquipRarityClasses, isDropEquip, cleanTraitText, compareEquipRarity, rarityLabel, weaponTypeLabel, weaponTypeOf } from "./common.js";
import { renderItemSprite, renderVisualSlot } from "./svgAssets.js";

// 装備画面：[武具・マイセット]／[刻印石]／[再刻印] の3サブ切替（v1.2第2段階）。
// ポーチ・素材はアイテムボックスタブ（renderItemBoxView）へ移動した。
export function renderBuildView(app) {
  const sub = ["gear", "sigil", "reforge"].includes(app.equipSubTab) ? app.equipSubTab : "gear";
  const p = app.player;
  const seg = `
    <div class="seg-bar seg-bar-equip-sub">
      <button class="seg-btn ${sub === "gear" ? "is-active" : ""}" data-action="set-equip-sub" data-sub="gear">武具・マイセット</button>
      <button class="seg-btn ${sub === "sigil" ? "is-active" : ""}" data-action="set-equip-sub" data-sub="sigil">刻印石 <span class="num">${(p.sigils || []).length}/${SIGIL_MAX_OWNED}</span></button>
      <button class="seg-btn ${sub === "reforge" ? "is-active" : ""}" data-action="set-equip-sub" data-sub="reforge">再刻印</button>
    </div>`;
  if (sub === "sigil") {
    const msgHtml = app.sigilMsg ? `<p class="item-msg" role="status">${esc(app.sigilMsg)}</p>` : "";
    return `<div style="grid-column: 1 / -1;">${seg}${msgHtml}</div>${renderSigilView(app)}`;
  }
  if (sub === "reforge") {
    const msgHtml = app.sigilMsg ? `<p class="item-msg" role="status">${esc(app.sigilMsg)}</p>` : "";
    return `<div style="grid-column: 1 / -1;">${seg}${msgHtml}</div>${renderReforgeView(app)}`;
  }
  return `<div style="grid-column: 1 / -1;">${seg}</div>${renderPaperdollSubView(app)}`;
}
export const renderEquipView = renderBuildView;

// アイテムボックスタブ：[ポーチ]／[素材]（v1.2第2段階で装備タブから移動）。
export function renderItemBoxView(app) {
  const sub = ["pouch", "materials"].includes(app.itemBoxSubTab) ? app.itemBoxSubTab : "pouch";
  const p = app.player;
  const seg = `
    <div class="seg-bar seg-bar-equip-sub">
      <button class="seg-btn ${sub === "pouch" ? "is-active" : ""}" data-action="set-itembox-sub" data-sub="pouch">ポーチ <span class="num">${(p.pouch || []).length}/${getPouchCapacity(p)}</span></button>
      <button class="seg-btn ${sub === "materials" ? "is-active" : ""}" data-action="set-itembox-sub" data-sub="materials">素材</button>
    </div>`;
  if (sub === "materials") {
    return `<div style="grid-column: 1 / -1;">${seg}</div>${renderMaterialsView(app)}`;
  }
  const msgHtml = app.itemMsg ? `<p class="item-msg" role="status">${esc(app.itemMsg)}</p>` : "";
  return `<div style="grid-column: 1 / -1;">${seg}${msgHtml}</div>${renderPouchBoxView(app)}`;
}

// --- 刻印石（v1.2第2段階） ---
function sigilKindLabel(kind) {
  return kind === "passive" ? "パッシブ" : kind === "active" ? "アクティブ" : "未鑑定";
}

// SPで習得済みの技／常在ノードの刻印ID集合（重複警告用）。
export function learnedSigilIds(app) {
  const p = app.player;
  const ids = new Set();
  for (const lineId of [p.mainJobId, ...(p.subLineIds || [])]) {
    const line = app.data.byId.skillLines[lineId];
    if (!line) continue;
    const spent = Math.max(0, Math.floor(Number(p.lineSp?.[lineId])) || 0);
    for (const node of line.nodes) {
      if (spent < node.reqSp) continue;
      if ((node.kind === "active" || node.kind === "trigger") && node.skillId) ids.add(node.skillId);
      if (node.kind === "passive" && node.sigilId) ids.add(node.sigilId);
    }
  }
  return ids;
}

function sigilShapeSvg(kind, locked) {
  // 空きスロットは同形の点線（アクティブ=縦長六角形・橙、パッシブ=八角形・黄緑、未解放=灰色）。
  const stroke = locked ? "#8a8f98" : kind === "passive" ? "#a3c14a" : "#e08a3c";
  const points = kind === "passive"
    ? "30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30"
    : "50,3 88,25 88,75 50,97 12,75 12,25";
  return `<svg class="sigil-slot-shape" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${points}" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="7 6"/></svg>`;
}

export function sigilDetailHtml(app, inst, learned) {
  if (!inst) return `<span class="muted">刻印石を選ぶと詳細が出ます。</span>`;
  const res = resolveSigilInstance(inst, app.data);
  const equippedSlot = sigilEquippedSlot(app.player, inst.uid);
  const slotLabel = SIGIL_SLOTS.find((s) => s.id === equippedSlot)?.label;
  const isLearned = learned.has(inst.sigilId);
  const shownRarity = inst.identified ? (res.rarity || "uncommon") : null;
  const costText = res.kind === "active" && inst.identified
    ? `<span class="equip-detail-line num">消費MP：${res.mpCost ?? 0}${res.cooldownTurns ? `／再使用まで${res.cooldownTurns}手番` : ""}（元スキル準拠）</span>`
    : "";
  return `
    <span class="equip-detail-head">
      <img class="sigil-detail-icon" src="${sigilIconPath(res.kind, res.rarity, inst.identified)}" alt="" loading="lazy" onerror="this.remove()">
      <span class="equip-detail-title">
        <span class="equip-detail-name ${shownRarity ? `sigil-rarity-text-${shownRarity}` : ""}">${esc(res.name)}</span>
        <span class="equip-detail-meta">
          <span class="tag ${shownRarity ? `sigil-rarity-tag-${shownRarity}` : ""}">${esc(shownRarity ? SIGIL_RARITY_LABELS[shownRarity] : "未鑑定")}</span>
          <span class="tag">${inst.identified ? sigilKindLabel(res.kind) : "種類不明"}</span>
          ${res.lineName ? `<span class="tag">${esc(res.lineName)}${res.reqSp != null ? ` ${res.reqSp}pt` : ""}</span>` : ""}
          ${equippedSlot ? `<span class="tag is-strong">${esc(slotLabel)}枠に装備中</span>` : ""}
          ${inst.locked ? `<span class="tag">ロック中</span>` : ""}
          ${isLearned ? `<span class="tag is-warn">習得済み（効果は重ならない）</span>` : ""}
        </span>
      </span>
    </span>
    <span class="equip-detail-line">${esc(res.description)}</span>
    ${res.partnerNote ? `<span class="equip-detail-line c-warn">${esc(res.partnerNote)}</span>` : ""}
    ${costText}
    ${isLearned ? `<span class="equip-detail-line muted">すでにSPで習得しているため、この刻印を付けても効果は重なりません。別の刻印を付けるのがおすすめです。</span>` : ""}`;
}

function renderSigilView(app) {
  const p = app.player;
  const learned = learnedSigilIds(app);
  const byUid = new Map((p.sigils || []).map((it) => [it.uid, it]));
  const selectedSlotId = SIGIL_SLOTS.some((s) => s.id === app.sigilSelectedSlot) ? app.sigilSelectedSlot : "passive1";
  const selectedSlot = SIGIL_SLOTS.find((s) => s.id === selectedSlotId);

  const slotButtons = SIGIL_SLOTS.map((slot) => {
    const unlocked = isSigilSlotUnlocked(p, slot.id);
    const inst = byUid.get(p.sigilEquips?.[slot.id]);
    const res = inst ? resolveSigilInstance(inst, app.data) : null;
    const label = !unlocked
      ? `${slot.label}枠（Lv.${slot.unlockLv}で解放）${res ? `：${res.name}` : ""}`
      : `${slot.label}枠：${res ? res.name : "空き"}`;
    return `
      <button type="button" class="sigil-slot ${unlocked ? "" : "is-locked"} ${selectedSlotId === slot.id ? "is-selected" : ""}"
        data-action="select-sigil-slot" data-slot="${slot.id}" aria-pressed="${selectedSlotId === slot.id}" aria-label="${esc(label)}">
        <span class="sigil-slot-frame">
          ${res
            ? `<img class="sigil-slot-icon ${unlocked ? "" : "is-dim"}" src="${sigilIconPath(res.kind, res.rarity, inst.identified)}" alt="" loading="lazy" onerror="this.remove()">`
            : sigilShapeSvg(slot.kind, !unlocked)}
          ${unlocked ? "" : `<span class="sigil-slot-key" aria-hidden="true">鍵</span>`}
        </span>
        <span class="sigil-slot-label">${slot.label}</span>
        <span class="sigil-slot-name">${res ? esc(res.name) : unlocked ? "空き" : `Lv.${slot.unlockLv}で解放`}</span>
      </button>`;
  }).join("");

  const slotInst = byUid.get(p.sigilEquips?.[selectedSlotId]);
  const slotUnlocked = isSigilSlotUnlocked(p, selectedSlotId);
  const slotDetail = `
    <div class="equip-detail" aria-live="polite">
      <strong>${selectedSlot.label}枠</strong>
      <span class="muted num">（${sigilKindLabel(selectedSlot.kind)}／Lv.${selectedSlot.unlockLv}解放${slotUnlocked ? "済み" : ""}）</span>
      ${slotInst ? sigilDetailHtml(app, slotInst, learned) : `<span class="equip-detail-line muted">${slotUnlocked ? "空きスロット。下の一覧から刻印石を選んで装備できます。" : `Lv.${selectedSlot.unlockLv}になると解放されます。`}</span>`}
      ${slotInst && slotUnlocked ? `<div class="btn-row equip-detail-actions"><button class="btn is-sm" data-action="unequip-sigil" data-slot="${selectedSlotId}">この枠から外す</button></div>` : ""}
    </div>`;

  const kindFilter = ["all", "active", "passive"].includes(app.sigilKindFilter) ? app.sigilKindFilter : "all";
  const rarityFilter = ["all", ...SIGIL_RARITIES, "mystery"].includes(app.sigilRarityFilter) ? app.sigilRarityFilter : "all";
  const resolved = (p.sigils || []).map((inst) => ({ inst, res: resolveSigilInstance(inst, app.data) }));
  const filtered = resolved
    .filter(({ inst, res }) => {
      // 未鑑定は中身を伏せるため、種類・レア帯の絞り込みには掛からない。
      if (kindFilter !== "all" && (!inst.identified || inst.kind !== kindFilter)) return false;
      if (rarityFilter !== "all" && (!inst.identified || (res?.rarity || inst.rarity) !== rarityFilter)) return false;
      return true;
    })
    .sort((a, b) =>
      (b.inst.identified ? sigilRarityRank(b.res?.rarity || b.inst.rarity) : -1) -
      (a.inst.identified ? sigilRarityRank(a.res?.rarity || a.inst.rarity) : -1) ||
      String(a.res?.name || "").localeCompare(String(b.res?.name || ""), "ja") ||
      (a.inst.obtainedAt || 0) - (b.inst.obtainedAt || 0));

  const selected = filtered.find(({ inst }) => inst.uid === app.sigilSelectedUid)
    || resolved.find(({ inst }) => inst.uid === app.sigilSelectedUid)
    || filtered[0] || null;

  const cells = filtered.map(({ inst, res }) => {
    const equipped = Boolean(sigilEquippedSlot(p, inst.uid));
    const isSelected = selected?.inst.uid === inst.uid;
    const name = res?.name || "不明な刻印石";
    return `
      <button type="button" class="equip-grid-cell sigil-grid-cell ${inst.identified ? `sigil-rarity-${res?.rarity || inst.rarity || "uncommon"}` : ""} ${equipped ? "is-equipped" : ""} ${isSelected ? "is-selected" : ""}"
        data-action="select-sigil" data-uid="${esc(inst.uid)}" aria-pressed="${isSelected}"
        aria-label="${inst.identified ? `${esc(name)}（${esc(SIGIL_RARITY_LABELS[res?.rarity] || "")}・${sigilKindLabel(inst.kind)}）` : "未鑑定のルーン石"}${equipped ? "（装備中）" : ""}">
        <img class="sigil-grid-icon" src="${sigilIconPath(inst.kind, res?.rarity || inst.rarity, inst.identified)}" alt="" loading="lazy" onerror="this.remove()">
        ${inst.locked ? `<span class="equip-grid-lock">錠</span>` : ""}
        ${equipped ? `<span class="equip-grid-badge" aria-hidden="true">装</span>` : ""}
        ${inst.identified && learned.has(inst.sigilId) ? `<span class="sigil-learned-badge" aria-hidden="true">習</span>` : ""}
      </button>`;
  }).join("");

  const kindChips = [["all", "すべて"], ["active", "アクティブ"], ["passive", "パッシブ"]]
    .map(([v, l]) => `<button class="btn is-sm equip-type-chip ${kindFilter === v ? "is-primary" : ""}" data-action="set-sigil-kind-filter" data-filter="${v}" aria-pressed="${kindFilter === v}">${l}</button>`).join("");
  const rarityChips = [["all", "全レア帯"], ...SIGIL_RARITIES.map((r) => [r, SIGIL_RARITY_LABELS[r]]), ["mystery", "謎"]]
    .map(([v, l]) => `<button class="btn is-sm equip-type-chip ${rarityFilter === v ? "is-primary" : ""}" data-action="set-sigil-rarity-filter" data-filter="${v}" aria-pressed="${rarityFilter === v}">${l}</button>`).join("");

  let detailActions = "";
  if (selected) {
    const inst = selected.inst;
    const equippedSlot = sigilEquippedSlot(p, inst.uid);
    const equipButtons = SIGIL_SLOTS
      .filter((slot) => slot.kind === inst.kind)
      .map((slot) => {
        const unlocked = isSigilSlotUnlocked(p, slot.id);
        const isHere = equippedSlot === slot.id;
        const disabled = !unlocked || isHere || !inst.identified || Boolean(equippedSlot && !isHere) ||
          (inst.sigilId === MYSTERY_SIGIL_ID && slot.id !== "passive1");
        const suffix = isHere ? "（装備中）" : !unlocked ? `（Lv.${slot.unlockLv}）` : "";
        return `<button class="btn is-sm ${slot.id === selectedSlotId && !disabled ? "is-primary" : ""}" data-action="equip-sigil" data-slot="${slot.id}" data-uid="${esc(inst.uid)}" ${disabled ? "disabled" : ""}>${slot.label}枠へ${suffix}</button>`;
      }).join("");
    detailActions = `
      <div class="btn-row equip-detail-actions">
        ${equipButtons}
        <button class="btn is-sm" data-action="toggle-sigil-lock" data-uid="${esc(inst.uid)}" ${inst.sigilId === MYSTERY_SIGIL_ID ? "disabled" : ""}>${inst.locked ? "ロック解除" : "ロック"}</button>
      </div>
      ${equippedSlot ? `<span class="equip-detail-line muted">付け替えるときは、先に装備中の枠から外してください。</span>` : ""}`;
  }

  return `
    <div class="panel sigil-panel" style="grid-column: 1 / -1;">
      <div class="panel-head">
        <span>刻印枠（5枠：アクティブ3・パッシブ2）</span>
        <span class="num muted">Lv.${p.lv}／所持 ${(p.sigils || []).length}/${SIGIL_MAX_OWNED}</span>
      </div>
      <p class="muted sigil-note">枠はLv.100／200／300／400／500で順に解放されます。謎の刻印（HP・MP+20%）はラスボス『アスモダイ』を初めて倒すと手に入り、最初のパッシブ枠専用です。Lv.100で効果が有効になります。アクティブ刻印は借りた技を戦闘で使え、パッシブ刻印は常在効果が付きます。習得済みの技・常在と重なる刻印は効果が重なりません。</p>
      <div class="sigil-slots" role="group" aria-label="刻印枠">${slotButtons}</div>
      ${slotDetail}
    </div>
    <div class="panel sigil-panel" style="grid-column: 1 / -1;">
      <div class="panel-head">
        <span>所持刻印石（レア帯順）</span>
        <span class="num muted">表示 ${filtered.length}個</span>
      </div>
      <div class="equip-type-chips" role="group" aria-label="種類の絞り込み">${kindChips}</div>
      <div class="equip-type-chips" role="group" aria-label="レア帯の絞り込み">${rarityChips}</div>
      <div class="equip-grid sigil-grid" data-scroll-key="sigil-grid" role="group" aria-label="所持刻印石">${cells}</div>
      ${filtered.length ? "" : `<p class="muted equip-grid-empty">条件に合う刻印石がありません。</p>`}
      <div class="equip-detail" aria-live="polite">
        ${selected ? sigilDetailHtml(app, selected.inst, learned) : `<span class="muted">刻印石がありません。</span>`}
        ${detailActions}
      </div>
    </div>`;
}

// 再刻印（v1.2第4段階で実行処理を実装）。
function renderReforgeView(app) {
  const p = app.player;
  const learned = learnedSigilIds(app);
  const selectedUids = Array.isArray(app.reforgeSelectedUids) ? app.reforgeSelectedUids : [];
  const candidates = (p.sigils || [])
    .filter((inst) => inst.identified && !inst.locked && inst.sigilId !== MYSTERY_SIGIL_ID && !sigilEquippedSlot(p, inst.uid))
    .map((inst) => ({ inst, res: resolveSigilInstance(inst, app.data) }))
    .sort((a, b) => sigilRarityRank(a.res?.rarity) - sigilRarityRank(b.res?.rarity) ||
      String(a.res?.name || "").localeCompare(String(b.res?.name || ""), "ja"));
  const validSelected = selectedUids.filter((uid) => candidates.some(({ inst }) => inst.uid === uid)).slice(0, 5);
  const cells = candidates.map(({ inst, res }) => {
    const isSelected = validSelected.includes(inst.uid);
    return `
      <button type="button" class="equip-grid-cell sigil-grid-cell sigil-rarity-${res?.rarity || "uncommon"} ${isSelected ? "is-selected" : ""}"
        data-action="toggle-reforge-sigil" data-uid="${esc(inst.uid)}" aria-pressed="${isSelected}"
        aria-label="${esc(res?.name || "")}を再刻印の材料に${isSelected ? "選択中" : "選ぶ"}">
        <img class="sigil-grid-icon" src="${sigilIconPath(inst.kind, res?.rarity || inst.rarity, inst.identified)}" alt="" loading="lazy" onerror="this.remove()">
        ${learned.has(inst.sigilId) ? `<span class="sigil-learned-badge" aria-hidden="true">習</span>` : ""}
      </button>`;
  }).join("");
  const selectedNames = validSelected.map((uid) => {
    const inst = (p.sigils || []).find((it) => it.uid === uid);
    return inst ? resolveSigilInstance(inst, app.data)?.name : null;
  }).filter(Boolean);
  const canReforge = validSelected.length === 5 && p.gold >= 50000;
  const resultInst = (p.sigils || []).find((it) => it.uid === app.reforgeResultUid);
  return `
    <div class="panel sigil-panel" style="grid-column: 1 / -1;">
      <div class="panel-head">
        <span>再刻印</span>
        <span class="num muted">材料 ${validSelected.length}/5個・費用 50,000G（所持 ${p.gold.toLocaleString("ja-JP")}G）</span>
      </div>
      <p class="muted sigil-note">不要な刻印石5個＋50,000Gで、新しい刻印石1個を作り直します。新しい石のレア帯はアンコモン60%／レア30%／エピック8%／ミシック2%で抽選され、鑑定済みで手に入ります（特級は自動ロック）。ロック中・装備中・未鑑定・謎の刻印は材料にできません。材料は戻りません。</p>
      <div class="equip-grid sigil-grid" data-scroll-key="reforge-grid" role="group" aria-label="再刻印の材料候補">${cells}</div>
      ${candidates.length ? "" : `<p class="muted equip-grid-empty">材料にできる刻印石がありません（ロック中・装備中は除きます）。</p>`}
      <div class="equip-detail" aria-live="polite">
        <span class="equip-detail-line">選択中：${selectedNames.length ? esc(selectedNames.join("／")) : "なし"}</span>
        ${validSelected.length === 5 && p.gold < 50000 ? `<span class="equip-detail-line c-danger">金が足りません（50,000G必要）。</span>` : ""}
        <div class="btn-row equip-detail-actions">
          <button class="btn is-sm is-primary" data-action="execute-reforge" ${canReforge ? "" : "disabled"}>再刻印する（材料5個＋50,000G）</button>
          <button class="btn is-sm" data-action="clear-reforge-selection" ${validSelected.length ? "" : "disabled"}>選択を解除</button>
        </div>
      </div>
      ${resultInst ? `
      <div class="equip-detail sigil-reforge-result sigil-rarity-${resultInst.rarity} ${resultInst.rarity === "mythic" ? "is-mythic" : ""}" aria-live="polite">
        <span class="equip-detail-line" style="font-weight:700;">再刻印の結果</span>
        ${sigilDetailHtml(app, resultInst, learned)}
        <div class="btn-row equip-detail-actions">
          <button class="btn is-sm" data-action="toggle-sigil-lock" data-uid="${esc(resultInst.uid)}">${resultInst.locked ? "ロック解除" : "ロックする"}</button>
          <button class="btn is-sm" data-action="set-equip-sub" data-sub="sigil">刻印石タブで装備する</button>
        </div>
      </div>` : ""}
    </div>`;
}

// [武具・マイセット]：ステータス要約 → ペーパードール＋装備グリッド → マイセット。
// スロット選択で右（スマホは下）に該当部位の所持装備を5列グリッドで出す。
// 詳細はホバー／フォーカス中のツールチップと、タップ選択時の詳細欄の両方で見せる。
const EQUIP_SLOT_ORDER = ["weapon", "offhand", "head", "body", "legs", "accessory"];
// 承認済みペーパードール画像（1024x1280）内の各スロット枠の位置（%）。
const PAPERDOLL_SLOT_POS = {
  head:      { left: 40.8, top: 9.3,  width: 18.4, height: 15.0 },
  accessory: { left: 64.7, top: 25.3, width: 18.3, height: 15.0 },
  weapon:    { left: 16.9, top: 42.0, width: 18.4, height: 15.1 },
  body:      { left: 40.8, top: 42.0, width: 18.4, height: 15.1 },
  offhand:   { left: 64.7, top: 42.0, width: 18.3, height: 15.1 },
  legs:      { left: 40.8, top: 66.5, width: 18.3, height: 15.1 },
};

// オフハンド枠そのものが使えるか。指輪・腕輪は全職共通のため通常は常に使えるが、
// 将来の職・条件追加に備え、装備定義に対する既存の可否判定で決める。
function isOffhandSlotUsable(app) {
  if (app.player.equips?.offhand) return true;
  return (app.data.equipments || []).some((eq) => canEquipOffhand(app.player.mainJobId, eq));
}

function shownEquipStats(slot, res) {
  if (!res) return null;
  if (slot === "offhand" && res.slot === "weapon") {
    return Object.fromEntries(Object.entries(res.stats || {}).map(([k, v]) => [k, Math.round(v * 0.3)]));
  }
  return res.stats;
}

// 装備詳細（名前・性能・特性・現在装備との差分）。ホバー表示と詳細欄で共用する。
function equipDetailHtml(app, slot, inst, res, curBuild, opts = {}) {
  const p = app.player;
  const data = app.data;
  if (!res) {
    return `<span class="equip-detail-name muted">${SLOT_LABELS[slot]}：未装備</span>
      <span class="equip-detail-line muted">スロットを選ぶと、持っている${SLOT_LABELS[slot]}が一覧に出ます。</span>`;
  }
  const isEquipped = p.equips[slot] === inst.uid;
  const drop = isDropEquip(res);
  const rarity = getEquipRarity(res);
  const preview = computePlayerBuild(p, data, { equipsOverride: { ...p.equips, [slot]: inst.uid } });
  const diffHtml = STAT_KEYS.map((k) => {
    const d = preview.stats[k] - curBuild.stats[k];
    if (d === 0) return "";
    return `<span class="${d > 0 ? "c-hp" : "c-danger"}">${STAT_LABELS[k]}${d > 0 ? "+" : ""}${d}</span>`;
  }).filter(Boolean).join("・");
  const statText = fmtStatsInline(shownEquipStats(slot, res)) || "—";
  // 詳細欄の下部比較（v1.1.12）。ホバー表示には出さず、詳細欄だけに置く。
  let compareHtml = "";
  if (opts.compare && !isEquipped) {
    const curRes = opts.currentRes || null;
    const rows = STAT_KEYS.map((k) => {
      const cur = curBuild.stats[k];
      const next = preview.stats[k];
      const d = next - cur;
      const dCls = d > 0 ? "c-hp" : d < 0 ? "c-danger" : "muted";
      const dText = d === 0 ? "±0" : `${d > 0 ? "+" : ""}${d}`;
      return `<tr><th scope="row">${STAT_LABELS[k]}</th><td class="num">${cur}</td><td class="num" aria-hidden="true">→</td><td class="num">${next}</td><td class="num ${dCls}">${dText}</td></tr>`;
    }).join("");
    const curTraits = (curRes?.traits || []).map((t) => cleanTraitText(t.label));
    const selTraits = (res.traits || []).map((t) => cleanTraitText(t.label));
    const traitList = (list, other, mark, cls) => list.length
      ? list.map((t) => `<span class="tag ${other.includes(t) ? "" : cls}">${other.includes(t) ? "" : mark}${esc(t)}</span>`).join("")
      : `<span class="muted">特性なし</span>`;
    compareHtml = `
    <span class="equip-compare">
      <span class="equip-compare-head">
        <span>現在：${curRes ? `${esc(curRes.name)}${curRes.plus ? ` +${curRes.plus}` : ""}` : "未装備"}</span>
        <span aria-hidden="true">→</span>
        <span>選択中：${esc(res.name)}${res.plus ? ` +${res.plus}` : ""}</span>
      </span>
      <table class="equip-compare-table">
        <thead><tr><th scope="col">能力</th><th scope="col">現在</th><th scope="col"><span class="sr-only">変化</span></th><th scope="col">装備後</th><th scope="col">増減</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <span class="equip-compare-traits">
        <span class="equip-compare-trait-row"><span class="equip-compare-trait-label">現在の特性</span>${traitList(curTraits, selTraits, "−", "is-danger")}</span>
        <span class="equip-compare-trait-row"><span class="equip-compare-trait-label">選択中の特性</span>${traitList(selTraits, curTraits, "＋", "is-hp")}</span>
      </span>
    </span>`;
  }
  return `
    <span class="equip-detail-head">
      ${renderItemSprite(res.icon, `slot_${res.slot}`, "vs-icon equip-detail-icon", res.name)}
      <span class="equip-detail-title">
        <span class="equip-detail-name ${drop ? "equip-name-drop" : `rarity-text-${rarity}`}">${esc(res.name)}${res.plus ? ` +${res.plus}` : ""}</span>
        <span class="equip-detail-meta">
          ${drop ? `<span class="drop-badge">戦利品</span>` : `<span class="tag rarity-tag-${rarity}">${res.source === "starter" ? "初期" : `階位${res.tier}`}</span>`}
          ${res.slot === "weapon" ? `<span class="tag weapon-type-tag">[${weaponTypeLabel(res)}]</span>` : ""}
          ${isEquipped ? `<span class="tag is-strong">装備中</span>` : ""}
          ${inst.locked ? `<span class="tag">ロック中</span>` : ""}
          ${opts.count > 1 ? `<span class="tag num">所持 ${opts.count}</span>` : ""}
        </span>
      </span>
    </span>
    <span class="equip-detail-line num">性能：${esc(statText)}${slot === "offhand" && res.slot === "weapon" ? "（左手30%反映）" : ""}</span>
    ${(res.traits || []).length ? `<span class="equip-detail-traits">${res.traits.map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.label))}</span>`).join("")}</span>` : ""}
    <span class="equip-detail-line num">${isEquipped ? "現在装備中" : `現在装備との差分：${diffHtml || "ステータス差なし"}`}</span>
    ${compareHtml}
    ${res.flavor ? `<span class="equip-detail-flavor">「${esc(res.flavor)}」</span>` : ""}`;
}

function candidatesForSlot(app, slot) {
  const p = app.player;
  const data = app.data;
  const list = p.inventory
    .map((inst) => ({ inst, res: resolveEquipmentInstance(inst, data) }))
    .filter(({ inst, res }) => res && (slot === "offhand"
      ? canEquipOffhand(p.mainJobId, res) && inst.uid !== p.equips.weapon
      : res.slot === slot));
  // 装備中を左上へ（Eバッジ位置は固定）。残りは既定で階位の高い順、
  // レア度順ソート（v1.1.14）選択時はレア度→階位→強化値→名前順。
  const sortMode = ["rarity-desc", "rarity-asc"].includes(app.equipSort) ? app.equipSort : "standard";
  list.sort((a, b) => {
    const ea = p.equips[slot] === a.inst.uid ? 0 : 1;
    const eb = p.equips[slot] === b.inst.uid ? 0 : 1;
    if (ea !== eb) return ea - eb;
    if (sortMode !== "standard") return compareEquipRarity(a.res, b.res, sortMode === "rarity-desc" ? 1 : -1);
    if ((b.res.tier || 0) !== (a.res.tier || 0)) return (b.res.tier || 0) - (a.res.tier || 0);
    if ((b.res.plus || 0) !== (a.res.plus || 0)) return (b.res.plus || 0) - (a.res.plus || 0);
    return String(a.res.name).localeCompare(String(b.res.name), "ja");
  });
  // 同じ装備（強化値・追加性能・ロック状態まで同じ）は1枠にまとめ、所持数を出す。
  const groups = [];
  const byKey = new Map();
  for (const item of list) {
    const key = [item.inst.baseId, item.res.plus || 0, item.inst.locked ? 1 : 0,
      JSON.stringify(item.inst.bonusStats || {})].join("|");
    const found = byKey.get(key);
    if (found) {
      found.count += 1;
      // 装備中の個体を代表にする（Eバッジと詳細を実物に合わせる）。
      if (p.equips[slot] === item.inst.uid) { found.inst = item.inst; found.res = item.res; }
    } else {
      const group = { ...item, count: 1 };
      byKey.set(key, group);
      groups.push(group);
    }
  }
  return groups;
}

function renderPaperdollSubView(app) {
  const p = app.player;
  const data = app.data;
  const invByUid = Object.fromEntries(p.inventory.map((it) => [it.uid, it]));
  const curBuild = computePlayerBuild(p, data);
  const st = curBuild.stats;
  const offhandUsable = isOffhandSlotUsable(app);
  let slot = EQUIP_SLOT_ORDER.includes(app.equipSelectedSlot) ? app.equipSelectedSlot : "weapon";
  if (slot === "offhand" && !offhandUsable) slot = "weapon";

  const renderDollSlot = (slotKey) => {
    const uid = p.equips[slotKey];
    const inst = uid ? invByUid[uid] : null;
    const res = inst ? resolveEquipmentInstance(inst, data) : null;
    const pos = PAPERDOLL_SLOT_POS[slotKey];
    const disabled = slotKey === "offhand" && !offhandUsable;
    const label = disabled
      ? `${SLOT_LABELS[slotKey]}（この職では使用不可）`
      : `${SLOT_LABELS[slotKey]}：${res ? res.name : "未装備"}。選ぶと一覧が出ます`;
    return `
      <button type="button"
        class="paperdoll-slot ${res ? "is-filled" : "is-empty"} ${slot === slotKey ? "is-selected" : ""} ${disabled ? "is-disabled" : ""}"
        style="left:${pos.left}%;top:${pos.top}%;width:${pos.width}%;height:${pos.height}%;"
        data-action="open-equip-slot" data-slot="${slotKey}" data-equip-tip
        aria-pressed="${slot === slotKey}" aria-label="${esc(label)}" ${disabled ? "disabled" : ""}>
        ${res
          ? renderItemSprite(res.icon, `slot_${slotKey}`, "paperdoll-slot-icon", res.name)
          : renderItemSprite(null, `slot_${slotKey}`, "paperdoll-slot-icon is-ghost", "")}
        <span class="paperdoll-slot-label">${SLOT_LABELS[slotKey]}</span>
        ${res?.plus ? `<span class="paperdoll-slot-plus num">+${res.plus}</span>` : ""}
        ${disabled ? `<span class="paperdoll-slot-slash" aria-hidden="true"></span>` : ""}
        <span class="equip-tip-source" hidden>${equipDetailHtml(app, slotKey, inst, res, curBuild)}</span>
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

    <div class="panel equip-doll-panel" style="grid-column: 1 / -1;">
      <div class="panel-head">
        <span>装備（スロットを選ぶと一覧が出ます）</span>
        <span class="num muted">${SLOT_LABELS[slot]}</span>
      </div>
      <div class="equip-doll-layout">
        <div class="paperdoll" role="group" aria-label="装備スロット">
          <img class="paperdoll-img" src="assets/ui/equipment_paperdoll.webp" alt="" loading="lazy" onerror="this.remove()">
          ${EQUIP_SLOT_ORDER.map(renderDollSlot).join("")}
        </div>
        ${renderEquipGrid(app, slot, invByUid, curBuild)}
      </div>
    </div>

    <div style="grid-column: 1 / -1;">${renderEquipPresets(app, invByUid)}</div>
    <div id="equip-hover-tip" class="equip-hover-tip" role="tooltip" hidden></div>
  `;
}

// 選択中スロットの装備一覧（5列グリッド）＋選択中装備の詳細・操作。
function renderEquipGrid(app, slot, invByUid, curBuild) {
  const p = app.player;
  const currentUid = p.equips[slot];
  const currentInst = currentUid ? invByUid[currentUid] : null;
  const currentRes = currentInst ? resolveEquipmentInstance(currentInst, app.data) : null;
  const allGroups = candidatesForSlot(app, slot);
  const totalCount = allGroups.reduce((sum, g) => sum + g.count, 0);

  let typeChips = "";
  let groups = allGroups;
  if (slot === "weapon") {
    const counts = {};
    for (const { res, count } of allGroups) counts[weaponTypeOf(res)] = (counts[weaponTypeOf(res)] || 0) + count;
    const visible = WEAPON_TYPES.filter((t) => (counts[t.id] || 0) > 0);
    const filter = visible.some((t) => t.id === app.equipWeaponTypeFilter) ? app.equipWeaponTypeFilter : "all";
    if (filter !== "all") groups = allGroups.filter(({ res }) => weaponTypeOf(res) === filter);
    typeChips = `<div class="equip-type-chips" role="group" aria-label="武器種フィルタ">
      <button class="btn is-sm equip-type-chip ${filter === "all" ? "is-primary" : ""}" data-action="set-equip-weapon-type" data-weapon-type="all">すべて(${totalCount})</button>
      ${visible.map((t) => `<button class="btn is-sm equip-type-chip ${filter === t.id ? "is-primary" : ""}" data-action="set-equip-weapon-type" data-weapon-type="${t.id}">${t.label}(${counts[t.id]})</button>`).join("")}
    </div>`;
  }

  const selected = groups.find(({ inst }) => inst.uid === app.equipSelectedUid)
    || groups.find(({ inst }) => inst.uid === currentUid)
    || groups[0]
    || null;

  const cells = groups.map(({ inst, res, count }) => {
    const isEquipped = currentUid === inst.uid;
    const isSelected = selected?.inst.uid === inst.uid;
    const rCls = getEquipRarityClasses(res);
    return `
      <button type="button" class="equip-grid-cell ${rCls} ${isEquipped ? "is-equipped" : ""} ${isSelected ? "is-selected" : ""}"
        data-action="select-equip-candidate" data-uid="${esc(inst.uid)}" data-slot="${slot}" data-equip-tip
        aria-pressed="${isSelected}" aria-label="${esc(res.name)}${res.plus ? ` +${res.plus}` : ""}${isEquipped ? "（装備中）" : ""}。選ぶと詳細が出ます">
        ${renderItemSprite(res.icon, `slot_${res.slot}`, "equip-grid-icon", res.name)}
        ${count > 1 ? `<span class="equip-grid-count num">×${count}</span>` : ""}
        ${res.plus ? `<span class="equip-grid-plus num">+${res.plus}</span>` : ""}
        ${inst.locked ? `<span class="equip-grid-lock">錠</span>` : ""}
        ${isEquipped ? `<span class="equip-grid-badge" aria-hidden="true">E</span>` : ""}
        <span class="equip-tip-source" hidden>${equipDetailHtml(app, slot, inst, res, curBuild, { count })}</span>
      </button>`;
  }).join("");
  // 空セルで埋めず、行数は所持数に合わせる（v1.1.06）。

  const detailActions = selected ? `
    <div class="btn-row equip-detail-actions">
      ${currentUid === selected.inst.uid
        ? `<button class="btn is-sm" disabled>装備中</button>
           <button class="btn is-sm" data-action="unequip-slot" data-slot="${slot}">外す</button>`
        : `<button class="btn is-sm is-primary" data-action="equip-item" data-uid="${esc(selected.inst.uid)}" data-slot="${slot}">装備する</button>`}
      <button class="btn is-sm" data-action="toggle-lock-item" data-uid="${esc(selected.inst.uid)}">${selected.inst.locked ? "ロック解除" : "ロック"}</button>
      ${currentUid !== selected.inst.uid && !selected.inst.locked
        ? `<button class="btn is-sm is-danger" data-action="sell-equip" data-uid="${esc(selected.inst.uid)}">売却(${selected.res.sellPrice}G)</button>` : ""}
    </div>` : "";

  return `
    <div class="equip-grid-pane">
      <div class="equip-grid-head">
        <strong>${SLOT_LABELS[slot]}一覧</strong>
        <span class="num muted">所持 ${totalCount}点</span>
        <span class="equip-grid-current">現在：${currentRes ? `${esc(currentRes.name)}${currentRes.plus ? ` +${currentRes.plus}` : ""}` : "未装備"}</span>
      </div>
      ${typeChips}
      <div class="equip-sort-row" role="group" aria-label="装備一覧の並び順">
        ${[["standard", "標準順"], ["rarity-desc", "レア度高い順"], ["rarity-asc", "レア度低い順"]].map(([v, l]) => `<button class="btn is-sm equip-sort-chip ${(app.equipSort || "standard") === v ? "is-primary" : ""}" data-action="set-equip-sort" data-sort="${v}" aria-pressed="${(app.equipSort || "standard") === v}">${l}</button>`).join("")}
      </div>
      <div class="equip-grid" data-scroll-key="equip-grid-${slot}" role="group" aria-label="${SLOT_LABELS[slot]}の所持装備">
        ${cells}
      </div>
      ${groups.length ? "" : `<p class="muted equip-grid-empty">この部位の所持装備がありません（鍛冶屋で作成できます）</p>`}
      <div class="equip-detail" aria-live="polite">
        ${selected
          ? equipDetailHtml(app, slot, selected.inst, selected.res, curBuild, { count: selected.count, compare: true, currentRes })
          : equipDetailHtml(app, slot, currentInst, currentRes, curBuild)}
        ${detailActions}
      </div>
    </div>`;
}

// マイセット内容プレビュー（v1.1.12）：装備6枠のアイコン＋名前を小さく並べる。
// 装備タブのマイセット欄と探索タブのクイック準備バーで共用する。
export function renderPresetPreviewHtml(app, preset, invByUid = null) {
  const p = app.player;
  const byUid = invByUid || Object.fromEntries(p.inventory.map((it) => [it.uid, it]));
  if (!preset?.saved) return `<span class="preset-preview-empty muted">未保存</span>`;
  const items = EQUIP_SLOT_ORDER.map((slot) => {
    const uid = preset.equips[slot];
    const inst = uid ? byUid[uid] : null;
    const res = inst ? resolveEquipmentInstance(inst, app.data) : null;
    const name = !uid ? "空き" : res ? `${res.name}${res.plus ? ` +${res.plus}` : ""}` : "売却済み";
    return `<span class="preset-preview-item">
      ${renderItemSprite(res?.icon, `slot_${slot}`, "preset-preview-icon", name)}
      <span class="preset-preview-text"><span class="preset-preview-slot">${SLOT_LABELS[slot]}</span><span class="preset-preview-name">${esc(name)}</span></span>
    </span>`;
  }).join("");
  let sigilItems = "";
  if (preset.hasSigils) {
    const sigilByUid = new Map((p.sigils || []).map((it) => [it.uid, it]));
    sigilItems = SIGIL_SLOTS.map((slot) => {
      const uid = preset.sigils?.[slot.id];
      const inst = uid ? sigilByUid.get(uid) : null;
      const res = inst ? resolveSigilInstance(inst, app.data) : null;
      const name = !uid ? "空き" : res ? res.name : "所持なし";
      return `<span class="preset-preview-item">
        ${inst ? `<img class="preset-preview-icon sigil-preview-icon" src="${sigilIconPath(slot.kind, res?.rarity || "uncommon", inst.identified)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="preset-preview-icon sigil-preview-empty" aria-hidden="true"></span>`}
        <span class="preset-preview-text"><span class="preset-preview-slot">刻印・${slot.label}</span><span class="preset-preview-name">${esc(name)}</span></span>
      </span>`;
    }).join("");
  }
  return `<span class="preset-preview"><span class="preset-preview-title">${esc(preset.name)}</span><span class="preset-preview-grid">${items}${sigilItems}</span></span>`;
}

// 探索タブのクイック準備バー用マイセット行（v1.1.12）。
// ボタン選択でプレビューを開き（ホバーでも表示）、切替はプレビュー内のボタンで確定する。
export function renderPresetQuickBar(app) {
  const presets = normalizeEquipPresets(app.player.equipPresets);
  const invByUid = Object.fromEntries(app.player.inventory.map((it) => [it.uid, it]));
  const selIdx = Number.isInteger(app.presetPreviewIndex) ? app.presetPreviewIndex : null;
  const buttons = presets.map((preset, idx) => `
    <button type="button" class="btn is-sm preset-quick-btn ${selIdx === idx ? "is-primary" : ""}"
      data-action="preset-preview" data-index="${idx}" data-equip-tip aria-pressed="${selIdx === idx}"
      ${preset.saved ? "" : "disabled"}>${idx + 1} ${esc(preset.name)}${preset.saved ? "" : "（未保存）"}
      <span class="equip-tip-source" hidden>${renderPresetPreviewHtml(app, preset, invByUid)}</span>
    </button>`).join("");
  const sel = selIdx !== null ? presets[selIdx] : null;
  return `
    <div class="preset-quick-bar">
      <span class="preset-quick-label">マイセット</span>
      <span class="preset-quick-btns">${buttons}</span>
      ${app.presetMsg ? `<span class="preset-msg" role="status">${esc(app.presetMsg)}</span>` : ""}
    </div>
    ${sel?.saved ? `<div class="preset-quick-preview">
      ${renderPresetPreviewHtml(app, sel, invByUid)}
      <button type="button" class="btn is-sm is-primary" data-action="preset-apply" data-index="${selIdx}">このセットに切替</button>
    </div>` : ""}
    <div id="equip-hover-tip" class="equip-hover-tip" role="tooltip" hidden></div>`;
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
      const sigilNames = preset.hasSigils ? SIGIL_SLOTS.map((slot) => {
        const uid = preset.sigils?.[slot.id];
        const inst = uid ? (p.sigils || []).find((it) => it.uid === uid) : null;
        const res = inst ? resolveSigilInstance(inst, data) : null;
        return `刻印${slot.label}:${!uid ? "空き" : res ? res.name : "所持なし"}`;
      }) : [];
      const summary = preset.saved ? [...names, ...sigilNames].join("／") : "未保存";
      return `
      <div class="preset-row" title="${esc(summary)}">
        <span class="tag is-strong num">${idx + 1}</span>
        <input class="input preset-name-input" id="preset-name-${idx}" type="text"
               maxlength="${EQUIP_PRESET_NAME_MAX}" value="${esc(app.presetNameDrafts?.[idx] ?? preset.name)}"
               aria-label="マイセット${idx + 1}の名前" />
        <span class="preset-summary">${preset.saved ? renderPresetPreviewHtml(app, preset, invByUid) : `<span class="muted">未保存</span>`}</span>
        <span class="preset-actions">
          <button class="btn is-sm is-primary" data-action="preset-apply" data-index="${idx}" data-equip-tip ${preset.saved ? "" : "disabled"}>呼出<span class="equip-tip-source" hidden>${renderPresetPreviewHtml(app, preset, invByUid)}</span></button>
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
        <span>マイセット（1〜5）</span>
        <span class="muted" style="font-size:11px;">全身6部位＋刻印5枠を一括切替。名前は${EQUIP_PRESET_NAME_MAX}文字まで</span>
      </div>
      ${rows}
      ${app.presetMsg ? `<p class="preset-msg" role="status">${esc(app.presetMsg)}</p>` : ""}
    </div>`;
}
