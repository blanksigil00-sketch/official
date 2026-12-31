import { EQUIP_SLOTS, SLOT_LABELS, resolveEquipmentInstance } from "../growth.js";
import { MEAL_DEFS, getOrderedMeal, isMealUnlocked, mealPrice, orderedMealPaidPrice } from "../expedition.js";
import { consumableBuyPrice, deliverySellPrice, questRewardGold, reachedChapter } from "../economy.js";
import {
  EQUIP_SELL_CONFIRM_TIER,
  MAX_ACTIVE_QUESTS,
  MAX_POUCH_CAPACITY,
  boxCount,
  consumableSellPrice,
  countInPouch,
  getPouchCapacity,
  getPouchUpgradeCost,
  getQuestProgress,
  pouchItemLimit,
} from "../state.js";
import { TRAINING_DEF_CHOICES, TRAINING_HP_PRESETS, TRAINING_MODES, normalizeTrainingWeakElement } from "../battle.js";
import { ELEMENT_DEFS } from "../calc.js";
import { esc, fmtStatsInline, formatDialogText, rarityLabel, sortConsumables } from "./common.js";
import { renderForgeView } from "./forgeView.js";
import { preloadBattleBackground, renderItemSprite } from "./svgAssets.js";

// 街は5施設に再編する（すべて3文字表記）：
//   鍛冶屋（旧工房）／道具屋（売買専用）／掲示板（旧ギルド）／食事処／訓練場（探索タブから移設）。
// ポーチ＆ボックス統合管理はアイテムボックスタブへ移設した（renderPouchBoxView を equipView が使う）。
// 旧タブID（guild / itembox / box 等）や未知値は安全に鍛冶屋へフォールバックする。
const TOWN_SUBS = ["forge", "shop", "board", "diner", "training"];

export function normalizeTownSub(sub) {
  return TOWN_SUBS.includes(sub) ? sub : "forge";
}

export function renderTownView(app) {
  const sub = normalizeTownSub(app.townSubTab);
  const seg = `
    <div class="seg-bar seg-bar-town">
      <button class="seg-btn seg-forge ${sub === "forge" ? "is-active" : ""}" data-action="set-town-sub" data-sub="forge">${renderItemSprite("assets/items/icon_01_forge_anvil.webp", "blank_sigil", "vs-facility", "鍛冶屋")}鍛冶屋</button>
      <button class="seg-btn seg-shop ${sub === "shop" ? "is-active" : ""}" data-action="set-town-sub" data-sub="shop">${renderItemSprite("assets/items/icon_02_item_shop_pouch.webp", "blank_sigil", "vs-facility", "道具屋")}道具屋</button>
      <button class="seg-btn seg-board ${sub === "board" ? "is-active" : ""}" data-action="set-town-sub" data-sub="board">${renderItemSprite("assets/items/icon_03_quest_board.webp", "blank_sigil", "vs-facility", "掲示板")}掲示板</button>
      <button class="seg-btn seg-diner ${sub === "diner" ? "is-active" : ""}" data-action="set-town-sub" data-sub="diner">${renderItemSprite("assets/items/icon_04_eatery_bowl.webp", "blank_sigil", "vs-facility", "食事処")}食事処</button>
      <button class="seg-btn seg-training ${sub === "training" ? "is-active" : ""}" data-action="set-town-sub" data-sub="training">${renderItemSprite("assets/items/icon_05_training_dummy.webp", "blank_sigil", "vs-facility", "訓練場")}訓練場</button>
    </div>
  `;

  if (sub === "forge") {
    return renderForgeView(app, seg);
  }
  if (sub === "shop") {
    const msgHtml = app.itemMsg ? `<p class="item-msg" role="status">${esc(app.itemMsg)}</p>` : "";
    return `<div style="grid-column: 1 / -1;">${seg}${msgHtml}</div>${renderShopView(app)}`;
  }
  if (sub === "board") {
    return renderGuildBoardView(app, seg);
  }
  if (sub === "training") {
    return renderTrainingView(app, seg);
  }
  return renderDinerView(app, seg);
}

// 訓練設定UI（モード／木馬DEF／開始HP／敵の数／弱点属性）。v1.0.24で切り出し、
// 訓練場画面と戦闘中モーダル（訓練詳細）で共用する。開始ボタンは含まない。
export function renderTrainingSettings(app) {
  // D-33：訓練中は設定変更を受け付けない（次回訓練から反映される誤解を防ぐ）。
  const settingsDisabled = app.battle?.isTraining ? "disabled" : "";
  const trainingMode = TRAINING_MODES[app.trainingMode] ? app.trainingMode : "normal";
  const trainingDef = TRAINING_DEF_CHOICES[app.trainingDefChoice] ? app.trainingDefChoice : "standard";
  const trainingHp = TRAINING_HP_PRESETS.includes(Number(app.trainingHpPreset)) ? Number(app.trainingHpPreset) : 100;
  const trainingWeak = normalizeTrainingWeakElement(app.trainingWeakElement);
  return `
    <div class="v24-training-settings">
      <div class="training-row">
        <span class="course-select-label">モード</span>
        ${Object.entries(TRAINING_MODES).map(([key, m]) =>
          `<button class="btn is-sm ${trainingMode === key ? "is-primary" : ""}" data-action="set-training-mode" data-mode="${key}" ${settingsDisabled} title="${esc(m.desc)}">${esc(m.label)}</button>`).join("")}
        <span class="muted training-mode-desc">${esc(TRAINING_MODES[trainingMode].desc)}</span>
      </div>
      <div class="training-row">
        ${trainingMode === "normal" ? `<span class="course-select-label">木馬DEF</span>
        ${Object.entries(TRAINING_DEF_CHOICES).map(([key, d]) =>
          `<button class="btn is-sm ${trainingDef === key ? "is-primary" : ""}" data-action="set-training-def" data-def="${key}" ${settingsDisabled}>${esc(d.label)}</button>`).join("")}` : ""}
        <span class="course-select-label">敵の数</span>
        ${[1, 2, 3].map((v) =>
          `<button class="btn is-sm ${(app.trainingEnemyCount || 1) === v ? "is-primary" : ""}" data-action="set-training-count" data-count="${v}" ${settingsDisabled}>${v}体</button>`).join("")}
        <span class="course-select-label">開始HP</span>
        ${TRAINING_HP_PRESETS.map((v) =>
          `<button class="btn is-sm ${trainingHp === v ? "is-primary" : ""}" data-action="set-training-hp" data-hp="${v}" ${settingsDisabled}>HP ${v}%</button>`).join("")}
      </div>
      <div class="training-row">
        <span class="course-select-label">弱点属性</span>
        <button class="btn is-sm ${trainingWeak === null ? "is-primary" : ""}" data-action="set-training-weak" data-element="" aria-pressed="${trainingWeak === null}" title="弱点なし（属性攻撃も等倍）">なし</button>
        ${ELEMENT_DEFS.map((el) =>
          `<button class="btn is-sm element-select-btn ${trainingWeak === el.id ? "is-primary" : ""}" data-action="set-training-weak" data-element="${el.id}" aria-pressed="${trainingWeak === el.id}" title="弱点：${el.label}属性（${el.label}属性攻撃のダメージ140%）"><img src="assets/elements/element_${el.id}.webp" alt="" loading="lazy">${el.label}</button>`).join("")}
        <span class="muted training-mode-desc">弱点属性の攻撃はダメージ140%（全敵共通・訓練中は「適用して計測リセット」で反映）</span>
      </div>
    </div>`;
}

