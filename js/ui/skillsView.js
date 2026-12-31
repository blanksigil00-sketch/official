import {
  calcActionValue,
  calcCritChance,
  calcEvadeChance,
  calcMitigation,
} from "../calc.js";
import {
  STAT_KEYS,
  STAT_LABELS,
  calcFreeAp,
  calcFreeSp,
  calcTotalAp,
  calcTotalSp,
  calcUsedAp,
  calcUsedSp,
  computePlayerBuild,
} from "../growth.js";
import { esc } from "./common.js";
import { hasClearedMainStory } from "../state.js";
import { radarSvg } from "./radar.js";

// v1.2.03 転職（主職／サブ変更）は拠点タブから育成タブ内の「転職」へ移動し、
// 本編クリア後（迷宮解放と同じ基準）まで鍵をかける。
function renderJobChangeView(app) {
  const p = app.player;
  const data = app.data;
  if (!hasClearedMainStory(p)) {
    return `
    <div class="growth-jobchange">
      <section class="panel labyrinth-locked">
        <div class="panel-head"><span>転職</span><span class="tag is-danger">未解放</span></div>
        <p class="labyrinth-lock-mark" aria-hidden="true">鍵</p>
        <p style="font-size:13px; margin-top:0;">
          主職とサブの変更には、まだ鍵がかかっている。
        </p>
        <p style="font-size:13px;">
          解放条件：<strong>本編クリア</strong>（第10章「白紙の玉座」の主を倒す）
        </p>
        <p class="muted" style="font-size:12px;">
          クリア後、主職変更100,000G・サブ変更50,000Gで変更できる。変更すると、そのラインに振ったSPは全て戻る。
        </p>
        ${app.jobChangeMsg ? `<p class="item-msg" role="status">${esc(app.jobChangeMsg)}</p>` : ""}
        <div class="btn-row">
          <button class="btn map-start-btn" disabled aria-disabled="true">鍵がかかっている（本編クリアで解放）</button>
        </div>
      </section>
    </div>`;
  }
  return `
    <div class="growth-jobchange">
      <section class="panel">
        <div class="panel-head"><span>転職 — 主職／サブ変更</span><span class="num muted">所持金 ${p.gold.toLocaleString("ja-JP")}G</span></div>
        <div class="card">
          <div style="font-size:12px;" class="muted">変更すると、そのラインに振ったSPは全て戻ります。「割り振り」で振り直してください。新しい主職で持てないオフハンドは外れます（消えません）。</div>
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
      </section>
    </div>`;
}

function growthSubTabs(app) {
  const sub = app.growthSubTab === "jobchange" ? "jobchange" : "alloc";
  const locked = !hasClearedMainStory(app.player);
  return `<div class="growth-subtabs" role="tablist" aria-label="育成の切り替え">
    <button class="btn is-sm ${sub === "alloc" ? "is-primary" : ""}" data-action="growth-subtab" data-subtab="alloc" role="tab" aria-selected="${sub === "alloc"}">割り振り</button>
    <button class="btn is-sm ${sub === "jobchange" ? "is-primary" : ""}" data-action="growth-subtab" data-subtab="jobchange" role="tab" aria-selected="${sub === "jobchange"}">転職${locked ? ` <span class="tag is-danger">未解放</span>` : ""}</button>
  </div>`;
}

