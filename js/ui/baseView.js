import { cleanTraitText, elementChip, esc, fmtStatsInline, rarityLabel, sortConsumables, weaponTypeLabel } from "./common.js";
import { isMapCleared, isMapUnlocked, isVirtualUnlocked, VIRTUAL_BOSS_IDS, virtualClearKey } from "../expedition.js";
import { SLOT_LABELS } from "../growth.js";
import { renderItemSprite } from "./svgAssets.js";
import { renderEnemyVisual } from "./enemySvg.js";

const CHAPTER_NAMES = { 1: "鉄と砲火の要塞", 2: "霧雨の古戦場", 3: "腐食の廃都", 4: "紅蓮の狂宴場", 5: "白銀の刻印炉", 6: "凍てつく記録廊", 7: "黒鉄の英霊墓", 8: "黄金の秤宮", 9: "幾何学の門", 10: "白紙の玉座" };

const CODEX_CATEGORIES = [
  { id: "enemies", label: "敵" },
  { id: "consumables", label: "アイテム" },
  { id: "equipments", label: "装備" },
  { id: "offhand", label: "オフハンド" },
  { id: "materials", label: "素材" },
];

export function renderBaseView(app) {
  const p = app.player;
  const data = app.data;
  const CHAPTER_OBJECTIVES = [
    { bossId: "mob_boss_halphas", asset: "boss_halphas", chapter: 1, chapterName: "鉄と砲火の要塞", bossName: "工兵長・魔将『ハルファス』", desc: "ストーリーダンジョンを順に踏破し、素材でバルドの工房の耐爆・破甲装備を鍛造・強化して最深部へ挑め。" },
    { bossId: "mob_boss_forneus", asset: "boss_forneus", chapter: 2, chapterName: "霧雨の古戦場", bossName: "予見の軍師・魔将『エリゴス』", desc: "定石で戦う者は刃を合わせる前に詰まされる。サブスキル構成で軍師の予見を狂わせ、観戦台へ挑め。" },
    { bossId: "mob_boss_buer", asset: "boss_buer", chapter: 3, chapterName: "腐食の廃都", bossName: "剪定官・魔将『バティン』", desc: "剪定区の奥、隔離塔の最上層へ。毒と腐食への備えを整え、剪定官の浄化を拒め。" },
    { bossId: "mob_boss_gaap", asset: "boss_gaap", chapter: 4, chapterName: "紅蓮の狂宴場", bossName: "狂乱の魔将『アンドラス』", desc: "理性を焼く瘴気の闘技場へ。灼熱への備えと正気を保ち、紅蓮の玉座へ挑め。" },
    { bossId: "mob_boss_gremory", asset: "boss_gremory", chapter: 5, chapterName: "白銀の刻印炉", bossName: "鋳造官・魔将『マルファス』", desc: "相棒レオンを奪われた第一刻印炉へ。灼熱と封印への備えを整え、慈悲の鋳型を否定せよ。" },
    { bossId: "mob_boss_andras", asset: "boss_andras", chapter: 6, chapterName: "凍てつく記録廊", bossName: "書記官・魔将『フォルネウス』", desc: "千年前の歴史が凍る記録廊へ。凍傷への備えを整え、零度の記録中枢へ挑め。" },
    { bossId: "mob_boss_asmodeus", asset: "boss_asmodeus", chapter: 7, chapterName: "黒鉄の英霊墓", bossName: "孤高の武人・魔将『キマリス』", desc: "武人たちの墓場へ。決闘の石橋で刻印兵レオンの鎖を断ち、英霊の祭壇で孤高の武人と対峙せよ。" },
    { bossId: "mob_boss_belial", asset: "boss_belial", chapter: 8, chapterName: "黄金の秤宮", bossName: "調停の宰相・魔将『パイモン』", desc: "幸福な檻、王都の秤宮へ。混乱への備えを整え、数百万人の穏やかな眠りへの問いに応えよ。" },
    { bossId: "mob_boss_bael", asset: "boss_bael", chapter: 9, chapterName: "幾何学の門", bossName: "律法の番人・魔将『ベリアル』", desc: "世界のルールそのものを捻じ曲げる最終防衛線へ。剥離への備えを整え、幾何学の天門を開け。" },
    { bossId: "mob_boss_nameless_king", asset: "boss_nameless_king", chapter: 10, chapterName: "白紙の玉座", bossName: "調停の魔神王『アスモダイ』", desc: "幾何学の玉座へ。忘却への備えと最終装備を整え、完全なる秩序に不完全な自由を示せ。" },
  ];
  const nextObjective = CHAPTER_OBJECTIVES.find((o) => !p.defeatedEnemies?.[o.bossId]);
  const chapter1Cleared = data.maps.filter((m) => (m.act || 1) === 1 && isMapCleared(m, p)).length;
  const chapter1Next = nextObjective?.chapter === 1
    ? chapter1Cleared === 0 ? "次にやること：探索で素材を集める"
      : chapter1Cleared < 4 ? "次にやること：鍛冶屋で武器を作り、ポーチを補充する"
      : "次にやること：食事とポーチを整えてハルファスへ挑む"
    : "";
  const objective = nextObjective
    ? { asset: nextObjective.asset, chapter: nextObjective.chapter, head: `作戦盤 — 第${nextObjective.chapter}章：${nextObjective.chapterName}`, tag: "現在の作戦目標", title: `${nextObjective.bossName}の解体`, desc: nextObjective.desc, ready: false }
    : { asset: "boss_nameless_king", head: "作戦盤 — 第10章：白紙の玉座", tag: "全章踏破済み", title: "調停の魔神王『アスモダイ』の解体", desc: "幾何学結界は砕け、刻印は消えた。白紙の玉座は静まり返っている。", ready: true };

  const mapSummary = data.maps
    .map((m) => {
      const visited = p.visitedMaps.includes(m.id);
      const cleared = isMapCleared(m, p);
      const unlocked = isMapUnlocked(m, p);
      const stepLabels = m.steps.map((s) => String(s.label).replace("(BOSS: ", "（魔将：").replace(/BOSS/g, "魔将")).join(" → ");
      return `
      <div class="card">
        <div style="display:flex; justify-content:space-between; gap:6px; font-weight:700;">
          <span><span class="tag is-strong num">${esc(m.storyNo || "")}</span> ${esc(m.name)}${cleared ? ` <span class="tag is-clear">CLEAR</span>` : unlocked ? "" : ` <span class="tag is-danger">未解放</span>`}</span>
          <span class="tag ${visited ? "is-hp" : ""}">推奨Lv.${m.recommendedLv}${visited ? "・踏査済" : ""}</span>
        </div>
        ${m.focusLabel ? `<div style="font-size:11px; color:var(--c-warn); margin-top:2px;">${esc(m.focusLabel)}</div>` : ""}
        <div class="muted" style="font-size:11px; margin-top:4px;">${esc(stepLabels)}</div>
      </div>`;
    })
    .join("");

  return `
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head"><span>${esc(objective.head)}</span></div>
        <div class="card ${objective.ready ? "is-ready" : "is-selected"}">
          <div style="display:flex; gap:10px; align-items:center;">
            ${renderEnemyVisual({ asset: objective.asset, lv: (objective.chapter || 10) * 7 }, "vs-md")}
            <div>
              <div class="tag ${objective.ready ? "is-hp" : "is-danger"}">${esc(objective.tag)}</div>
              <div style="font-weight:700; margin-top:4px;">${esc(objective.title)}</div>
              <div class="muted" style="font-size:12px;">${esc(objective.desc)}</div>
              ${chapter1Next ? `<div style="font-size:12px; font-weight:700; margin-top:4px;">${esc(chapter1Next)}</div>` : ""}
            </div>
          </div>
        </div>

        <div class="panel-head" style="margin-top:12px;"><span>主職／サブ変更</span><span class="num muted">所持金 ${p.gold.toLocaleString("ja-JP")}G</span></div>
        <div class="card">
          <div style="font-size:12px;" class="muted">変更すると、そのラインに振ったSPは全て戻ります。育成タブで振り直してください。</div>
          <div class="btn-row" style="margin-top:6px; align-items:center;">
            <select id="change-main-job" class="input" aria-label="変更先の主職">${data.skillLines.filter((l) => l.category === "main").map((l) => `<option value="${l.id}" ${l.id === p.mainJobId ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
            <button class="btn is-sm" data-action="change-main-job">主職変更 100,000G</button>
          </div>
          ${(p.subLineIds || []).map((sid, i) => `
          <div class="btn-row" style="margin-top:6px; align-items:center;">
            <select id="change-sub-${i}" class="input" aria-label="変更先のサブ${i + 1}">${data.subLines.map((l) => `<option value="${l.id}" ${l.id === sid ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
            <button class="btn is-sm" data-action="change-sub-line" data-index="${i}">サブ${i + 1}変更 50,000G</button>
          </div>`).join("")}
          ${app.jobChangeMsg ? `<p class="item-msg" role="status">${esc(app.jobChangeMsg)}</p>` : ""}
        </div>


        <div class="panel-head" style="margin-top:12px;"><span>仮想戦闘 — 古代の記録装置</span><span class="num muted">クリア後</span></div>
        ${isVirtualUnlocked(p) ? `
        <div class="card">
          <div style="font-size:12px;" class="muted">集落の隅で、古代の記録装置が静かに回り続けている。倒した魔将たちの戦闘記録を再現する装置らしい。敗れても何も失わず、ポーチの消費も戻る。報酬は金が中心で、初回記録では素材も多めに出る。</div>
          <div class="btn-row" style="margin-top:6px; align-items:center;">
            <select id="virtual-boss-select" class="input" aria-label="再戦する魔将">${VIRTUAL_BOSS_IDS.map((id) => { const e = data.byId.enemies[id]; const n = p.virtualRecords?.clears?.[virtualClearKey(id, "normal")] || 0; const h = p.virtualRecords?.clears?.[virtualClearKey(id, "enhanced")] || 0; return `<option value="${id}">${esc(e?.name || id)}（Lv.${e?.lv ?? "?"}）${n || h ? ` 記録 ${n}/${h}` : ""}</option>`; }).join("")}</select>
          </div>
          <div class="btn-row" style="margin-top:6px;">
            <button class="btn is-sm" data-action="virtual-start-single" data-tier="normal">個別再戦・本編同等</button>
            <button class="btn is-sm is-primary" data-action="virtual-start-single" data-tier="enhanced">個別再戦・強化版（HP200%・攻撃130%）</button>
            <button class="btn is-sm is-danger" data-action="virtual-start-rush">連続記録11体・強化版</button>
          </div>
          <div class="muted num" style="font-size:12px; margin-top:6px;">連続記録の最高到達 ${p.virtualRecords?.rushBest || 0}/11体・完走 ${p.virtualRecords?.rushClears || 0}回（完走ボーナス30,000G）。HP・MP・ポーチは持ち越し。</div>
          ${app.virtualMsg ? `<p class="item-msg" role="status">${esc(app.virtualMsg)}</p>` : ""}
        </div>` : `
        <div class="card"><div class="muted" style="font-size:12px;">？？？ — 集落の隅で、止まったままの古代装置が眠っている。何を記録していたのかは分からない。</div></div>`}

        <div class="panel-head" style="margin-top:12px;"><span>探索ルート一覧（ストーリー）</span><button class="btn is-sm" data-action="open-help">手引き</button></div>
        ${mapSummary}
      </div>

      <div class="panel">
        ${renderCodex(app)}
      </div>
    </div>
  `;
}

// 図鑑（v1.0.24）：敵／アイテム／装備／オフハンド／素材。収集済み判定は player.codexSeen が正で、
// 描画時点の所持・撃破済みも合流させる（同期タイミングに依存しない表示にするため）。
// 未収集は名前・絵・詳細を伏せ、検索にも一致させない。
function codexState(app) {
  const p = app.player;
  const data = app.data;
  const seen = {
    enemies: new Set(p.codexSeen?.enemies || []),
    consumables: new Set(p.codexSeen?.consumables || []),
    equipments: new Set(p.codexSeen?.equipments || []),
    offhand: new Set(p.codexSeen?.equipments || []),
    materials: new Set(p.codexSeen?.materials || []),
  };
  for (const [id, n] of Object.entries(p.defeatedEnemies || {})) if (n > 0) seen.enemies.add(id);
  for (const [id, qty] of Object.entries(p.consumables || {})) if (qty > 0) seen.consumables.add(id);
  for (const id of p.pouch || []) seen.consumables.add(id);
  for (const inst of p.inventory || []) if (inst?.baseId) { seen.equipments.add(inst.baseId); seen.offhand.add(inst.baseId); }
  for (const [id, qty] of Object.entries(p.materials || {})) if (qty > 0) seen.materials.add(id);
  const masters = {
    enemies: data.enemies || [],
    consumables: sortConsumables(data.consumables || []),
    equipments: (data.equipments || []).filter((x) => x.slot !== "offhand"),
    offhand: (data.equipments || []).filter((x) => x.slot === "offhand"),
    materials: data.materials || [],
  };
  // v1.1.13：拠点タブを開いた直後は入口だけを出し、カテゴリ選択後に
  // そのカテゴリだけを描画する。未選択・不正値は閉じた状態（null）として扱う。
  const category = CODEX_CATEGORIES.some((c) => c.id === app.codexCategory) ? app.codexCategory : null;
  const query = String(app.codexQuery || "").trim().toLowerCase();
  return { seen, masters, category, query };
}

// 図鑑の結果リストだけを描画する（v1.0.25 IME対策：検索入力時は
// 画面全体を再描画せず、この部分だけを差し替えてフォーカスを守る）。
export function renderCodexBody(app) {
  const { seen, masters, category, query } = codexState(app);
  if (!category) return "";
  return category === "enemies"
    ? renderCodexEnemies(app, seen.enemies, query)
    : renderCodexItems(app, category, masters[category], seen[category], query, seen.enemies);
}

function renderCodex(app) {
  const { seen, masters, category } = codexState(app);
  const collectedOf = (cat) => masters[cat].filter((it) => seen[cat].has(it.id)).length;
  const tabs = CODEX_CATEGORIES.map((c) => `
    <button type="button" class="btn is-sm v24-codex-tab ${c.id === category ? "is-primary is-active" : ""}"
      data-action="set-codex-category" data-category="${c.id}" data-id="${c.id}"
      aria-pressed="${c.id === category}">${c.label} <span class="num">${collectedOf(c.id)}/${masters[c.id].length}</span></button>`).join("");
  if (!category) {
    return `
    <div class="panel-head"><span>図鑑</span><span class="tag">カテゴリを選択</span></div>
    <div class="v24-codex-tabs" role="tablist" aria-label="図鑑カテゴリ">${tabs}</div>
    <p class="muted v24-codex-empty">カテゴリを選ぶと図鑑を開きます。</p>`;
  }
  return `
    <div class="panel-head"><span>図鑑</span><span class="tag num">収集 ${collectedOf(category)}/${masters[category].length}</span></div>
    <div class="v24-codex-tabs" role="tablist" aria-label="図鑑カテゴリ">${tabs}</div>
    <div class="v24-codex-search-row">
      <input id="codex-search" class="input v24-codex-search" type="search" value="${esc(app.codexQuery || "")}"
        placeholder="収集済みの名前で検索" autocomplete="off" aria-label="図鑑検索" />
    </div>
    <div class="v24-codex-body" id="codex-body">${renderCodexBody(app)}</div>`;
}

function codexMatches(query, ...texts) {
  if (!query) return true;
  return texts.some((t) => String(t || "").toLowerCase().includes(query));
}

function renderCodexUnknown(note) {
  return `<div class="card v24-codex-card is-unknown">
    <div class="v24-codex-unknown-visual" aria-hidden="true">？</div>
    <div class="v24-codex-card-main">
      <div class="v24-codex-name muted">？？？</div>
      <div class="muted v24-codex-detail">${esc(note)}</div>
    </div>
  </div>`;
}

// 敵：従来のモンスター図鑑（章別折りたたみ・区分／Lv／ドロップ表）を維持し、
// 未遭遇だけ伏せ字にする。検索中は章をまたいだ平坦な結果一覧にする。
function renderCodexEnemies(app, seenSet, query) {
  const data = app.data;
  const chapterOf = {};
  for (const m of data.maps) {
    const ch = Number(String(m.storyNo || "1-1").split("-")[0]) || 1;
    for (const st of m.steps || []) for (const enc of st.encounters || []) chapterOf[enc.enemyId] ??= ch;
  }
  const enemyPlaces = {};
  for (const m of data.maps) {
    for (const st of m.steps || []) for (const enc of st.encounters || []) {
      (enemyPlaces[enc.enemyId] ||= []).push(`${m.storyNo} ${m.name}`);
    }
  }
  for (const e of data.enemies) {
    if (!e.labyrinth) continue;
    enemyPlaces[e.id] = [e.isBoss ? "古代竜と精霊の迷宮・最奥（主）"
      : e.labyrinth.elementSpecial ? "古代竜と精霊の迷宮・ボス前の三体戦"
      : "古代竜と精霊の迷宮・通常戦"];
  }
  const rowOf = (e) => {
    if (!seenSet.has(e.id)) return renderCodexUnknown("未遭遇");
    const drops = (e.drops || []).map((d) => {
      const mat = data.byId.materials[d.itemId];
      return `${esc(mat?.name || d.itemId)} ${Math.round(d.baseRate * 100)}%`;
    }).join(" / ") || "なし";
    const kind = e.labyrinth ? (e.isBoss ? "迷宮の主" : e.labyrinth.elementSpecial ? "迷宮・属性特化" : "迷宮") : e.isChapterBoss || e.id === "mob_leon" ? "章ボス" : e.isBoss ? "中ボス" : "通常"; // B-28：明示フラグ
    const statusLabels = { poison: "毒", burn: "灼熱", frost: "凍傷", pressure: "重圧", confusion: "混乱", peel: "剥離", oblivion: "忘却", seal: "封印", stun: "スタン", blind: "盲目", sleep: "睡眠", curse: "呪い", gale: "風圧" };
    const resists = Object.entries(e.statusRes || {}).filter(([, v]) => v > 0).map(([k, v]) => `${statusLabels[k] || k}耐性${Math.round(v * 100)}%`);
    if (e.delayRes > 0) resists.push(`遅延耐性${Math.round(e.delayRes * 100)}%`);
    if (e.magicResist > 0) resists.push(`魔法耐性${Math.round(e.magicResist * 100)}%`);
    const dangers = [...new Set((e.skills || []).flatMap((s) => [
      s.isHeavy ? "強撃" : "", s.barrierPierce ? "障壁貫通" : "", s.sureHit ? "必中" : "",
      s.kind === "heal" ? "回復" : "", s.kind === "dispel" ? "強化解除" : "", s.kind === "charge" ? "タメ予兆" : "",
      /毒|灼熱|凍傷|重圧|混乱|剥離|忘却|封印|スタン/.test(s.intent || "") ? "状態異常" : "",
    ]).filter(Boolean))];
    return `<div class="card v24-codex-card">
      ${renderEnemyVisual(e, "vs-sm", { lazy: true })}
      <div class="v24-codex-card-main">
        <div class="v24-codex-name">${esc(e.name)} <span class="tag">${kind}</span> <span class="num muted">${e.labyrinth ? `Lv.${e.lv}帯〜` : `Lv.${e.lv}`}</span></div>
        <div class="muted v24-codex-detail">${esc(e.tag)}</div>
        <div class="v24-codex-detail">出現: ${esc([...new Set(enemyPlaces[e.id] || [])].join(" / ") || "不明")}</div>
        <div class="v24-codex-detail">ドロップ: ${drops}</div>
        <div class="v24-codex-detail">属性: ${elementChip(e.elementWeak, "弱点")}${elementChip(e.elementResist, "耐性")}</div>
        <div class="v24-codex-detail">耐性: ${resists.length ? esc(resists.join(" / ")) : "特になし"}　危険行動: ${dangers.length ? esc(dangers.join(" / ")) : "特になし"}</div>
      </div>
    </div>`;
  };

  if (query) {
    const hits = data.enemies.filter((e) => seenSet.has(e.id) && codexMatches(query, e.name, e.tag));
    return hits.length
      ? `<div class="muted v24-codex-hit-count">該当 ${hits.length}件（未遭遇は検索対象外）</div>${hits.map(rowOf).join("")}`
      : `<p class="muted v24-codex-empty">該当なし（未遭遇の敵は検索対象外）</p>`;
  }

  const chaptersHtml = Array.from({ length: 10 }, (_, i) => i + 1).map((chapter) => {
    const list = data.enemies.filter((e) => chapterOf[e.id] === chapter);
    const got = list.filter((e) => seenSet.has(e.id)).length;
    return `<details class="v24-codex-chapter" data-details-key="codex-enemies-${chapter}"><summary class="v24-codex-chapter-summary">第${chapter}章：${esc(CHAPTER_NAMES[chapter] || "")}（${got}/${list.length}体）</summary>${list.map(rowOf).join("")}</details>`;
  }).join("");
  // v1.1.17：迷宮敵50体（パッシブ側25・アクティブ側25）を章の後に並べる。
  // 開示は従来どおり撃破基準（未撃破は伏せ字・検索対象外）。
  const labyrinthHtml = [["passive", "精霊側"], ["active", "古代竜側"]].map(([side, label]) => {
    const list = data.enemies
      .filter((e) => e.labyrinth?.side === side)
      .sort((a, b) => (a.labyrinth.number || 0) - (b.labyrinth.number || 0));
    const got = list.filter((e) => seenSet.has(e.id)).length;
    return `<details class="v24-codex-chapter" data-details-key="codex-enemies-labyrinth-${side}"><summary class="v24-codex-chapter-summary">古代竜と精霊の迷宮・${label}（${got}/${list.length}体）</summary>${list.map(rowOf).join("")}</details>`;
  }).join("");
  return chaptersHtml + labyrinthHtml;
}

// 素材の入手先（v1.1.14）：敵ドロップ／採取／宝箱／依頼報酬／換金品の補助導線を
// データから逆引きする。未撃破の敵は名前・出現場所を出さず体数だけ示す。
const VALUABLE_KINDS_BY_RANK = {
  wood: ["copper_coin", "silver_coin"],
  silver: ["copper_coin", "silver_coin", "gold_coin", "silver_bar"],
  gold: ["silver_coin", "gold_coin", "silver_bar", "gold_bar"],
};
const TREASURE_RANK_LABELS = { wood: "木箱", silver: "銀箱", gold: "金箱" };

function materialSourceInfo(app, mat, seenEnemies) {
  const data = app.data;
  const lines = [];
  const searchTexts = [];
  const enemyPlaces = {};
  for (const m of data.maps) {
    for (const st of m.steps || []) for (const enc of st.encounters || []) {
      (enemyPlaces[enc.enemyId] ||= new Set()).add(`${m.storyNo} ${m.name}`);
    }
  }

  // 敵ドロップ
  const droppers = (data.enemies || [])
    .map((e) => ({ e, drop: (e.drops || []).find((d) => d.itemId === mat.id) }))
    .filter(({ drop }) => drop);
  const seenDroppers = droppers.filter(({ e }) => seenEnemies.has(e.id));
  const unseenCount = droppers.length - seenDroppers.length;
  if (droppers.length) {
    const parts = seenDroppers.map(({ e, drop }) => {
      const places = [...(enemyPlaces[e.id] || [])].join("・");
      searchTexts.push(e.name, places);
      return `${e.name}（${Math.round(drop.baseRate * 100)}%${places ? `／${places}` : ""}）`;
    });
    if (unseenCount > 0) parts.push(`未遭遇の敵${unseenCount}体（撃破すると名前が出ます）`);
    lines.push({ label: "ドロップ", text: parts.join("、") });
  }

  // 採取（分岐の資材漁り）
  const gatherMaps = (data.maps || []).filter((m) => (m.scavengePool || []).includes(mat.id));
  if (gatherMaps.length) {
    const places = gatherMaps.map((m) => `${m.storyNo} ${m.name}`);
    searchTexts.push(...places);
    lines.push({ label: "採取", text: places.join("、") });
  }

  if (mat.kind === "valuable") {
    // 換金品：宝箱（ランク別テーブル）＋採取のレア枠＋ボス補助ドロップ。
    const kind = Object.values(VALUABLE_KINDS_BY_RANK).flat()
      .find((k) => mat.id.startsWith(`val_${k}_`));
    const ranks = Object.entries(VALUABLE_KINDS_BY_RANK)
      .filter(([, kinds]) => kinds.includes(kind)).map(([rank]) => rank);
    const parts = [`宝箱（${ranks.map((r) => TREASURE_RANK_LABELS[r]).join("・")}）`];
    if (ranks.includes("wood")) parts.push("採取のレア枠（4%・木箱テーブル）", "中ボスの補助ドロップ（8%・木箱テーブル）");
    if (ranks.includes("silver")) parts.push("章ボスの補助ドロップ（15%・銀箱テーブル）");
    lines.push({ label: "入手先", text: parts.join("、") });
    searchTexts.push("宝箱", "換金品");
  } else if (droppers.length || gatherMaps.length) {
    // 宝箱の素材枠は、その章の敵ドロップ＋採取プールから抽選される。
    const chapters = new Set();
    for (const m of gatherMaps) chapters.add(m.act || Number(String(m.storyNo).split("-")[0]));
    for (const { e } of droppers) {
      for (const m of data.maps) {
        if ((m.steps || []).some((st) => (st.encounters || []).some((enc) => enc.enemyId === e.id))) {
          chapters.add(m.act || Number(String(m.storyNo).split("-")[0]));
        }
      }
    }
    if (chapters.size) {
      lines.push({ label: "宝箱", text: `${[...chapters].sort((a, b) => a - b).map((c) => `第${c}章`).join("・")}の宝箱からも出ることがある` });
    }
  }

  // 依頼報酬（現行データに素材報酬はないが、将来追加されても拾う）
  const questRewards = (data.quests || []).filter((q) => {
    const r = q.rewards?.materials;
    return r && (Array.isArray(r) ? r.includes(mat.id) : mat.id in r);
  });
  if (questRewards.length) {
    lines.push({ label: "依頼報酬", text: questRewards.map((q) => q.title).join("、") });
    searchTexts.push(...questRewards.map((q) => q.title));
  }

  if (!lines.length) lines.push({ label: "入手先", text: "不明（データ上の入手経路がありません）" });
  return { lines, searchTexts };
}

function renderCodexItems(app, category, master, seenSet, query, seenEnemies = new Set()) {
  const unknownNote = { consumables: "未取得", equipments: "未取得", offhand: "未取得", materials: "未取得" }[category];
  const searchTexts = (it) => category === "consumables"
    ? [it.name, it.shortName, it.description]
    : category === "equipments" || category === "offhand"
      ? [it.name, SLOT_LABELS[it.slot], it.slot === "weapon" ? weaponTypeLabel(it) : "", it.flavor]
      : [it.name, it.desc, ...materialSourceInfo(app, it, seenEnemies).searchTexts];

  const rowOf = (it) => {
    if (!seenSet.has(it.id)) return renderCodexUnknown(unknownNote);
    if (category === "consumables") {
      return `<div class="card v24-codex-card">
        ${renderItemSprite(it.icon, it.id, "v24-codex-icon", it.name)}
        <div class="v24-codex-card-main">
          <div class="v24-codex-name">${esc(it.name)} <span class="num muted">${it.price}G</span>${(it.unlockChapter || 1) > 1 ? ` <span class="tag">${it.unlockChapter}章到達で解禁</span>` : ""}</div>
          <div class="muted v24-codex-detail">${esc(it.description)}</div>
        </div>
      </div>`;
    }
    if (category === "equipments" || category === "offhand") {
      const traits = (it.traits || []).map((t) => `<span class="tag is-mp">${esc(cleanTraitText(t.label || t.short))}</span>`).join("");
      return `<div class="card v24-codex-card">
        ${renderItemSprite(it.icon, `slot_${it.slot}`, "v24-codex-icon", it.name)}
        <div class="v24-codex-card-main">
          <div class="v24-codex-name">${esc(it.name)} <span class="tag rarity-tag-${esc(it.rarity || "common")}">${rarityLabel(it.rarity)}</span></div>
          <div class="v24-codex-detail">${esc(SLOT_LABELS[it.slot] || it.slot)}${it.slot === "weapon" ? `・${esc(weaponTypeLabel(it))}` : ""}・Tier ${it.tier ?? 0}${fmtStatsInline(it.stats) ? `・${esc(fmtStatsInline(it.stats))}` : ""}</div>
          ${traits ? `<div class="v24-codex-detail">${traits}</div>` : ""}
          ${it.flavor ? `<div class="muted v24-codex-detail">${esc(it.flavor)}</div>` : ""}
        </div>
      </div>`;
    }
    return `<div class="card v24-codex-card">
      ${it.icon ? renderItemSprite(it.icon, it.id, "v24-codex-icon", it.name) : `<div class="v24-codex-glyph" aria-hidden="true">${esc(String(it.name || "？").charAt(0))}</div>`}
      <div class="v24-codex-card-main">
        <div class="v24-codex-name">${esc(it.name)} <span class="tag rarity-tag-${esc(it.rarity || "common")}">${rarityLabel(it.rarity)}</span> <span class="tag">${it.kind === "delivery" ? "納品品" : it.kind === "valuable" ? "換金品" : "鍛造素材"}</span>${it.kind === "valuable" ? ` <span class="num muted">売値 ${(it.sellPrice || 0).toLocaleString("ja-JP")}G</span>` : ""}</div>
        <div class="muted v24-codex-detail">${esc(it.desc)}</div>
        ${materialSourceInfo(app, it, seenEnemies).lines.map((l) =>
          `<div class="v24-codex-detail v24-codex-source"><span class="v24-codex-source-label">${esc(l.label)}：</span>${esc(l.text)}</div>`).join("")}
      </div>
    </div>`;
  };

  if (query) {
    const hits = master.filter((it) => seenSet.has(it.id) && codexMatches(query, ...searchTexts(it)));
    return hits.length
      ? `<div class="muted v24-codex-hit-count">該当 ${hits.length}件（未取得は検索対象外）</div>${hits.map(rowOf).join("")}`
      : `<p class="muted v24-codex-empty">該当なし（未取得は検索対象外）</p>`;
  }
  return master.map(rowOf).join("");
}