// 訓練場（訓練木馬）：探索タブから移設。訓練終了時の復帰先もここ（街→訓練場）。
function renderTrainingView(app, seg) {
  preloadBattleBackground("assets/backgrounds/bg_training.webp"); // v1.0.23 開始時ちらつき対策
  return `
    <div style="grid-column: 1 / -1;">
      ${seg}
      <div class="panel">
        <div class="panel-head"><span>訓練場（訓練木馬）</span><span class="muted" style="font-size:11px;">消費・報酬・敗北ペナルティなし</span></div>
        <div class="training-panel">
          <div class="training-panel-head">
            <strong>訓練木馬</strong>
            <span class="muted">火力計測（最大単発・累計・DPS）とジャストパリィ練習用。ポーチ消費は終了時に復元される</span>
          </div>
          ${renderTrainingSettings(app)}
          <div class="btn-row">
            <button class="btn is-primary training-start-btn" data-action="start-training">訓練開始</button>
          </div>
        </div>
        <p class="muted" style="font-size:11px; margin:0;">訓練中は経験値・ゴールド・ドロップ・図鑑・進行が一切増えない。HP15%開始で捨身『死線の暴竜』（HP20%以下で攻撃・速2倍）の検証、模擬戦人形で判定誤差（ms）の確認ができる。割合ダメージ技（暗技・三日月など）は訓練木馬の参照HPで計測されるため、実戦の敵HPに対する割合とは数値が異なる。</p>
      </div>
    </div>
  `;
}

// 依頼種別アイコン（v1.0.07）：専用ドット絵＋種別ラベル。
// 現行データの種別は hunt（討伐）／deliver（納品）。採取系が増えた場合用に collect/gather も用意。
function questTypeBadge(type) {
  const kinds = {
    hunt: { label: "討伐", cls: "is-hunt", icon: "assets/items/quest_hunt.webp" },
    deliver: { label: "納品", cls: "is-deliver", icon: "assets/items/quest_deliver.webp" },
    collect: { label: "採取", cls: "is-collect", icon: "assets/items/quest_collect.webp" },
  };
  const kind = kinds[type] || (type === "gather" ? kinds.collect : { label: "依頼", cls: "is-other", icon: "assets/items/icon_03_quest_board.webp" });
  return `<span class="quest-type-badge ${kind.cls}" title="依頼種別：${kind.label}">${renderItemSprite(kind.icon, "blank_sigil", "vs-quest-type", kind.label)}<span>${kind.label}</span></span>`;
}

// 依頼カード右上の対象アイコン（v1.0.08）。
// 旧実装は q.icon の簡易SVG（svgAssets の SVG_LIBRARY）を表示していたため、
// 左の種別ドット絵と画風が浮いていた。討伐は対象モンスターの系統別
// ドット絵エンブレム9種へ自動で紐付け、納品は既存アイテム絵があれば
// それを、無ければ納品種別アイコンを表示する。
// ※戦闘画面の敵表示は別系統（enemySvg.js＋assets/enemies のドット絵）で、
//   この簡易SVGは戦闘では使われていない。
const QUEST_EMBLEM_RULES = [
  ["fungus", /spore|mycelium|poison_flower|菌|胞子|腐食獣/],
  ["insect", /beetle|carapace|crab|甲殻|虫/],
  ["machine", /drone|turret|cannon|auto_gun|砲|ドローン|機械|輸送車/],
  ["crystal", /wind_sprite|crystal|結晶|氷精|精霊/],
  ["wraith", /wraith|wanderer|salt_dead|shade|phantom|swarm|director|亡霊|亡者|影|群れ|支配人|徘徊/],
  ["beast", /hound|wolf|sand_beast|猟犬|群狼|闘技場の獣/],
  ["knight", /knight|scout|soldier|miner|ferryman|guard|judge|sailor|騎士|兵|斥候|渡し守|警備|審判/],
  ["dragon", /dragon|竜|龍/],
];
const DELIVER_ICONS = {
  del_carapace_horn: "assets/items/material_06_demon_horn.webp",
  del_spore_sample: "assets/items/material_11_corrosion_gland.webp",
  del_wing_fragment: "assets/items/material_04_blue_crystal.webp",
  del_market_coin: "assets/items/material_14_gold_coins.webp",
  del_inverted_coin: "assets/items/material_14_gold_coins.webp",
  del_tower_core: "assets/items/material_08_geometric_core.webp",
  del_broken_peeler: "assets/items/material_08_geometric_core.webp",
  del_port_ledger: "assets/items/material_13_frozen_record_page.webp",
  del_foghorn_record: "assets/items/material_13_frozen_record_page.webp",
  del_village_record: "assets/items/material_13_frozen_record_page.webp",
  del_caravan_ledger: "assets/items/material_13_frozen_record_page.webp",
  del_banned_index: "assets/items/material_13_frozen_record_page.webp",
  del_dream_diary: "assets/items/material_13_frozen_record_page.webp",
  del_resident_registry: "assets/items/material_13_frozen_record_page.webp",
};
function questTargetIcon(q, data) {
  if (q.type === "hunt") {
    const enemy = data.byId.enemies[q.targetId];
    const hay = `${enemy?.asset || ""} ${enemy?.name || ""} ${enemy?.tag || ""}`;
    let family = "demon";
    if ((enemy?.asset || "").startsWith("boss_")) {
      family = enemy.asset === "boss_nameless_king" ? "dragon" : "demon";
    } else {
      for (const [name, re] of QUEST_EMBLEM_RULES) {
        if (re.test(hay)) { family = name; break; }
      }
    }
    return renderItemSprite(`assets/items/quest_emblem_${family}.webp`, "blank_sigil", "vs-quest-target", enemy?.name || q.title);
  }
  if (q.type === "deliver" || q.type === "collect" || q.type === "gather") {
    const item = data.byId.materials[q.targetId];
    const icon = DELIVER_ICONS[q.targetId] || item?.icon || (q.type === "deliver" ? "assets/items/quest_deliver.webp" : "assets/items/quest_collect.webp");
    return renderItemSprite(icon, "blank_sigil", "vs-quest-target", item?.name || q.title);
  }
  return renderItemSprite("assets/items/icon_03_quest_board.webp", "blank_sigil", "vs-quest-target", q.title);
}

