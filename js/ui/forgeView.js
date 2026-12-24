import {
  EQUIP_SLOTS,
  SLOT_LABELS,
  STAT_KEYS,
  STAT_LABELS,
  computePlayerBuild,
  resolveEquipmentInstance,
} from "../growth.js";
import { WEAPON_TYPES, canCraftEquip, esc, formatDialogText, getEquipRarity, getEquipRarityClasses, isBlueprintUnlocked, cleanTraitText, rarityLabel, weaponTypeLabel, weaponTypeOf } from "./common.js";
import { BLUEPRINT_PRICE, getEnhanceCost } from "../state.js";
import { renderItemSprite, renderVisualSlot } from "./svgAssets.js";

export function renderForgeView(app, townSegHtml) {
  const p = app.player;
  const data = app.data;
  // 1段目：部位タブ（武器/頭/胴/脚/装飾）。旧「全部位」等の未知値は武器へ寄せる。
  const slotFilter = EQUIP_SLOTS.includes(app.forgeSlotFilter) ? app.forgeSlotFilter : "weapon";
  // 2段目：武器種サブタブ（武器選択時のみ）。"all" はすべて。
  const weaponTypeFilter = app.forgeWeaponTypeFilter || "all";
  const ownedIds = new Set((p.inventory||[]).map(it=>it.baseId)); const craftableEquips = data.equipments.filter((eq) => eq.craftable !== false && eq.recipe && !ownedIds.has(eq.id));

  // 武器種タブの件数は「表示対象レシピ」（作成可能のみトグル適用後）で数え、
  // 1件以上ある武器種だけを動的に出す（0件カテゴリは隠す。武器を足せば自動出現）。
  const weaponPool = craftableEquips.filter(
    (eq) => eq.slot === "weapon" && (!app.forgeOnlyCraftable || canCraftEquip(eq, p))
  );
  const weaponTypeCounts = {};
  for (const eq of weaponPool) {
    const t = weaponTypeOf(eq);
    weaponTypeCounts[t] = (weaponTypeCounts[t] || 0) + 1;
  }
  const visibleWeaponTypes = WEAPON_TYPES.filter((t) => (weaponTypeCounts[t.id] || 0) > 0);

  const filtered = craftableEquips.filter((eq) => {
    if (eq.slot !== slotFilter) return false;
    if (slotFilter === "weapon" && weaponTypeFilter !== "all" && weaponTypeOf(eq) !== weaponTypeFilter) return false;
    if (app.forgeOnlyCraftable && !canCraftEquip(eq, p)) return false;
    return true;
  });

  // 選択中レシピが現在の絞り込みに含まれない場合は先頭レシピを自動選択する
  // （詳細ペインが空・対象外にならない）。0件なら選択なし。
  const selectedEq = filtered.find((eq) => eq.id === app.forgeSelectedId) || filtered[0] || null;

  const invByUid = Object.fromEntries(p.inventory.map((it) => [it.uid, it]));
  const currentEquippedUid = selectedEq ? p.equips[selectedEq.slot] : null;
  const currentEquipped = currentEquippedUid ? resolveEquipmentInstance(invByUid[currentEquippedUid], data) : null;

  const curBuild = computePlayerBuild(p, data);
  const previewBuild = selectedEq
    ? computePlayerBuild(p, data, { tempEquipPreview: selectedEq })
    : curBuild;

  const baldoQuote = app.baldoQuote || "「魔獣の甲殻を持ってこい。既製品じゃハルファスの砲撃は防げねえぞ」";

  const filterBar = `
    <div class="forge-filter-bar">
      <div class="btn-row forge-slot-tabs">
        ${EQUIP_SLOTS.map(
          (sl) =>
            `<button class="btn is-sm ${slotFilter === sl ? "is-primary" : ""}" data-action="set-forge-slot" data-slot="${sl}">${SLOT_LABELS[sl]}</button>`
        ).join("")}
        <button class="btn is-sm forge-craftable-toggle ${app.forgeOnlyCraftable ? "is-primary" : ""}" data-action="toggle-forge-filter" aria-pressed="${app.forgeOnlyCraftable ? "true" : "false"}">
          作成可能のみ:${app.forgeOnlyCraftable ? "ON" : "OFF"}
        </button>
      </div>
      ${slotFilter === "weapon" ? `
      <div class="forge-weapon-type-tabs" role="tablist" aria-label="武器種">
        <button class="forge-type-chip ${weaponTypeFilter === "all" ? "is-active" : ""}" data-action="set-forge-weapon-type" data-weapon-type="all">すべて(${weaponPool.length})</button>
        ${visibleWeaponTypes
          .map(
            (t) =>
              `<button class="forge-type-chip ${weaponTypeFilter === t.id ? "is-active" : ""}" data-action="set-forge-weapon-type" data-weapon-type="${t.id}">${t.label}(${weaponTypeCounts[t.id]})</button>`
          )
          .join("")}
      </div>` : ""}
    </div>
  `;

  const blueprintUnlocked = isBlueprintUnlocked(p);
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
      <div class="card forge-recipe-card ${rCls} ${isSel ? "is-selected" : ""} ${ok ? "is-ready" : ""}"
           data-action="select-forge-recipe" data-id="${eq.id}">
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
          ${ownedCount > 0 ? `<span class="tag is-strong num">所持${ownedCount}</span>` : ""}
          ${ok ? `<span class="tag is-hp">作成可</span>` : ""}
          ${locked ? `<span class="tag is-danger">設計図未解禁</span>` : ""}
          ${(eq.traits || []).map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.short || t.label))}</span>`).join("")}
        </div>
        <div style="font-size:11px; margin-top:4px;">${locked ? `<span class="c-danger">バルドの設計図（${BLUEPRINT_PRICE}G購入 or ギルド依頼報酬）で解禁</span>` : matsBrief}</div>
      </div>`;
    })
    .join("");

  let previewHtml = `<p class="muted">${filtered.length ? "左の一覧から鍛造レシピを選択してください。" : "条件に合うレシピがありません。"}</p>`;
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
          <td class="num ${diff > 0 ? "c-hp" : diff < 0 ? "c-danger" : "muted"}">${diff > 0 ? `+${diff}` : diff}</td>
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
        <thead><tr><th>ステータス比較</th><th>現在</th><th>装備時</th><th>増減</th></tr></thead>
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

  return `
    <div style="grid-column: 1 / -1;">
      ${townSegHtml}
      <div class="panel forge-banner">
        ${renderVisualSlot("forge_anvil", "vs-forge")}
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
    <div class="panel">
      <div class="panel-head"><span>鍛造レシピ一覧</span><span class="num muted">${filtered.length}件</span></div>
      ${filterBar}
      <div class="forge-recipe-list" data-scroll-key="forge-recipe-list">
        ${recipeCards || `<p class="muted">条件に合うレシピがありません。</p>`}
      </div>
    </div>

    <div>
      <div class="panel ${selectedEq ? getEquipRarityClasses(selectedEq) : ""}" id="forge-preview-bench">
        ${previewHtml}
      </div>
    </div>
    `}
  `;
}

function renderEnhanceView(app) {
  const p = app.player;
  const data = app.data;
  const cat = app.forgeEnhanceCat || "all";
  let items = p.inventory
    .map((inst) => ({ inst, res: resolveEquipmentInstance(inst, data) }))
    .filter(({ res }) => res)
    .filter(({ res }) => cat==="all" || res.slot===cat || res.weaponType===cat);
  const sort = app.forgeSort || "tier";
  items.sort((a,b)=> sort==="name" ? a.res.name.localeCompare(b.res.name,"ja") : sort==="enhance" ? b.res.enhanceLv-a.res.enhanceLv : (b.res.tier||0)-(a.res.tier||0));
  const selectedUid = app.forgeEnhanceUid && items.some(({ inst }) => inst.uid === app.forgeEnhanceUid)
    ? app.forgeEnhanceUid
    : items[0]?.inst.uid;
  const selected = items.find(({ inst }) => inst.uid === selectedUid) || null;

  const listHtml = items
    .map(({ inst, res }) => {
      const equipped = Object.values(p.equips).includes(inst.uid);
      return `
      <div class="card forge-recipe-card ${getEquipRarityClasses(res)} ${inst.uid === selectedUid ? "is-selected" : ""}"
           data-action="select-enhance-item" data-uid="${inst.uid}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span style="display:flex; align-items:center; gap:6px; min-width:0;">
            ${renderItemSprite(res.icon, `slot_${res.slot}`, "vs-icon", res.name)}
            <strong class="equip-title">${esc(res.name)}</strong>
          </span>
          <span class="num muted">${SLOT_LABELS[res.slot]}${equipped ? "・装備中" : ""}</span>
        </div>
        <div class="num" style="font-size:11px; margin-top:4px;">強化 +${res.enhanceLv}/5</div>
      </div>`;
    })
    .join("");

  let detailHtml = `<p class="muted">強化する装備を選択してください。</p>`;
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
      return `<tr><td>${STAT_LABELS[k]}</td><td class="num">${cur}</td><td class="num">${nxt}</td><td class="num ${nxt > cur ? "c-hp" : "muted"}">${nxt > cur ? `+${nxt - cur}` : "—"}</td></tr>`;
    }).filter(Boolean).join("");
    detailHtml = `
      <div class="panel-head"><span>強化台 — ${SLOT_LABELS[res.slot]}</span><span class="tag is-strong num">+${res.enhanceLv} / +5</span></div>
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
        <button class="btn btn-forge-primary" data-action="enhance-equip" data-uid="${inst.uid}" ${canEnhance ? "" : "disabled"}>+${cost.nextLv}へ強化する</button>`
      : `<p class="c-hp" style="font-size:13px; font-weight:700;">強化上限（+5）に到達している。</p>`}
    `;
  }

  return `
    <div class="panel">
      <div class="panel-head"><span>所持装備一覧</span><span class="num muted">${items.length}点</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">${[["all","すべて"],["weapon","武器"],["sword","剣"],["greatsword","大剣"],["dagger","短剣"],["staff","杖"],["crossbow","重弩"],["fist","拳具"],["head","頭"],["body","胴"],["legs","脚"],["accessory","装飾"]].map(([v,l])=>`<button class="btn is-sm ${cat===v?"is-primary":""}" data-action="set-forge-enhance-cat" data-cat="${v}">${l}</button>`).join("")}
      ${[["tier","Tier順"],["name","名前順"],["enhance","強化値順"]].map(([v,l])=>`<button class="btn is-sm ${sort===v?"is-primary":""}" data-action="set-forge-sort" data-sort="${v}">${l}</button>`).join("")}</div>
      <div class="forge-recipe-list" data-scroll-key="forge-recipe-list">${listHtml || `<p class="muted">所持装備がありません。</p>`}</div>
    </div>
    <div>
      <div class="panel" id="forge-enhance-bench">${detailHtml}</div>
    </div>`;
}
