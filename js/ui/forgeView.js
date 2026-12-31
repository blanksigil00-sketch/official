import {
  SLOT_LABELS,
  STAT_KEYS,
  STAT_LABELS,
  computePlayerBuild,
  resolveEquipmentInstance,
} from "../growth.js";
import { WEAPON_TYPES, canCraftEquip, esc, formatDialogText, getEquipRarity, getEquipRarityClasses, isBlueprintUnlocked, cleanTraitText, compareEquipRarity, rarityLabel, weaponTypeLabel, weaponTypeOf } from "./common.js";
import { BLUEPRINT_PRICE, getEnhanceCost } from "../state.js";
import { renderItemSprite } from "./svgAssets.js";

// v1.0.24 鍛冶屋2段階タブ：
//   1段目 武器／防具（app.forgeKind: 'weapon' | 'armor'）
//   2段目 武器→武器種（app.forgeWeaponTypeFilter、「すべて」なし）
//         防具→頭/胴/脚/装飾（app.forgeArmorSlotFilter）
// 鍛造・強化で同じ2段構成を共有する。旧 app.forgeSlotFilter /
// app.forgeEnhanceCat は使わない（初期値の推定にだけ forgeSlotFilter を読む）。

const ARMOR_SLOTS = ["offhand", "head", "body", "legs", "accessory"];

function forgeKindOf(app) {
  if (app.forgeKind === "weapon" || app.forgeKind === "armor") return app.forgeKind;
  return ARMOR_SLOTS.includes(app.forgeSlotFilter) ? "armor" : "weapon";
}

function forgeArmorSlotOf(app) {
  if (ARMOR_SLOTS.includes(app.forgeArmorSlotFilter)) return app.forgeArmorSlotFilter;
  if (ARMOR_SLOTS.includes(app.forgeSlotFilter)) return app.forgeSlotFilter;
  return "head";
}

// 武器種の初期値・フォールバック：現在の状態値に対象があればそれ、
// 無ければ対象（レシピ／所持）のある先頭の武器種。
function resolveWeaponType(app, counts) {
  const wanted = app.forgeWeaponTypeFilter;
  if (wanted && wanted !== "all" && (counts[wanted] || 0) > 0) return wanted;
  const first = WEAPON_TYPES.find((t) => (counts[t.id] || 0) > 0);
  return first ? first.id : null;
}

// ステータス差分の%表記（現在値0はガードして「—」、差分0は「±0%」）。
function diffPctLabel(diff, cur) {
  if (!cur) return diff === 0 ? "±0%" : "—";
  const v = (diff / cur) * 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
}

function diffCellHtml(diff, cur) {
  const cls = diff > 0 ? "c-hp" : diff < 0 ? "c-danger" : "muted";
  const abs = diff > 0 ? `+${diff}` : `${diff}`;
  return `<td class="num ${cls}">${abs} <span class="v24-diff-pct">(${diffPctLabel(diff, cur)})</span></td>`;
}

// 2段タブ共通部品。counts は表示対象（鍛造=レシピ、強化=所持）の件数。
function renderForgeFilterBar({ kind, weaponType, armorSlot, weaponCounts, armorCounts, extraHtml = "" }) {
  const visibleWeaponTypes = WEAPON_TYPES.filter((t) => (weaponCounts[t.id] || 0) > 0);
  const secondRow = kind === "weapon"
    ? `<div class="forge-weapon-type-tabs v24-forge-sub-tabs" role="tablist" aria-label="武器種">
        ${visibleWeaponTypes.length
          ? visibleWeaponTypes.map((t) =>
              `<button class="forge-type-chip ${weaponType === t.id ? "is-active" : ""}" data-action="set-forge-weapon-type" data-weapon-type="${t.id}">${t.label}(${weaponCounts[t.id]})</button>`).join("")
          : `<span class="muted v24-empty-note">対象の武器がありません。</span>`}
      </div>`
    : `<div class="btn-row v24-forge-sub-tabs" role="tablist" aria-label="防具部位">
        ${ARMOR_SLOTS.map((sl) =>
          `<button class="btn is-sm ${armorSlot === sl ? "is-primary" : ""}" data-action="set-forge-armor-slot" data-slot="${sl}">${SLOT_LABELS[sl]}(${armorCounts[sl] || 0})</button>`).join("")}
      </div>`;
  return `
    <div class="forge-filter-bar v24-forge-filter-bar">
      <div class="btn-row v24-forge-kind-tabs" role="tablist" aria-label="武器／防具">
        <button class="btn is-sm ${kind === "weapon" ? "is-primary" : ""}" data-action="set-forge-kind" data-kind="weapon">武器</button>
        <button class="btn is-sm ${kind === "armor" ? "is-primary" : ""}" data-action="set-forge-kind" data-kind="armor">防具</button>
        ${extraHtml}
      </div>
      ${secondRow}
    </div>`;
}