function renderGuildBoardView(app, seg) {
  const p = app.player;
  const data = app.data;
  const activeCount = Object.keys(p.quests.active || {}).length;
  const readyCount = data.quests.filter((q) => getQuestProgress(p, q).ready).length;
  // v1.0.24 種別タブ。collect と gather はどちらも「採取」として扱う。
  const boardFilter = ["all", "hunt", "collect", "deliver"].includes(app.boardFilter) ? app.boardFilter : "all";
  const boardTabs = [["all", "すべて"], ["hunt", "討伐"], ["collect", "採取"], ["deliver", "納品"]];
  const boardTabHtml = `
    <div class="seg-bar v24-filter-tabs" role="tablist" aria-label="依頼種別">
      ${boardTabs.map(([v, label]) => `<button class="seg-btn ${boardFilter === v ? "is-active" : ""}" data-action="set-board-filter" data-filter="${v}">${label}</button>`).join("")}
    </div>`;
  const visibleQuests = data.quests.filter((q) =>
    boardFilter === "all" ? true
    : boardFilter === "collect" ? (q.type === "collect" || q.type === "gather")
    : q.type === boardFilter);

  // 並び順：達成可能 → 受注中 → 未受注 → 完了済み一度きり（最後尾）。
  // 旧 rank 関数は外側の a.repeatable を参照していたため、b 側の判定が壊れていた。
  const questRank = (q) => {
    const st = getQuestProgress(p, q);
    if (st.ready) return 0;
    if (st.isActive) return 1;
    if (st.isCompleted && !q.repeatable) return 3;
    return 2;
  };
  const cards = [...visibleQuests].sort((a, b) => questRank(a) - questRank(b))
    .map((q) => {
      const st = getQuestProgress(p, q);
      const pct = Math.min(100, Math.round((st.current / st.required) * 100));
      const rw = q.rewards || {};
      const rankCls = q.rank >= 3 ? "rank-3" : q.rank === 2 ? "rank-2" : "rank-1";
      return `
      <div class="notice-card ${rankCls} ${st.ready ? "is-ready" : ""} ${st.isActive ? "is-active" : ""}" ${st.isCompleted && !q.repeatable && !st.isActive ? 'style="opacity:.55"' : ""}>
        <div class="notice-top">
          <span class="rank-stamp ${rankCls} num">依頼級 ${q.rank}</span>
          ${questTargetIcon(q, data)}
        </div>
        <div class="notice-title-row">${questTypeBadge(q.type)}<div class="notice-title">${esc(q.title)}</div></div>
        <p class="notice-desc">${esc(formatDialogText(q.description, p))}</p>
        <p class="muted" style="font-size:10px; margin:0 0 4px;">※${q.type === "gather" ? "受注後の採取分だけカウント（素材は残る）" : "受注後の討伐／獲得分からカウント"}${q.type === "deliver" && st.isActive ? `（所持 ${st.owned} / 必要 ${st.required}）` : ""}</p>

        <div style="font-size:11px; display:flex; justify-content:space-between;" class="num">
          <span>${st.isActive ? "進行状況" : st.isCompleted ? `達成済(${p.quests.completed[q.id]}回)` : "未受注"}</span>
          <span class="${st.ready ? "c-hp" : ""}" style="font-weight:700;">${st.current} / ${st.required}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>

        <div style="margin:6px 0 8px;">
          ${rw.gold ? `<span class="tag is-warn num">${questRewardGold(q, data)}G</span>` : ""}
          ${Object.entries(rw.consumables || {}).map(([cid, qty]) => `<span class="tag is-hp">${esc(data.byId.consumables[cid]?.name || cid)} x${qty}</span>`).join("")}
          ${rw.flag === "blueprint_tier2" ? `<span class="tag is-mp">設計図解禁</span>` : ""}
          ${q.repeatable ? `<span class="tag">反復</span>` : ""}
        </div>

        <div class="btn-row">
          ${
            st.ready
              ? `<button class="btn is-primary is-sm" data-action="quest-claim" data-id="${q.id}">報酬受取</button>`
              : ""
          }
          ${
            st.isActive
              ? `<button class="btn is-sm is-danger" data-action="quest-abandon" data-id="${q.id}">破棄</button>`
              : st.canAccept
              ? `<button class="btn is-sm" data-action="quest-accept" data-id="${q.id}">受注する</button>`
              : `<button class="btn is-sm" data-action="quest-accept" data-id="${q.id}" disabled title="同時受注は最大${MAX_ACTIVE_QUESTS}件までです">受注する</button>`
          }
        </div>
      </div>`;
    })
    .join("");

  return `
    <div style="grid-column: 1 / -1;">
      ${seg}
      <div class="panel guild-board-panel">
        <div class="panel-head">
          <span>掲示板（ギルド依頼・受注中：${activeCount} / ${MAX_ACTIVE_QUESTS}）</span>
          <span class="btn-row"><button class="btn is-sm ${readyCount ? "is-primary" : ""}" data-action="quest-claim-all" ${readyCount ? "" : "disabled"}>一括報告 (${readyCount}件)</button>
          <span class="num c-warn">所持金 ${p.gold}G</span></span>
        </div>
        ${boardTabHtml}
        <div class="notice-grid">
          ${cards || `<p class="muted v24-empty-note">${boardFilter === "collect" ? "採取依頼は現在ありません。" : "この種別の依頼は現在ありません。"}</p>`}
        </div>
        <p class="muted" style="font-size:11px; margin:8px 0 0;">ポーチ編成はアイテムボックスタブの[ポーチ]、素材・納品品は同タブの[素材]、売買は道具屋へ。</p>
      </div>
    </div>
  `;
}

// ミルカの台詞（v1.0.25）：落ち着いた優しいお姉さんトーンで統一する。
// 入店台詞は1章決着の既読で2段階化する（v1.0.38）。注文・変更・取消は現行文面を維持する。
export const MILKA_QUOTES = {
  enter: "「おかえり、{{name}}。今日も炉の薪がちょっと足りないって、みんな言い合ってたのよ。はい、冷める前に温まっていってね」——竈番のミルカ",
  enterAfterHalphas: "「おかえり、{{name}}。今夜の集落、少しだけ息がしやすい気がするね。はい、熱いから気をつけて食べていって」——竈番のミルカ",
  ordered: "「はい、用意しておくね。次の探索に出たら効くから、気をつけて行ってらっしゃい」——竈番のミルカ",
  changed: "「はい、こっちに替えておくね。前のお代は返してあるから、安心して」——竈番のミルカ",
  cancelled: "「いいよ、こっちで下げておくね。お代はそのまま返すから、別のものがよければ言って」——竈番のミルカ",
};