// 育成画面：左にステータス直接振り（AP）、右にスキルライン（SP）を置き、
// レベルアップ時の育成を1画面で完結させる。戦闘中割り振りでは転職タブを出さない。
export function renderGrowthView(app) {
  if (!app.battleGrowthOpen && app.growthSubTab === "jobchange") {
    return `${growthSubTabs(app)}${renderJobChangeView(app)}`;
  }
  const p = app.player;
  const data = app.data;
  const build = computePlayerBuild(p, data);
  const totalAp = calcTotalAp(p.lv);
  const usedAp = calcUsedAp(p.allocAp);
  const freeAp = calcFreeAp(p);
  const totalSp = calcTotalSp(p.lv, p.bonusSp);
  const usedSp = calcUsedSp(p.lineSp);
  const freeSp = calcFreeSp(p);
  const lineIds = [p.mainJobId, ...(p.subLineIds || [])];

  const dummyEnemy = { def: 78, mag: 50, spd: 34, tec: 48, luk: 22 };
  const physMit = Math.round((1 - calcMitigation(build.stats, { damageType: "physical" })) * 100);
  const heavyMit = Math.round((build.effects.heavyMitFlat || 0) * 100);
  const evade = Math.round(
    calcEvadeChance(dummyEnemy.tec, build.stats.spd, 0, build.effects.evadeFlat || 0, build.effects.evadeCapBonus || 0) * 100
  );
  const crit = Math.round(calcCritChance(build.stats.luk, dummyEnemy.luk, build.effects.critBonus || 0) * 100);
  const baseAv = Math.round(calcActionValue(build.stats.spd, 1.0, build.effects.ctbSpdBonus || 0));

  // 戦闘中LvUP割り振りでは、開いた時点のスナップショットを下限にする。
  // 街で確定した古い growthSnapshot を使うと、触っていないのに
  // 「未確定の変更あり」が出たり、下げられないのに - ボタンが有効に見えたりする。
  const inBattleGrowth = Boolean(app.battleGrowthOpen);
  const committedAp = (inBattleGrowth ? app.battleGrowthSnapshot?.allocAp : app.growthSnapshot?.allocAp) || p.allocAp;
  const hasUnconfirmed = STAT_KEYS.some((k) => (p.allocAp[k] || 0) !== (committedAp[k] || 0));
  const statRows = STAT_KEYS.map((k) => {
    const alloc = p.allocAp[k] || 0;
    const floor = committedAp[k] || 0;
    return `
      <div class="growth-stat-row">
        <span class="growth-stat-name">${STAT_LABELS[k]}</span>
        <span class="num growth-stat-alloc" title="APの振り分け量">${alloc}pt</span>
        <span class="num growth-stat-value" title="装備・スキル込みの現在値">${build.stats[k]}</span>
        <span class="growth-stat-btns">
          <button class="btn is-sm" data-action="ap-direct" data-stat="${k}" data-amt="-5" ${alloc <= floor ? "disabled" : ""}>-5</button>
          <button class="btn is-sm" data-action="ap-direct" data-stat="${k}" data-amt="-1" ${alloc <= floor ? "disabled" : ""}>-1</button>
          <button class="btn is-sm" data-action="ap-direct" data-stat="${k}" data-amt="1" ${freeAp <= 0 ? "disabled" : ""}>+1</button>
          <button class="btn is-sm" data-action="ap-direct" data-stat="${k}" data-amt="5" ${freeAp <= 0 ? "disabled" : ""}>+5</button>
        </span>
      </div>`;
  }).join("");

  const lineCards = lineIds
    .map((lid) => {
      const line = data.byId.skillLines[lid];
      if (!line) return "";
      const spent = p.lineSp[lid] || 0;
      const pct = Math.min(100, Math.round((spent / line.maxSp) * 100));
      const nextNode = line.nodes.find((n) => n.reqSp > spent);
      const toNext = nextNode ? nextNode.reqSp - spent : 0;
      const kindMap = { stat: "能力", passive: "常在", active: "技", trigger: "反応" };
      return `
        <div class="card growth-line-card">
          <div class="panel-head">
            <span>${esc(line.name)} <span class="tag">${line.category === "main" ? "主職" : "サブスキル"}</span></span>
            <span class="num">${spent} / ${line.maxSp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill is-sp" style="width:${pct}%"></div></div>
          <div class="btn-row" style="margin:6px 0 8px;">
            <button class="btn is-sm" data-action="sp-add" data-line="${lid}" data-amt="1" ${freeSp < 1 || spent >= line.maxSp ? "disabled" : ""}>+1</button>
            <button class="btn is-sm" data-action="sp-add" data-line="${lid}" data-amt="5" ${freeSp < 1 || spent >= line.maxSp ? "disabled" : ""}>+5</button>
            ${
              nextNode
                ? `<button class="btn is-sm is-primary" data-action="sp-add" data-line="${lid}" data-amt="${toNext}" ${freeSp < toNext ? "disabled" : ""}>次の節目(+${toNext})</button>`
                : `<span class="tag is-hp">極み</span>`
            }
          </div>
          <div>
            ${line.nodes
              .map((n) => {
                const unlocked = spent >= n.reqSp;
                let text = n.label || "";
                let desc = "";
                if ((n.kind === "active" || n.kind === "trigger") && n.skillId) {
                  const sk = data.byId.skills[n.skillId];
                  text = sk ? sk.name : n.skillId;
                  desc = sk ? sk.description : "";
                }
                return `
                  <div class="node-row ${unlocked ? "is-unlocked" : "is-locked"}" title="${esc(desc)}">
                    <span class="num">${n.reqSp}pt</span>
                    <span class="tag ${unlocked ? "is-hp" : ""}">${kindMap[n.kind] || "能力"}</span>
                    <div>
                      <div><strong>${esc(text)}</strong></div>
                      ${desc ? `<div class="muted" style="font-size:11px;">${esc(desc)}</div>` : ""}
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        </div>`;
    })
    .join("");

  return `
    ${inBattleGrowth ? "" : growthSubTabs(app)}
    <div class="growth-screen">
      <section class="panel growth-pane growth-stats-pane" data-scroll-key="growth-stats-pane">
        <div class="growth-stat-list"><div class="growth-stat-row growth-stat-head" aria-hidden="true"><span>能力</span><span>振り分け</span><span>現在値</span><span style="text-align:right;">APを増減</span></div>${statRows}<div class="growth-portrait-radar"><figure class="growth-job-portrait"><img src="assets/jobs/${p.mainJobId}.webp" alt="" decoding="async" onerror="this.closest('figure').remove()"><figcaption>${esc(data.byId.skillLines[p.mainJobId]?.name || "")}</figcaption></figure><div class="growth-radar">${radarSvg(build.stats, 210)}</div></div></div>
        <div class="growth-metrics num">
          <span>物理軽減 <strong>${physMit}%</strong></span>
          <span>耐爆 <strong class="c-hp">${heavyMit}%</strong></span>
          <span>回避 <strong>${evade}%</strong></span>
          <span>会心 <strong>${crit}%</strong></span>
          <span>行動の重さ <strong>${baseAv}</strong>（小さいほど次に早く動ける）</span>
        </div>
      </section>

      <section class="panel growth-pane growth-skills-pane" data-scroll-key="growth-skills-pane">
        <div class="growth-line-list">${lineCards}</div>
      </section>
      <div class="growth-alloc-bar">
        <div class="growth-alloc-group">
          <span class="num">能力振り分け　残りAP <strong class="c-warn">${freeAp}</strong>（振り済み${usedAp}／総量${totalAp}）</span>
          ${!inBattleGrowth && hasUnconfirmed ? `<span class="tag is-warn">未確定の変更あり</span>` : ""}${inBattleGrowth ? "" : `<button class="btn is-sm" data-action="open-help-growth">育成の説明</button><button class="btn is-sm ${hasUnconfirmed ? "is-primary" : ""}" data-action="growth-confirm">確定する</button><button class="btn is-sm is-danger" data-action="ap-reset" ${p.gold < 10000 ? "disabled" : ""}>リセット (10,000G)</button>`}
        </div>
        <div class="growth-alloc-group">
          <span class="num">スキルライン　残りSP <strong class="c-warn">${freeSp}</strong>（投資済み${usedSp}／総量${totalSp}${totalSp >= 240 ? "・上限240" : ""}）</span>
          ${p.lv >= 69 ? `<span class="num muted">Lv.69以降はSPの代わりにAP+2/レベル</span>` : ""}
          ${inBattleGrowth ? "" : `<button class="btn is-sm is-danger" data-action="sp-reset" ${p.gold < 10000 ? "disabled" : ""}>SP全リセット (10,000G)</button>`}
        </div>
      </div>
    </div>
  `;
}

// 旧名称の互換用
export const renderSkillsView = renderGrowthView;