export function renderForgeView(app, townSegHtml) {
  const p = app.player;
  const data = app.data;
  const kind = forgeKindOf(app);
  const armorSlot = forgeArmorSlotOf(app);
  // 作成済み（所持済み）装備は鍛造一覧から非表示（v1.0.48）。
  const ownedBaseIds = new Set((p.inventory || []).map((it) => it.baseId));
  const craftableEquips = data.equipments.filter((eq) => eq.craftable !== false && eq.recipe && !ownedBaseIds.has(eq.id));

  // タブ件数は「表示対象レシピ」（作成可能のみトグル適用後）で数える。
  // 武器種は1件以上あるものだけを動的に出す（0件カテゴリは隠す）。
  const countPool = craftableEquips.filter((eq) => !app.forgeOnlyCraftable || canCraftEquip(eq, p));
  const weaponCounts = {};
  const armorCounts = {};
  for (const eq of countPool) {
    if (eq.slot === "weapon") {
      const t = weaponTypeOf(eq);
      weaponCounts[t] = (weaponCounts[t] || 0) + 1;
    } else if (ARMOR_SLOTS.includes(eq.slot)) {
      armorCounts[eq.slot] = (armorCounts[eq.slot] || 0) + 1;
    }
  }
  const weaponType = resolveWeaponType(app, weaponCounts);
  const slotFilter = kind === "weapon" ? "weapon" : armorSlot;

  const filtered = craftableEquips.filter((eq) => {
    if (eq.slot !== slotFilter) return false;
    if (kind === "weapon" && weaponTypeOf(eq) !== weaponType) return false;
    if (app.forgeOnlyCraftable && !canCraftEquip(eq, p)) return false;
    return true;
  });
  // レア度順ソート（v1.1.14）。初期表示はレア度高い順（v1.2.2）。
  const craftSort = ["standard", "rarity-desc", "rarity-asc"].includes(app.forgeCraftSort) ? app.forgeCraftSort : "rarity-desc";
  if (craftSort !== "standard") {
    filtered.sort((a, b) => compareEquipRarity(a, b, craftSort === "rarity-desc" ? 1 : -1));
  }

  // v1.0.26 初期状態・フィルタ切替時は未選択（先頭を自動選択しない）。
  // 行クリックで forgeSelectedId が入ったときだけ詳細を展開する。
  const selectedEq = filtered.find((eq) => eq.id === app.forgeSelectedId) || null;

  const invByUid = Object.fromEntries(p.inventory.map((it) => [it.uid, it]));
  const currentEquippedUid = selectedEq ? p.equips[selectedEq.slot] : null;
  const currentEquipped = currentEquippedUid ? resolveEquipmentInstance(invByUid[currentEquippedUid], data) : null;

  const curBuild = computePlayerBuild(p, data);
  const previewBuild = selectedEq
    ? computePlayerBuild(p, data, { tempEquipPreview: selectedEq })
    : curBuild;

  const baldoQuote = app.baldoQuote || "「魔獣の甲殻を持ってこい。既製品じゃハルファスの砲撃は防げねえぞ」";
  const blueprintUnlocked = isBlueprintUnlocked(p);

  const filterBar = renderForgeFilterBar({
    kind,
    weaponType,
    armorSlot,
    weaponCounts,
    armorCounts,
    extraHtml: `<button class="btn is-sm forge-craftable-toggle ${app.forgeOnlyCraftable ? "is-primary" : ""}" data-action="toggle-forge-filter" aria-pressed="${app.forgeOnlyCraftable ? "true" : "false"}">
          作成可能のみ:${app.forgeOnlyCraftable ? "ON" : "OFF"}
        </button>`,
  });

  // 選択行の展開詳細（旧・右詳細ベンチの内容を選択カード内へ移した）。
  // 性能比較は現在装備との差分を絶対値＋%で出す（ビルド合計値ベース）。
  let previewHtml = "";
  if (selectedEq) {
    const ok = canCraftEquip(selectedEq, p);
    const rarity = getEquipRarity(selectedEq);
    const statDiffRows = STAT_KEYS.map((k) => {
      const curV = curBuild.stats[k];
      const nxtV = previewBuild.stats[k];
      const diff = nxtV - curV;
      if (diff === 0 && !(selectedEq.stats && selectedEq.stats[k])) return "";
      return `
        <tr>
          <td>${STAT_LABELS[k]}</td>
          <td class="num">${curV}</td>
          <td class="num">${nxtV}</td>
          ${diffCellHtml(diff, curV)}
        </tr>`;
    })
      .filter(Boolean)
      .join("");

    const matRows = selectedEq.recipe.materials
      .map((m) => {
        const have = p.materials[m.itemId] || 0;
        const mat = data.byId.materials[m.itemId];
        return `
        <div style="display:flex; justify-content:space-between; font-size:12px; padding:4px 0; border-bottom:1px dotted var(--line);">
          <span>${esc(mat?.name || m.itemId)} <span class="tag rarity-tag-${esc(mat?.rarity || "common")}">${esc(mat?.rarity || "")}</span></span>
          <span class="num ${have >= m.qty ? "c-hp" : "c-danger"}">${have}／${m.qty}</span>
        </div>`;
      })
      .join("");

    previewHtml = `
      <div class="panel-head">
        <span style="display:flex; align-items:center; gap:6px;">
          ${renderItemSprite(selectedEq.icon, `slot_${selectedEq.slot}`, "vs-icon", selectedEq.name)}
          <span>鍛造台 — ${SLOT_LABELS[selectedEq.slot]}${selectedEq.slot === "weapon" ? ` <span class="tag weapon-type-tag">[${weaponTypeLabel(selectedEq)}]</span>` : ""}</span>
        </span>
        <span class="tag rarity-tag-${rarity}">階位${selectedEq.tier}・${rarityLabel(rarity)}</span>
      </div>
      <div class="rarity-text-${rarity}" style="font-size:17px; font-weight:800; margin-bottom:4px;">${esc(selectedEq.name)}</div>
      <div class="muted" style="font-size:12px; margin-bottom:6px;">
        用途：${esc(selectedEq.targetArchetype)}・現装備： ${currentEquipped ? esc(currentEquipped.name) : "なし"}
        ${selectedEq.flavor ? `<div class="meal-flavor">「${esc(selectedEq.flavor)}」</div>` : ""}
      </div>
      <div style="margin-bottom:8px;">
        ${(selectedEq.traits || []).length
          ? selectedEq.traits.map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.label))}</span>`).join("")
          : `<span class="muted" style="font-size:12px;">固有特性なし</span>`}
      </div>

      <table class="data-table" style="margin-bottom:10px;">
        <thead><tr><th>ステータス比較（現装備比）</th><th>現在</th><th>装備時</th><th>増減</th></tr></thead>
        <tbody>${statDiffRows || `<tr><td colspan="4" class="muted">ステータス変化なし</td></tr>`}</tbody>
      </table>

      <div style="margin-bottom:10px;">
        <div style="font-size:12px; font-weight:700; margin-bottom:4px;">必要資材（工賃 <span class="num ${p.gold >= selectedEq.recipe.gold ? "c-warn" : "c-danger"}">${selectedEq.recipe.gold}G</span> / 所持 ${p.gold}G）</div>
        ${matRows}
      </div>

      ${(selectedEq.tier || 0) >= 2 && !blueprintUnlocked ? `<p class="c-danger" style="font-size:12px;">この階位2レシピは設計図未解禁のため鍛造できない。</p>` : ""}
      <div class="btn-row">
        <button class="btn btn-forge-primary" data-action="craft-equip" data-id="${selectedEq.id}" ${ok ? "" : "disabled"}>鍛造する</button>
        <button class="btn" data-action="craft-equip-and-wear" data-id="${selectedEq.id}" ${ok ? "" : "disabled"}>鍛造して即装備</button>
      </div>
    `;
  }

  const recipeCards = filtered
    .map((eq) => {
      const locked = (eq.tier || 0) >= 2 && !blueprintUnlocked;
      const ok = canCraftEquip(eq, p);
      const ownedCount = p.inventory.filter((it) => it.baseId === eq.id).length;
      const isSel = selectedEq && selectedEq.id === eq.id;
      const rCls = getEquipRarityClasses(eq);
      const matsBrief = eq.recipe.materials
        .map((m) => {
          const have = p.materials[m.itemId] || 0;
          const name = data.byId.materials[m.itemId]?.name || m.itemId;
          return `<span class="${have >= m.qty ? "c-hp" : "c-danger"} num">${esc(name)} ${have}/${m.qty}</span>`;
        })
        .join("・");
      return `
      <div class="card forge-recipe-card ${rCls} ${isSel ? "is-selected v24-forge-card-expanded" : ""} ${ok ? "is-ready" : ""}"
           data-action="select-forge-recipe" data-id="${eq.id}" tabindex="0" role="button" aria-label="レシピ ${esc(eq.name)} を選択">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div style="display:flex; align-items:center; gap:6px; min-width:0;">
            ${renderItemSprite(eq.icon, `slot_${eq.slot}`, "vs-icon", eq.name)}
            <div>
              <span class="tag">階位${eq.tier}</span>
              ${eq.slot === "weapon" ? `<span class="tag weapon-type-tag">[${weaponTypeLabel(eq)}]</span>` : ""}
              <strong class="equip-title rarity-text-${getEquipRarity(eq)}">${esc(eq.name)}</strong>
            </div>
          </div>
          <span class="num ${p.gold >= eq.recipe.gold ? "c-warn" : "c-danger"}" style="font-weight:700;">${eq.recipe.gold}G</span>
        </div>
        <div style="margin-top:5px;">
          ${ownedCount > 0 ? `<span class="tag is-strong num">所持済み・作成不可</span>` : ""}
          ${ok ? `<span class="tag is-hp">作成可</span>` : ""}
          ${locked ? `<span class="tag is-danger">設計図未解禁</span>` : ""}
          ${(eq.traits || []).map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.short || t.label))}</span>`).join("")}
        </div>
        <div style="font-size:11px; margin-top:4px;">${locked ? `<span class="c-danger">バルドの設計図（${BLUEPRINT_PRICE}G購入 or ギルド依頼報酬）で解禁</span>` : matsBrief}</div>
        ${isSel ? `<div class="v24-forge-expand" id="forge-preview-bench">${previewHtml}</div>` : ""}
      </div>`;
    })
    .join("");

  return `
    <div style="grid-column: 1 / -1;">
      ${townSegHtml}
      <div class="panel forge-banner v24-forge-banner">
        <div class="v24-forge-banner-imgs">
          <img class="v24-facility-img v24-forge-bald" src="assets/facilities/blacksmith_bald.webp" alt="老鍛冶師バルド" loading="lazy" onerror="this.remove()">
          <img class="v24-facility-img v24-forge-workbench" src="assets/facilities/forge_workbench.webp" alt="鍛冶台" loading="lazy" onerror="this.remove()">
        </div>
        <div style="flex:1; min-width:200px;">
          <div class="tag is-forge">老鍛冶師バルドの工房</div>
          <div class="forge-quote">${esc(formatDialogText(baldoQuote, p))}</div>
        </div>
        <div class="num c-warn" style="font-weight:800; font-size:15px;">所持金 ${p.gold}G</div>
      </div>
    </div>

    <div style="grid-column: 1 / -1;">
      <div class="seg-bar">
        <button class="seg-btn ${(app.forgeMode || "craft") === "craft" ? "is-active" : ""}" data-action="set-forge-mode" data-mode="craft">鍛造</button>
        <button class="seg-btn ${app.forgeMode === "enhance" ? "is-active" : ""}" data-action="set-forge-mode" data-mode="enhance">装備強化（+1〜+5）</button>
      </div>
      ${blueprintUnlocked ? "" : `
      <div class="panel" style="margin-top:8px;">
        <div class="panel-head"><span>バルドの設計図（階位2レシピ解禁）</span><span class="num c-warn">${BLUEPRINT_PRICE}G</span></div>
        <p class="muted" style="font-size:12px; margin:0 0 8px;">購入するか、ギルド依頼「補給路の護衛網破壊」を達成すると、階位2の上位装備レシピが解禁される。</p>
        <button class="btn is-primary" data-action="buy-blueprint" ${p.gold < BLUEPRINT_PRICE ? "disabled" : ""}>設計図を購入する（${BLUEPRINT_PRICE}G）</button>
      </div>`}
    </div>

    ${app.forgeMode === "enhance" ? renderEnhanceView(app) : `
    <div class="panel v24-forge-panel" style="grid-column: 1 / -1;">
      <div class="panel-head"><span>鍛造レシピ一覧</span><span class="num muted">${filtered.length}件</span></div>
      ${filterBar}
      <div class="btn-row v24-forge-sort-row" role="group" aria-label="鍛造一覧の並び順">
        ${[["standard", "標準順"], ["rarity-desc", "レア度高い順"], ["rarity-asc", "レア度低い順"]].map(([v, l]) => `<button class="btn is-sm ${craftSort === v ? "is-primary" : ""}" data-action="set-forge-craft-sort" data-sort="${v}" aria-pressed="${craftSort === v}">${l}</button>`).join("")}
      </div>
      ${!selectedEq && filtered.length ? `<p class="muted v24-empty-note">一覧から装備を選択してください。</p>` : ""}
      <div class="forge-recipe-list v24-forge-list" data-scroll-key="forge-recipe-list">
        ${recipeCards || `<p class="muted v24-empty-note">条件に合うレシピがありません。</p>`}
      </div>
    </div>
    `}
  `;
}