// 食事処「灰の竈」：注文時に支払い、次回探索の開始時に自動で適用されて消費される。
// 出発前なら取消（全額返金）・変更（旧注文を返金して新規注文）ができる。
function renderDinerView(app, seg) {
  const p = app.player;
  const ordered = getOrderedMeal(p);
  // v1.0.24 バフパターン別タブ。分類は MEAL_DEFS の category
  // （'attack' | 'defense' | 'speed' | 'drop'）前提。未設定の献立は「すべて」でのみ出す。
  const dinerFilter = ["all", "attack", "defense", "speed", "drop"].includes(app.dinerFilter) ? app.dinerFilter : "all";
  const dinerTabs = [["all", "すべて"], ["attack", "攻撃"], ["defense", "防御・生存"], ["speed", "速度・回避"], ["drop", "ドロップ・探索"]];
  const dinerTabHtml = `
    <div class="seg-bar v24-filter-tabs" role="tablist" aria-label="献立の分類">
      ${dinerTabs.map(([v, label]) => `<button class="seg-btn ${dinerFilter === v ? "is-active" : ""}" data-action="set-diner-filter" data-filter="${v}">${label}</button>`).join("")}
    </div>`;
  const visibleMeals = MEAL_DEFS.filter((meal) => dinerFilter === "all" || meal.category === dinerFilter);

  const menuHtml = visibleMeals.map((meal) => {
    const isOrdered = ordered?.id === meal.id;
    const unlocked = isMealUnlocked(meal, p);
    const price = mealPrice(meal);
    // 変更時は旧注文の返金込みで支払えるかを見る（orderMeal と同じ判定）
    const afford = p.gold + (ordered && !isOrdered ? orderedMealPaidPrice(p) : 0) >= price;
    const label = isOrdered ? "注文済み" : !unlocked ? "6章クリアで解禁" : ordered ? "この献立に変更する" : "注文する";
    return `
      <div class="card ${isOrdered ? "is-selected" : ""}" ${unlocked ? "" : 'style="opacity:.55"'}>
        <div class="panel-head">
          <span class="meal-card-head">${renderItemSprite(unlocked ? meal.icon : null, "blank_sigil", "vs-meal", unlocked ? meal.name : "")}<strong>${unlocked ? esc(meal.name) : "？？？"}</strong>${isOrdered ? ` <span class="tag is-hp">注文済み</span>` : ""}</span>
          <span class="num c-warn" style="font-weight:700;">${unlocked ? `${price}G` : "—"}</span>
        </div>
        <div style="font-size:12px; margin-bottom:6px;" class="muted">${unlocked ? `${esc(meal.desc)}（次の探索の間だけ有効）` : "竈の奥で何か煮込んでいる。6章を越えたら出せるという"}${unlocked && meal.flavor ? `<div class="meal-flavor">「${esc(meal.flavor)}」</div>` : ""}</div>
        <div class="btn-row">
          <button class="btn is-sm ${isOrdered ? "" : "is-primary"}" data-action="meal-order" data-meal="${meal.id}" ${isOrdered || !afford || !unlocked ? "disabled" : ""}>${label}</button>
        </div>
      </div>`;
  }).join("");

  const orderedHtml = ordered
    ? `
      <div class="card is-selected">
        <div style="font-size:13px;">
          注文済み：<strong>${esc(ordered.name)}</strong> <span class="num c-warn">${orderedMealPaidPrice(p)}G（支払い済み）</span>
        </div>
        <p class="muted" style="font-size:12px; margin:4px 0 8px;">${esc(ordered.desc)}。次の探索に出発した時点で自動で付き、探索が終わるまで有効。出発前なら取り消して全額返金できる。</p>
        <div class="btn-row">
          <button class="btn is-sm is-danger" data-action="meal-cancel">注文を取り消す（${orderedMealPaidPrice(p)}G返金）</button>
        </div>
      </div>`
    : `<p class="muted" style="font-size:12px; margin:0 0 8px;">まだ注文はない。献立を注文しておくと、次の探索に出発した時点で自動で付く。</p>`;

  return `
    <div style="grid-column: 1 / -1;">
      ${seg}
      <div class="panel">
        <div class="panel-head"><span>食事処「灰の竈」</span><span class="num c-warn">所持金 ${p.gold}G</span></div>
        <div class="v24-diner-head">
          <img class="v24-facility-img v24-diner-milka" src="assets/facilities/cook_milka.webp" alt="竈番のミルカ" loading="lazy" onerror="this.remove()">
          <p class="v24-diner-quote">${esc(formatDialogText(app.milkaQuote || ((p.readScenarios || []).includes("sc_03_halphas_clear") ? MILKA_QUOTES.enterAfterHalphas : MILKA_QUOTES.enter), p))}</p>
          <img class="v24-facility-img v24-diner-kamado" src="assets/facilities/eatery_kamado.webp" alt="灰の竈" loading="lazy" onerror="this.remove()">
        </div>
        ${orderedHtml}
        <div style="font-size:12px; font-weight:700; margin:10px 0 4px;">献立（1探索につき1種）</div>
        ${dinerTabHtml}
        <div class="meal-grid">${menuHtml || `<p class="muted v24-empty-note">この分類の献立は現在ありません。</p>`}</div>
        <p class="muted" style="font-size:11px; margin:6px 0 0;">注文の変更は旧注文を全額返金してから新しい献立を注文する形になる。出発画面では注文できない。</p>
      </div>
    </div>
  `;
}

