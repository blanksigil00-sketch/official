import { esc } from "./common.js";
import { isMapCleared, isMapUnlocked } from "../expedition.js";
import { renderVisualSlot } from "./svgAssets.js";
import { renderEnemyVisual } from "./enemySvg.js";

export function renderBaseView(app) {
  const p = app.player;
  const data = app.data;
  const readSet = new Set(p.readScenarios || []);
  const CHAPTER_OBJECTIVES = [
    { bossId: "mob_boss_halphas", asset: "boss_halphas", chapter: 1, chapterName: "鉄と砲火の要塞", bossName: "工兵長・魔将『ハルファス』", desc: "ストーリーダンジョンを順に踏破し、素材でバルドの工房の耐爆・破甲装備を鍛造・強化して最深部へ挑め。" },
    { bossId: "mob_boss_forneus", asset: "boss_forneus", chapter: 2, chapterName: "霧雨の古戦場", bossName: "予見の軍師・魔将『エリゴス』", desc: "定石で戦う者は刃を合わせる前に詰まされる。継ぎ接ぎのビルドで軍師の予見を狂わせ、観戦台へ挑め。" },
    { bossId: "mob_boss_buer", asset: "boss_buer", chapter: 3, chapterName: "腐食の廃都", bossName: "剪定官・魔将『バティン』", desc: "剪定区の奥、隔離塔の最上層へ。毒と腐食への備えを整え、剪定官の浄化を拒め。" },
    { bossId: "mob_boss_gaap", asset: "boss_gaap", chapter: 4, chapterName: "紅蓮の狂宴場", bossName: "狂乱の魔将『アンドラス』", desc: "理性を焼く瘴気の闘技場へ。灼熱への備えと正気を保ち、紅蓮の玉座へ挑め。" },
    { bossId: "mob_boss_gremory", asset: "boss_gremory", chapter: 5, chapterName: "白銀の刻印炉", bossName: "鋳造官・魔将『マルファス』", desc: "バルドの右腕を奪った第一刻印炉へ。灼熱と封印への備えを整え、慈悲の鋳型を否定せよ。" },
    { bossId: "mob_boss_andras", asset: "boss_andras", chapter: 6, chapterName: "凍てつく記録廊", bossName: "書記官・魔将『フォルネウス』", desc: "千年前の歴史が凍る記録廊へ。凍傷への備えを整え、零度の記録中枢へ挑め。" },
    { bossId: "mob_boss_asmodeus", asset: "boss_asmodeus", chapter: 7, chapterName: "黒鉄の英霊墓", bossName: "孤高の武人・魔将『キマリス』", desc: "武人たちの墓場へ。決闘の石橋で刻印兵レオンの鎖を断ち、英霊の祭壇で孤高の武人と対峙せよ。" },
    { bossId: "mob_boss_belial", asset: "boss_belial", chapter: 8, chapterName: "黄金の秤宮", bossName: "調停の宰相・魔将『パイモン』", desc: "幸福な檻、王都の秤宮へ。混乱への備えを整え、数百万人の穏やかな眠りへの問いに応えよ。" },
    { bossId: "mob_boss_bael", asset: "boss_bael", chapter: 9, chapterName: "幾何学の門", bossName: "律法の番人・魔将『ベリアル』", desc: "世界のルールそのものを捻じ曲げる最終防衛線へ。剥離への備えを整え、幾何学の天門を開け。" },
    { bossId: "mob_boss_nameless_king", asset: "boss_nameless_king", chapter: 10, chapterName: "白紙の玉座", bossName: "調停の魔神王『アスモダイ』", desc: "幾何学の玉座へ。忘却への備えと最終装備を整え、完全なる秩序に不完全な自由を示せ。" },
  ];
  const nextObjective = CHAPTER_OBJECTIVES.find((o) => !p.defeatedEnemies?.[o.bossId]);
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

  const CHAPTER_NAMES = { 1: "鉄と砲火の要塞", 2: "霧雨の古戦場", 3: "腐食の廃都", 4: "紅蓮の狂宴場", 5: "白銀の刻印炉", 6: "凍てつく記録廊", 7: "黒鉄の英霊墓", 8: "黄金の秤宮", 9: "幾何学の門", 10: "白紙の玉座" };
  const scRows = [...new Set(data.scenarios.map((sc) => sc.chapter || 1))]
    .sort((a, b) => a - b)
    .map((chapter) => {
      const rows = data.scenarios
        .filter((sc) => (sc.chapter || 1) === chapter)
        .map((sc) => {
          const isRead = readSet.has(sc.id);
          return `
      <div class="card">
        <div class="panel-head">
          <span>${esc(sc.title)}</span>
          <span class="tag ${isRead ? "is-hp" : ""}">${isRead ? "既読" : "未解放"}</span>
        </div>
        <div class="btn-row">
          <button class="btn is-sm" data-action="replay-scenario" data-id="${sc.id}" ${isRead ? "" : "disabled"}>読み返す</button>
        </div>
      </div>`;
        })
        .join("");
      const readCount = data.scenarios.filter((sc) => (sc.chapter || 1) === chapter && readSet.has(sc.id)).length;
      const total = data.scenarios.filter((sc) => (sc.chapter || 1) === chapter).length;
      return `<details ${readCount > 0 ? "open" : ""}><summary style="font-weight:700; cursor:pointer; padding:6px 2px;">第${chapter}章：${esc(CHAPTER_NAMES[chapter] || "")}（${readCount}/${total}）</summary>${rows}</details>`;
    })
    .join("");


  // モンスター図鑑：章ごとに折りたたみ、ドロップアイテムと基礎率を表示
  const chapterOf = {};
  for (const m of data.maps) {
    const ch = Number(String(m.storyNo || "1-1").split("-")[0]) || 1;
    for (const st of m.steps || []) for (const enc of st.encounters || []) chapterOf[enc.enemyId] ??= ch;
  }
  const codexRows = Array.from({ length: 10 }, (_, i) => i + 1).map((chapter) => {
    const rows = data.enemies.filter((e) => chapterOf[e.id] === chapter).map((e) => {
      const drops = (e.drops || []).map((d) => {
        const mat = data.byId.materials[d.itemId];
        return `${esc(mat?.name || d.itemId)} ${Math.round(d.baseRate * 100)}%`;
      }).join(" / ") || "なし";
      const kind = e.asset?.startsWith("boss_") || e.id === "mob_leon" ? "章ボス" : e.isBoss ? "中ボス" : "通常";
      return `<div class="card" style="display:flex; gap:8px; align-items:center;">
        ${renderEnemyVisual(e, "vs-sm")}
        <div style="min-width:0;">
          <div style="font-weight:700;">${esc(e.name)} <span class="tag">${kind}</span> <span class="num muted">Lv.${e.lv}</span></div>
          <div class="muted" style="font-size:11px;">${esc(e.tag)}</div>
          <div style="font-size:11px;">ドロップ: ${drops}</div>
        </div>
      </div>`;
    }).join("");
    const count = data.enemies.filter((e) => chapterOf[e.id] === chapter).length;
    return `<details><summary style="font-weight:700; cursor:pointer; padding:6px 2px;">第${chapter}章：${esc(CHAPTER_NAMES[chapter] || "")}（${count}体）</summary>${rows}</details>`;
  }).join("");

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
            </div>
          </div>
        </div>

        <div class="panel-head" style="margin-top:12px;"><span>探索ルート一覧（ストーリー）</span><button class="btn is-sm" data-action="open-help">手引き</button></div>
        ${mapSummary}
      </div>

      <div class="panel">
        <div class="panel-head"><span>モンスター図鑑（ドロップ表）</span></div>
        ${codexRows}
        <div class="panel-head" style="margin-top:12px;"><span>シナリオ記録アーカイブ</span></div>
        ${scRows}
      </div>
    </div>
  `;
}