function renderEnhanceView(app) {
  const p = app.player;
  const data = app.data;
  const kind = forgeKindOf(app);
  const armorSlot = forgeArmorSlotOf(app);
  const equippedUids = new Set(Object.values(p.equips || {}).filter(Boolean));

  const allItems = p.inventory
    .map((inst) => ({ inst, res: resolveEquipmentInstance(inst, data) }))
    .filter(({ res }) => res);

  // タブ件数は所持装備で数える（鍛造側と同じ2段構成）。
  const weaponCounts = {};
  const armorCounts = {};
  for (const { res } of allItems) {
    if (res.slot === "weapon") {
      const t = weaponTypeOf(res);
      weaponCounts[t] = (weaponCounts[t] || 0) + 1;
    } else if (ARMOR_SLOTS.includes(res.slot)) {
      armorCounts[res.slot] = (armorCounts[res.slot] || 0) + 1;
    }
  }
  const weaponType = resolveWeaponType(app, weaponCounts);

  let items = allItems.filter(({ res }) =>
    kind === "weapon"
      ? res.slot === "weapon" && weaponTypeOf(res) === weaponType
      : res.slot === armorSlot);
  // 初期表示はレア度高い順（v1.2.2）。切替自体は従来どおり。
  const sort = ["tier", "rarity-desc", "rarity-asc", "name", "enhance"].includes(app.forgeSort) ? app.forgeSort : "rarity-desc";
  // 装備中を絞り込み内の最上位に固定し、その中で既存ソートを適用する。
  items.sort((a, b) => {
    const byEquipped = Number(equippedUids.has(b.inst.uid)) - Number(equippedUids.has(a.inst.uid));
    if (byEquipped) return byEquipped;
    return sort === "name" ? a.res.name.localeCompare(b.res.name, "ja")
      : sort === "enhance" ? b.res.enhanceLv - a.res.enhanceLv
      : sort === "rarity-desc" ? compareEquipRarity(a.res, b.res, 1)
      : sort === "rarity-asc" ? compareEquipRarity(a.res, b.res, -1)
      : (b.res.tier || 0) - (a.res.tier || 0);
  });
  // v1.0.26 初期状態・フィルタ切替時は未選択（先頭を自動選択しない）。
  const selectedUid = app.forgeEnhanceUid && items.some(({ inst }) => inst.uid === app.forgeEnhanceUid)
    ? app.forgeEnhanceUid
    : null;
  const selected = items.find(({ inst }) => inst.uid === selectedUid) || null;

  // 選択行の展開詳細（旧・右詳細ベンチの内容を選択カード内へ移した）。
  let detailHtml = "";
  if (selected) {
    const { inst, res } = selected;
    const cost = getEnhanceCost(inst, data);
    const nextRes = cost ? resolveEquipmentInstance({ ...inst, enhanceLv: cost.nextLv }, data) : null;
    const matName = cost ? data.byId.materials[cost.materialId]?.name || cost.materialId : "";
    const haveMat = cost ? p.materials[cost.materialId] || 0 : 0;
    const canEnhance = Boolean(cost) && p.gold >= cost.gold && haveMat >= cost.materialQty;
    const statRows = STAT_KEYS.map((k) => {
      const cur = res.stats[k] || 0;
      const nxt = nextRes ? nextRes.stats[k] || 0 : cur;
      if (cur === 0 && nxt === 0) return "";
      return `<tr><td>${STAT_LABELS[k]}</td><td class="num">${cur}</td><td class="num">${nxt}</td>${diffCellHtml(nxt - cur, cur)}</tr>`;
    }).filter(Boolean).join("");
    detailHtml = `
      <div class="panel-head"><span>強化台 — ${SLOT_LABELS[res.slot]}${equippedUids.has(inst.uid) ? ` <span class="tag is-hp">装備中</span>` : ""}</span><span class="tag is-strong num">+${res.enhanceLv} / +5</span></div>
      <div style="font-size:17px; font-weight:800; margin-bottom:4px;">${esc(res.name)}</div>
      <p class="muted" style="font-size:12px;">強化ごとに基礎ステータスが+12%伸びる（最大+5）。</p>
      <table class="data-table" style="margin-bottom:10px;">
        <thead><tr><th>ステータス</th><th>現在</th><th>強化後</th><th>増減</th></tr></thead>
        <tbody>${statRows || `<tr><td colspan="4" class="muted">ステータス変化なし</td></tr>`}</tbody>
      </table>
      ${cost ? `
        <div style="font-size:12px; margin-bottom:8px;">
          必要：<span class="num ${p.gold >= cost.gold ? "c-warn" : "c-danger"}">${cost.gold}G</span>（所持 ${p.gold}G）・
          <span class="num ${haveMat >= cost.materialQty ? "c-hp" : "c-danger"}">${esc(matName)} ${haveMat}/${cost.materialQty}</span>
        </div>
        <button class="btn btn-forge-primary" data-action="enhance-equip" data-uid="${esc(inst.uid)}" ${canEnhance ? "" : "disabled"}>+${cost.nextLv}へ強化する</button>`
      : `<p class="c-hp" style="font-size:13px; font-weight:700;">強化上限（+5）に到達している。</p>`}
    `;
  }

  const listHtml = items
    .map(({ inst, res }) => {
      const equipped = equippedUids.has(inst.uid);
      const isSel = inst.uid === selectedUid;
      return `
      <div class="card forge-recipe-card ${getEquipRarityClasses(res)} ${isSel ? "is-selected v24-forge-card-expanded" : ""}"
           data-action="select-enhance-item" data-uid="${esc(inst.uid)}" tabindex="0" role="button" aria-label="強化対象 ${esc(res.name)} を選択">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span style="display:flex; align-items:center; gap:6px; min-width:0;">
            ${renderItemSprite(res.icon, `slot_${res.slot}`, "vs-icon", res.name)}
            <strong class="equip-title">${esc(res.name)}</strong>
            ${equipped ? `<span class="tag is-hp">装備中</span>` : ""}
          </span>
          <span class="num muted">${SLOT_LABELS[res.slot]}</span>
        </div>
        <div class="num" style="font-size:11px; margin-top:4px;">強化 +${res.enhanceLv}/5</div>
        ${isSel ? `<div class="v24-forge-expand" id="forge-enhance-bench">${detailHtml}</div>` : ""}
      </div>`;
    })
    .join("");

  const filterBar = renderForgeFilterBar({ kind, weaponType, armorSlot, weaponCounts, armorCounts });

  return `
    <div class="panel v24-forge-panel" style="grid-column: 1 / -1;">
      <div class="panel-head"><span>所持装備一覧</span><span class="num muted">${items.length}点</span></div>
      ${filterBar}
      <div class="btn-row v24-forge-sort-row">
        ${[["tier", "階位順"], ["rarity-desc", "レア度高い順"], ["rarity-asc", "レア度低い順"], ["name", "名前順"], ["enhance", "強化値順"]].map(([v, l]) => `<button class="btn is-sm ${sort === v ? "is-primary" : ""}" data-action="set-forge-sort" data-sort="${v}">${l}</button>`).join("")}
      </div>
      ${!selected && items.length ? `<p class="muted v24-empty-note">一覧から装備を選択してください。</p>` : ""}
      <div class="forge-recipe-list v24-forge-list" data-scroll-key="forge-recipe-list">${listHtml || `<p class="muted v24-empty-note">この分類の所持装備がありません。</p>`}</div>
    </div>`;
}