// v1.0.36：探索の準備ポーチと装備タブのアイテムポーチで共用する50枠ボード。
// 添付イメージどおり10列×5行で、1枠＝1個をそのまま見せる。
// 同じアイテムは固定順（回復→補助→妨害）で隣同士に寄せる。合計数の×n表記は出さない。
// 空き枠は青枠、未拡張枠は鎖＋南京錠。戦闘中ポーチには使わない。
export function renderItemPouchBoard({
  data,
  pouch = [],
  capacity = 0,
  selectedId = null,
  action = "pouch-select",
  shortageCount = 0,
  className = "",
} = {}) {
  const cap = Math.max(0, Math.min(MAX_POUCH_CAPACITY, Math.floor(Number(capacity) || 0)));
  const order = new Map(sortConsumables(data?.consumables || []).map((c, i) => [c.id, i]));
  const counts = new Map();
  for (const id of pouch || []) counts.set(id, (counts.get(id) || 0) + 1);
  const shown = [...(pouch || [])]
    .map((id, i) => ({ id, i }))
    .sort((a, b) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999) || a.i - b.i)
    .map(({ id }) => id);
  let shortageLeft = Math.max(0, Math.floor(Number(shortageCount) || 0));

  const cells = Array.from({ length: MAX_POUCH_CAPACITY }, (_, i) => {
    if (i < shown.length) {
      const id = shown[i];
      const item = data?.byId?.consumables?.[id];
      const count = counts.get(id) || 1;
      const isSel = id === selectedId;
      const category = ["heal", "support", "hinder"].includes(item?.category) ? item.category : "other";
      return `
        <button type="button" class="item-pouch-slot is-item is-${category} ${isSel ? "is-selected" : ""}"
          data-action="${esc(action)}" data-id="${esc(id)}" aria-pressed="${isSel ? "true" : "false"}"
          aria-label="${esc(item?.name || id)}、ポーチ内 ${count}個"
          title="${esc(item?.name || id)}">
          <img class="item-pouch-slot-bg" src="assets/ui/pouch_empty.webp" alt="" loading="lazy" onerror="this.remove()">
          ${renderItemSprite(item?.icon, id, "vs-icon item-pouch-slot-icon", item?.name || id)}
        </button>`;
    }
    if (i < cap) {
      const isShortage = shortageLeft > 0;
      if (isShortage) shortageLeft -= 1;
      return `
        <div class="item-pouch-slot is-empty ${isShortage ? "is-shortage" : ""}" role="img"
          aria-label="${isShortage ? "不足分を入れる空き枠" : "空き枠"}"
          title="${isShortage ? "不足分を入れる空き枠" : "空き枠"}">
          <img class="item-pouch-slot-bg" src="assets/ui/pouch_empty.webp" alt="" loading="lazy" onerror="this.remove()">
        </div>`;
    }
    return `
      <div class="item-pouch-slot is-locked" role="img" aria-label="未拡張枠" title="未拡張枠（道具屋で容量拡張）">
        <img class="item-pouch-slot-bg" src="assets/ui/pouch_lock.webp" alt="" loading="lazy" onerror="this.remove()">
      </div>`;
  }).join("");

  return `
    <section class="item-pouch-board ${esc(className)}" aria-label="アイテムポーチ、使用中 ${shown.length}枠、解放済み ${cap}枠、最大 ${MAX_POUCH_CAPACITY}枠">
      <span class="item-pouch-corner is-tl" aria-hidden="true"></span>
      <span class="item-pouch-corner is-tr" aria-hidden="true"></span>
      <span class="item-pouch-corner is-bl" aria-hidden="true"></span>
      <span class="item-pouch-corner is-br" aria-hidden="true"></span>
      <div class="item-pouch-board-head">
        <span class="item-pouch-board-used num">使用中 ${shown.length}</span>
        <strong class="item-pouch-board-title">アイテムポーチ</strong>
        <span class="item-pouch-board-cap num">解放 ${cap} / ${MAX_POUCH_CAPACITY}</span>
      </div>
      <div class="item-pouch-board-grid" role="grid" aria-label="ポーチの50枠">${cells}</div>
    </section>`;
}

// ポーチ＆ボックス（出撃準備）と道具屋（売買専用）は役割分離を維持する。
// ポーチ＆ボックスはアイテムボックスタブへ移設（equipView が renderPouchBoxView を描画）、
// 道具屋は街の5施設のひとつとしてここに置く。売買UIと出し入れUIは混ぜない。
// --- ポーチ（出撃準備・売買なし） ---
// v1.0.36：左は添付イメージ型の10列×5行・50枠ボード（1枠＝1個、
// 空きは青枠、未拡張は鎖＋南京錠）、右はボックス側アイテムの縦リスト
// （すべて／回復／補助／妨害タブ）、詳細は下部1〜2行の省スペース枠。
// 素材・納品品は装備タブ[素材]へ分離したまま。
export function renderPouchBoxView(app) {
  const p = app.player;
  const data = app.data;
  const cap = getPouchCapacity(p);
  const pouch = p.pouch || [];
  const freeSlots = cap - pouch.length;
  const boxFilter = ["all", "heal", "support", "hinder"].includes(app.pouchBoxFilter) ? app.pouchBoxFilter : "all";

  const selectedId = app.pouchSelectedId && data.byId.consumables[app.pouchSelectedId]
    ? app.pouchSelectedId
    : null;
  const selectedItem = selectedId ? data.byId.consumables[selectedId] : null;

  const pouchBoardHtml = renderItemPouchBoard({
    data,
    pouch,
    capacity: cap,
    selectedId,
    action: "pouch-select",
    className: "is-equip-pouch",
  });

  const nextCost = getPouchUpgradeCost(cap);
  const expandHtml = nextCost !== null
    ? `<div class="btn-row" style="margin-top:6px;"><button class="btn is-sm" data-action="goto-shop">ポーチ容量拡張は道具屋へ（現在${cap}枠 / 最大${MAX_POUCH_CAPACITY}枠・次は${nextCost.toLocaleString("ja-JP")}G）</button></div>`
    : `<p class="c-hp" style="font-size:11px; margin:6px 0 0;">ポーチ容量は最大（${MAX_POUCH_CAPACITY}枠）です。</p>`;

  // 右縦リスト：所持している消耗品（ポーチ分含む）を固定順で表示。
  const boxTabs = [["all", "すべて"], ["heal", "回復"], ["support", "補助"], ["hinder", "妨害"]];
  const boxTabHtml = `
    <div class="seg-bar v25-pouch-box-tabs" role="tablist" aria-label="ボックスの分類">
      ${boxTabs.map(([v, label]) => `<button class="seg-btn ${boxFilter === v ? "is-active" : ""}" data-action="set-pouch-box-filter" data-filter="${v}">${label}</button>`).join("")}
    </div>`;
  const boxRows = sortConsumables(data.consumables)
    .filter((c) => (p.consumables[c.id] || 0) > 0 && (boxFilter === "all" || c.category === boxFilter))
    .map((c) => {
      const box = boxCount(p, c.id);
      const inPouch = countInPouch(p, c.id);
      const limit = pouchItemLimit(c.id);
      const limitRoom = Number.isFinite(limit) ? Math.max(0, limit - inPouch) : Infinity;
      const maxIn = Math.max(0, Math.min(box, freeSlots, limitRoom));
      const isSel = c.id === selectedId;
      return `
      <div class="v25-pouch-box-row ${isSel ? "is-selected" : ""}" title="${esc(c.description)}">
        <button type="button" class="v25-pouch-box-main" data-action="pouch-select" data-id="${c.id}" aria-pressed="${isSel}">
          ${renderItemSprite(c.icon, c.id, "vs-icon v25-pouch-box-icon", c.name)}
          <span class="v25-pouch-box-name">${esc(c.name)}</span>
          <span class="num v25-pouch-box-count">箱 ${box}／ポーチ ${inPouch}</span>
        </button>
        <span class="pb-btns">
          <button class="btn is-sm" data-action="pouch-move-in" data-id="${c.id}" data-qty="1" ${maxIn >= 1 ? "" : "disabled"}>+1</button>
          <button class="btn is-sm is-primary" data-action="pouch-move-in" data-id="${c.id}" data-qty="${maxIn}" ${maxIn >= 1 ? "" : "disabled"}>MAX</button>
        </span>
      </div>`;
    }).join("");

  // 下部詳細：選択中のみ、1〜2行＋出し入れボタンで縦幅を圧迫しない。
  let detailHtml;
  if (selectedItem) {
    const inPouch = countInPouch(p, selectedId);
    const box = boxCount(p, selectedId);
    const limit = pouchItemLimit(selectedId);
    const limitLabel = Number.isFinite(limit) ? `${limit}個` : "上限なし";
    const limitRoom = Number.isFinite(limit) ? Math.max(0, limit - inPouch) : Infinity;
    const maxIn = Math.max(0, Math.min(box, freeSlots, limitRoom));
    detailHtml = `
      <div class="v25-pouch-detail-line">
        ${renderItemSprite(selectedItem.icon, selectedId, "vs-icon v25-pouch-detail-icon", selectedItem.name)}
        <strong>${esc(selectedItem.name)}</strong>
        <span class="v25-pouch-detail-desc">${esc(selectedItem.description || "")}</span>
        <span class="num muted">ポーチ ${inPouch}／箱 ${box}／上限 ${limitLabel}</span>
      </div>
      <div class="btn-row v25-pouch-detail-btns">
        <button class="btn is-sm" data-action="pouch-move-in" data-id="${selectedId}" data-qty="1" ${maxIn >= 1 ? "" : "disabled"}>ポーチへ +1</button>
        <button class="btn is-sm is-primary" data-action="pouch-move-in" data-id="${selectedId}" data-qty="${maxIn}" ${maxIn >= 1 ? "" : "disabled"}>ポーチへ MAX</button>
        <button class="btn is-sm" data-action="pouch-move-out" data-id="${selectedId}" data-qty="1" ${inPouch >= 1 ? "" : "disabled"}>ボックスへ -1</button>
        <button class="btn is-sm" data-action="pouch-move-out" data-id="${selectedId}" data-qty="${inPouch}" ${inPouch >= 1 ? "" : "disabled"}>全部戻す</button>
      </div>`;
  } else {
    detailHtml = `<p class="muted v25-pouch-detail-empty">ポーチの枠か右のリストでアイテムを選ぶと、ここに詳細と出し入れボタンが出るよ。</p>`;
  }

  return `
    <div class="v24-pouch-wrap">
      <div class="panel pb-panel v24-pouch-panel">
        <div class="panel-head">
          <span>ポーチ編成</span>
          <span class="pb-head-btns">
            <button class="btn is-sm is-primary" data-action="pouch-restock">一括補充</button>
            <button class="btn is-sm" data-action="pouch-clear" ${pouch.length ? "" : "disabled"}>全戻し</button>
          </span>
        </div>
        <p class="muted" style="font-size:11px; margin:0 0 6px;">戦闘へ持ち込む分。1枠に1個ずつ表示し、同じアイテムは並べて先頭に合計数を出す。青枠は空き、鍵枠は未拡張。素材・納品品は[素材]タブへ。</p>
        <div class="v25-pouch-layout v36-pouch-layout">
          ${pouchBoardHtml}
          <div class="v25-pouch-box">
            ${boxTabHtml}
            <div class="v25-pouch-box-list" data-scroll-key="pouch-box-list">${boxRows || `<p class="muted pb-empty">この分類の所持品がありません。</p>`}</div>
          </div>
        </div>
        <div class="v25-pouch-detail">${detailHtml}</div>
        ${expandHtml}
      </div>
      ${renderEquipmentPanel(app)}
    </div>
  `;
}

// --- 素材・納品品（装備タブ[素材]、v1.0.25でポーチ画面から分離） ---
export function renderMaterialsView(app) {
  const p = app.player;
  const data = app.data;
  const filter = ["all", "material", "delivery", "valuable"].includes(app.materialFilter) ? app.materialFilter : "all";
  const tabs = [["all", "すべて"], ["material", "素材"], ["delivery", "納品品"], ["valuable", "換金品"]];
  const tabHtml = `
    <div class="seg-bar v24-filter-tabs" role="tablist" aria-label="素材の分類">
      ${tabs.map(([v, label]) => `<button class="seg-btn ${filter === v ? "is-active" : ""}" data-action="set-material-filter" data-filter="${v}">${label}</button>`).join("")}
    </div>`;
  const owned = data.materials.filter((m) => (p.materials[m.id] || 0) > 0 && (filter === "all" || m.kind === filter));
  const rows = owned.map((m) => {
    const n = p.materials[m.id] || 0;
    const sell = m.kind === "delivery" || m.kind === "valuable"
      ? `${deliverySellPrice(m).toLocaleString("ja-JP")}G`
      : `売却不可（基準 ${m.sellPrice ?? 0}G）`;
    return `
      <div class="pb-row v25-material-row" title="${esc(m.desc || "")}">
        ${m.icon ? renderItemSprite(m.icon, m.id, "vs-icon", m.name) : ""}
        <span class="pb-name">${esc(m.name)} <span class="tag rarity-tag-${m.rarity}">${rarityLabel(m.rarity)}</span><span class="muted pb-sub">${esc(m.desc || "")}</span></span>
        <span class="tag">${m.kind === "delivery" ? "納品品" : m.kind === "valuable" ? "換金品" : "素材"}</span>
        <span class="num pb-count">所持 ${n}</span>
        <span class="num pb-count">${sell}</span>
      </div>`;
  }).join("");
  return `
    <div class="panel" style="grid-column: 1 / -1;">
      <div class="panel-head"><span>素材・納品品・換金品</span><span class="num c-warn">所持金 ${p.gold}G</span></div>
      ${tabHtml}
      <div class="pb-list" data-scroll-key="materials-list">${rows || `<p class="muted pb-empty">表示できる所持品がありません。</p>`}</div>
      <p class="muted" style="font-size:11px; margin:6px 0 0;">素材は鍛造用で売却不可。納品品・換金品の売却は道具屋[売る]へ（売却単価は全章固定）。</p>
    </div>`;
}

// --- 道具屋（売買専用・ポーチ出し入れなし） ---
export function renderShopView(app) {
  const p = app.player;
  const data = app.data;
  const mode = app.shopMode === "sell" ? "sell" : "buy";
  const head = `
    <div class="panel-head">
      <span>道具屋</span>
      <span class="pb-head-btns">
        <button class="btn is-sm" data-action="pouch-edit">ポーチ編成へ</button>
        <span class="num c-warn">所持金 ${p.gold}G</span>
      </span>
    </div>
    <div class="seg-bar seg-bar-shop-mode">
      <button class="seg-btn ${mode === "buy" ? "is-active" : ""}" data-action="set-shop-mode" data-mode="buy">買う</button>
      <button class="seg-btn ${mode === "sell" ? "is-active" : ""}" data-action="set-shop-mode" data-mode="sell">売る</button>
    </div>`;

  if (mode === "buy") {
    // 最上段：ポーチ容量拡張（+1枠ずつ、最大50枠）。費用は段階上昇する。
    const cap = getPouchCapacity(p);
    const upgradeCost = getPouchUpgradeCost(cap);
    const expandRow = upgradeCost !== null
      ? `
      <div class="pb-row shop-row pouch-expand-row">
        <span class="pb-name">ポーチ容量拡張<span class="muted pb-sub">現在 ${cap}枠 → ${cap + 1}枠 (+1)</span></span>
        <span class="pb-btns">
          <button class="btn is-sm is-primary" data-action="buy-pouch-expansion" ${p.gold < upgradeCost ? "disabled" : ""}>拡張 ${upgradeCost.toLocaleString("ja-JP")}G</button>
        </span>
      </div>`
      : `
      <div class="pb-row shop-row pouch-expand-row">
        <span class="pb-name">ポーチ容量拡張（現在 ${MAX_POUCH_CAPACITY}枠 / MAX）</span>
        <span class="pb-btns">
          <button class="btn is-sm is-primary" data-action="buy-pouch-expansion" disabled>最大</button>
        </span>
      </div>`;
    // v1.0.24 買う側カテゴリタブ。分類は consumables.json の category
    // （'heal' | 'support' | 'hinder'）前提。未設定品は「すべて」でのみ出す。
    // 容量拡張行はタブの外で常時表示する。
    const shopBuyFilter = ["all", "heal", "support", "hinder"].includes(app.shopBuyFilter) ? app.shopBuyFilter : "all";
    const shopBuyTabs = [["all", "すべて"], ["heal", "回復"], ["support", "補助"], ["hinder", "妨害"]];
    const shopBuyTabHtml = `
    <div class="seg-bar v24-filter-tabs" role="tablist" aria-label="消耗品の分類">
      ${shopBuyTabs.map(([v, label]) => `<button class="seg-btn ${shopBuyFilter === v ? "is-active" : ""}" data-action="set-shop-buy-filter" data-filter="${v}">${label}</button>`).join("")}
    </div>`;
    const visibleConsumables = sortConsumables(data.consumables).filter((c) => shopBuyFilter === "all" || c.category === shopBuyFilter);
    const itemRows = visibleConsumables.map((c) => {
      const total = p.consumables[c.id] || 0;
      const box = boxCount(p, c.id);
      const unitPrice = consumableBuyPrice(c);
      const locked = (c.unlockChapter || 1) > reachedChapter(p);
      if (locked) {
        return `
      <div class="pb-row shop-row is-locked" style="opacity:.55">
        ${renderItemSprite(c.icon, c.id, "vs-icon", c.name)}
        <span class="pb-name">${esc(c.name)}<span class="muted pb-sub">${esc(c.description)}</span></span>
        <span class="num pb-count">${esc(c.unlockLabel || `${c.unlockChapter}章到達で解禁`)}</span>
        <span class="pb-btns"><button class="btn is-sm" disabled>未解禁</button></span>
      </div>`;
      }
      const maxBuy = Math.min(99, Math.floor(p.gold / unitPrice));
      return `
      <div class="pb-row shop-row">
        ${renderItemSprite(c.icon, c.id, "vs-icon", c.name)}
        <span class="pb-name">${esc(c.name)}<span class="muted pb-sub">${esc(c.description)}</span></span>
        <span class="num pb-count">${unitPrice}G<span class="muted pb-sub">計 ${total} / ボックス ${box}</span></span>
        <span class="pb-btns">
          <button class="btn is-sm" data-action="buy-item" data-id="${c.id}" data-qty="1" ${maxBuy >= 1 ? "" : "disabled"}>1個</button>
          <button class="btn is-sm" data-action="buy-item" data-id="${c.id}" data-qty="5" ${p.gold >= unitPrice * 5 ? "" : "disabled"}>5個</button>
          <button class="btn is-sm is-primary" data-action="buy-item" data-id="${c.id}" data-qty="${maxBuy}" ${maxBuy >= 1 ? "" : "disabled"}>MAX</button>
        </span>
      </div>`;
    }).join("");
    return `
      <div class="panel" style="grid-column: 1 / -1;">
        ${head}
        <div class="pb-list">${expandRow}</div>
        ${shopBuyTabHtml}
        <div class="pb-list">${itemRows || `<p class="muted v24-empty-note">この分類の品は現在ありません。</p>`}</div>
        <p class="muted" style="font-size:11px; margin:6px 0 0;">購入品はすべてアイテムボックスへ格納される。出撃準備はアイテムボックスタブの[ポーチ]の[一括補充]で。</p>
      </div>`;
  }

  const filter = ["consumable", "material", "equip"].includes(app.shopSellFilter) ? app.shopSellFilter : "consumable";
  const filterSeg = `
    <div class="seg-bar seg-bar-box-filter">
      <button class="seg-btn ${filter === "consumable" ? "is-active" : ""}" data-action="set-shop-sell-filter" data-filter="consumable">消耗品</button>
      <button class="seg-btn ${filter === "material" ? "is-active" : ""}" data-action="set-shop-sell-filter" data-filter="material">素材</button>
      <button class="seg-btn ${filter === "equip" ? "is-active" : ""}" data-action="set-shop-sell-filter" data-filter="equip">余剰装備</button>
    </div>`;

  let rows = "";
  if (filter === "consumable") {
    // 売却対象はボックス在庫のみ。ポーチ分は一覧の対象数に含めない。
    rows = sortConsumables(data.consumables)
      .filter((c) => boxCount(p, c.id) > 0)
      .map((c) => {
        const box = boxCount(p, c.id);
        const unit = consumableSellPrice(c, p);
        return `
      <div class="pb-row shop-row">
        ${renderItemSprite(c.icon, c.id, "vs-icon", c.name)}
        <span class="pb-name">${esc(c.name)}<span class="muted pb-sub">ボックス在庫のみ売却可（ポーチ ${countInPouch(p, c.id)}個は対象外）</span></span>
        <span class="num pb-count">${unit}G<span class="muted pb-sub">ボックス ${box}</span></span>
        <span class="pb-btns">
          <button class="btn is-sm" data-action="sell-consumable" data-id="${c.id}" data-qty="1">1個</button>
          <button class="btn is-sm" data-action="sell-consumable" data-id="${c.id}" data-qty="${Math.min(5, box)}" ${box >= 5 ? "" : "disabled"}>5個</button>
          <button class="btn is-sm is-danger" data-action="sell-consumable" data-id="${c.id}" data-qty="${box}">すべて</button>
        </span>
      </div>`;
      }).join("");
  } else if (filter === "material") {
    // v1.0.26 換金品は別枠（固定額面）＋まとめて売る導線。納品品・素材は従来どおり。
    const ownedValuables = data.materials.filter((m) => m.kind === "valuable" && (p.materials[m.id] || 0) > 0);
    const valuableTotal = ownedValuables.reduce((sum, m) => sum + deliverySellPrice(m) * (p.materials[m.id] || 0), 0);
    const valuableRows = ownedValuables.map((m) => {
      const n = p.materials[m.id] || 0;
      return `
      <div class="pb-row shop-row">
        ${renderItemSprite(m.icon, m.id, "vs-icon", m.name)}
        <span class="pb-name">${esc(m.name)} <span class="tag rarity-tag-${m.rarity}">${rarityLabel(m.rarity)}</span><span class="muted pb-sub">換金品（全章固定額面）</span></span>
        <span class="num pb-count">${deliverySellPrice(m).toLocaleString("ja-JP")}G</span>
        <span class="num pb-count">${n}</span>
        <span class="pb-btns">
          <button class="btn is-sm" data-action="sell-delivery" data-id="${m.id}" data-qty="1">1個</button>
          <button class="btn is-sm" data-action="sell-delivery" data-id="${m.id}" data-qty="${Math.min(5, n)}" ${n >= 5 ? "" : "disabled"}>5個</button>
          <button class="btn is-sm is-danger" data-action="sell-delivery" data-id="${m.id}" data-qty="${n}">すべて</button>
        </span>
      </div>`;
    }).join("");
    const valuableSection = ownedValuables.length ? `
      <div class="pb-row shop-row">
        <span class="pb-name"><strong>換金品</strong><span class="muted pb-sub">宝箱などで入手。額面どおり全章固定で売却できる</span></span>
        <span class="num pb-count">合計 ${valuableTotal.toLocaleString("ja-JP")}G</span>
        <span class="pb-btns"><button class="btn is-sm is-primary" data-action="sell-valuables-all">換金品をまとめて売る</button></span>
      </div>${valuableRows}` : "";
    rows = valuableSection + data.materials
      .filter((m) => m.kind !== "valuable" && (p.materials[m.id] || 0) > 0)
      .map((m) => {
        const n = p.materials[m.id] || 0;
        if (m.kind !== "delivery") {
          return `
      <div class="pb-row shop-row">
        <span class="pb-name">${esc(m.name)} <span class="tag rarity-tag-${m.rarity}">${rarityLabel(m.rarity)}</span><span class="muted pb-sub">鍛造素材</span></span>
        <span class="num pb-count muted">売却不可</span>
        <span class="num pb-count">${n}</span>
      </div>`;
        }
        return `
      <div class="pb-row shop-row">
        <span class="pb-name">${esc(m.name)} <span class="tag rarity-tag-${m.rarity}">${rarityLabel(m.rarity)}</span><span class="muted pb-sub">納品品</span></span>
        <span class="num pb-count">${deliverySellPrice(m)}G</span>
        <span class="num pb-count">${n}</span>
        <span class="pb-btns">
          <button class="btn is-sm" data-action="sell-delivery" data-id="${m.id}" data-qty="1">1個</button>
          <button class="btn is-sm" data-action="sell-delivery" data-id="${m.id}" data-qty="${Math.min(5, n)}" ${n >= 5 ? "" : "disabled"}>5個</button>
          <button class="btn is-sm is-danger" data-action="sell-delivery" data-id="${m.id}" data-qty="${n}">すべて</button>
        </span>
      </div>`;
      }).join("");
  } else {
    const equippedUids = new Set(Object.values(p.equips || {}).filter(Boolean));
    rows = (p.inventory || [])
      .filter((inst) => !equippedUids.has(inst.uid))
      .map((inst) => {
        const res = resolveEquipmentInstance(inst, data);
        const base = data.byId.equipments[inst.baseId];
        const enhanceLv = res?.enhanceLv ?? Math.max(0, Math.floor(inst.enhanceLv || 0));
        const name = res ? res.name : `${inst.name || inst.baseId}${enhanceLv > 0 ? ` +${enhanceLv}` : ""}`;
        const price = inst.sellPrice ?? base?.sellPrice ?? 50;
        const needConfirm = enhanceLv >= 1 || (base?.tier ?? 0) >= EQUIP_SELL_CONFIRM_TIER;
        return `
      <div class="pb-row shop-row">
        ${renderItemSprite(base?.icon, `slot_${res?.slot || inst.slot}`, "vs-icon", name)}
        <span class="pb-name">${esc(name)}${inst.locked ? ` <span class="tag">ロック中</span>` : ""}<span class="muted pb-sub">${esc(SLOT_LABELS[res?.slot || inst.slot] || "")}${needConfirm ? "・売却時に確認あり" : ""}</span></span>
        <span class="num pb-count">${price}G</span>
        <span class="pb-btns">
          <button class="btn is-sm is-danger" data-action="sell-equip" data-uid="${esc(inst.uid)}" ${inst.locked ? "disabled" : ""}>売る</button>
        </span>
      </div>`;
      }).join("");
  }
  if (!rows) rows = `<p class="muted pb-empty">売却できるものがありません。</p>`;

  return `
    <div class="panel" style="grid-column: 1 / -1;">
      ${head}
      ${filterSeg}
      <div class="pb-list" data-scroll-key="shop-sell-list">${rows}</div>
      <p class="muted" style="font-size:11px; margin:6px 0 0;">ポーチ内の消耗品と装備中の武具は売却リストに出ない。強化済み・高Tier装備は確認ダイアログを挟む。</p>
    </div>`;
}

function renderEquipmentPanel(app) {
  const p = app.player;
  const data = app.data;
  const equippedUids = new Set(Object.values(p.equips || {}).filter(Boolean));
  const slotOrder = (slot) => {
    const i = EQUIP_SLOTS.indexOf(slot === "armor" ? "body" : slot);
    return i < 0 ? EQUIP_SLOTS.length : i;
  };
  const items = [...(p.inventory || [])].sort((a, b) => {
    const bySlot = slotOrder(a.slot) - slotOrder(b.slot);
    if (bySlot) return bySlot;
    return Number(equippedUids.has(b.uid)) - Number(equippedUids.has(a.uid));
  });

  const rows = items
    .map((inst) => {
      const res = resolveEquipmentInstance(inst, data);
      const slot = res?.slot || (inst.slot === "armor" ? "body" : inst.slot);
      const rarity = res?.rarity || inst.rarity || "common";
      const enhanceLv = res?.enhanceLv ?? Math.max(0, Math.floor(inst.enhanceLv || 0));
      // resolveEquipmentInstance の name は強化値を末尾に付ける。解決できない旧個体は素の名前＋強化値。
      const name = res ? res.name : `${inst.name || inst.baseId}${enhanceLv > 0 ? ` +${enhanceLv}` : ""}`;
      const stats = res ? fmtStatsInline(res.stats) : "";
      return `
      <tr>
        <td><strong>${esc(name)}</strong>${equippedUids.has(inst.uid) ? ` <span class="tag is-hp">装備中</span>` : ""}${stats ? `<div class="muted num" style="font-size:11px;">${esc(stats)}</div>` : ""}</td>
        <td>${esc(SLOT_LABELS[slot] || slot || "—")}</td>
        <td><span class="tag rarity-tag-${rarity}">${rarityLabel(rarity)}</span></td>
        <td class="num">${enhanceLv > 0 ? `+${enhanceLv}` : "—"}</td>
      </tr>`;
    })
    .join("");

  return `
    <div class="panel">
      <div class="panel-head"><span>所持装備（${items.length}点）</span><span class="muted" style="font-size:11px;">付け替えは装備タブ、強化は鍛冶屋</span></div>
      ${items.length
        ? `<table class="data-table"><thead><tr><th>装備</th><th>部位</th><th>レアリティ</th><th>強化</th></tr></thead><tbody>${rows}</tbody></table>`
        : `<p class="muted" style="font-size:12px;">所持装備がありません。鍛冶屋で素材を使って鍛造しよう。</p>`}
    </div>`;
}
