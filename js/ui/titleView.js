import { SLOT_COUNT, loadAllSlots } from "../state.js";
import {
  GROWTH_CONFIG,
  STAT_KEYS,
  STAT_LABELS,
  START_BONUS_POINTS,
  calcStartBonusUsed,
  getRecommendedStartBonus,
  normalizeStartBonus,
} from "../growth.js";
import { esc, fmtStatsInline, renderMuteButton } from "./common.js";
import { renderVisualSlot } from "./svgAssets.js";

// 起動直後のホーム画面：ロゴと紋章だけを大きく見せ、
// [ゲームを始める]（クリック／Enter）でセーブデータ選択画面へ進む。
export function renderHomeScreen(app) {
  return `
    <div class="title-shell home-shell" data-scroll-key="title-shell">
      <div class="panel title-hero home-hero">
        <div class="home-emblem">${renderVisualSlot("blank_sigil", "vs-lg")}</div>
        <div class="title-kicker home-kicker">刻印なき凡人の解体譚</div>
        <h1 class="title-main home-title">白紙の刻印</h1>
        <div class="home-subtitle">BLANK SIGIL</div>
        <p class="title-catch home-catch">魔神王に支配され、抑圧された世界で――刻印なき凡人が、理不尽を解体する。</p>
        <div class="home-actions">
          <button class="btn is-primary home-start-btn" data-action="start-game">ゲームを始める</button>
          <div class="home-sub-actions">${renderMuteButton(app)}</div>
          <p class="muted home-enter-note">Enterキーでも進める</p>
        </div>
      </div>
    </div>
  `;
}

// セーブデータ選択画面：3スロットとセーブコード復元をここに集約する。
export function renderSelectScreen(app) {
  const slots = loadAllSlots();
  const data = app.data;
  return `
    <div class="title-shell" data-scroll-key="title-shell">
      <div class="panel title-hero">
        <div class="title-hero-top">
          <button class="btn is-sm" data-action="back-home">← ホームへ戻る</button>
          ${renderVisualSlot("blank_sigil", "vs-lg")}
          <div style="flex:1; min-width:220px;">
            <div class="title-kicker">記録の選択</div>
            <h1 class="title-main">白紙の刻印 — BLANK SIGIL</h1>
            <p class="title-catch">再開する記録を選ぶか、白紙を新たに登録する。</p>
          </div>
          <div class="btn-row">${renderMuteButton(app)}</div>
        </div>

        <div class="grid-3" style="margin-top:14px;">
          ${Array.from({ length: SLOT_COUNT }, (_, idx) => {
            const s = slots[idx];
            if (!s) {
              return `
                <div class="card">
                  <div class="panel-head"><span>記録枠 ${idx + 1}</span><span class="muted">空き</span></div>
                  <p class="muted" style="font-size:12px;">刻印なき『白紙』を新たに登録し、第1幕（鉄と砲火の要塞）を開始します。</p>
                  <div class="btn-row">
                    <button class="btn is-primary" data-action="start-create" data-slot="${idx}">新規登録（キャラメイク）</button>
                  </div>
                </div>`;
            }
            const job = data.byId.skillLines[s.mainJobId];
            const subs = (s.subLineIds || []).map((id) => data.byId.skillLines[id]?.name || id).join("・");
            const act1Done = Boolean(s.defeatedEnemies?.mob_boss_halphas);
            return `
              <div class="card is-selected">
                <div class="panel-head">
                  <span>記録枠 ${idx + 1}：${esc(s.name)}</span>
                  <span class="num">Lv.${s.lv}</span>
                </div>
                <div style="margin-bottom:8px; font-size:12px;">
                  <div>職能: <strong>${esc(job?.name || s.mainJobId)}</strong></div>
                  <div class="muted">継ぎ接ぎ: ${esc(subs)}</div>
                  <div class="num c-warn">所持金: ${s.gold}G ${act1Done ? `<span class="tag is-hp">第1幕踏破</span>` : ""}</div>
                </div>
                <div class="btn-row">
                  <button class="btn is-primary" data-action="load-slot" data-slot="${idx}">再開する</button>
                  <button class="btn is-sm is-danger" data-action="delete-slot" data-slot="${idx}">削除</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>

      <div class="panel" style="margin-top:10px;">
        <div class="panel-head"><span>セーブコードの復元</span></div>
        <textarea class="textarea" id="title-import-code" placeholder="設定タブで出力したセーブコードを貼り付け"></textarea>
        <div class="btn-row" style="margin-top:6px;">
          ${[0, 1, 2]
            .map((i) => `<button class="btn is-sm" data-action="import-to-slot" data-slot="${i}">記録枠 ${i + 1}へ復元</button>`)
            .join("")}
        </div>
      </div>
    </div>
  `;
}

// 旧名の互換用（セーブ選択画面を指す）
export const renderTitleScreen = renderSelectScreen;

export function renderCreateScreen(app) {
  const data = app.data;
  const c = app.createForm;
  const canConfirm = Boolean(c.mainJobId && c.subLineIds.length === 2);

  return `
    <div class="title-shell" data-scroll-key="title-shell">
      <div class="panel">
        <div class="panel-head">
          <span>白紙の登録（記録枠 ${app.slotIdx + 1}） — 開始後の職業・サブ枠変更不可</span>
          <button class="btn is-sm" data-action="back-title">戻る</button>
        </div>


        <div class="card">
          <label style="display:block; font-weight:700; margin-bottom:4px;">呼称（空欄なら「白紙」）</label>
          <input class="input" id="create-name-input" type="text" maxlength="16" value="${esc(c.name)}" placeholder="白紙" />
        </div>

        <div class="card">
          <div class="panel-head"><span>1. 主職を選ぶ（1つ・上限100SP）</span><span class="num">${c.mainJobId ? "1／1 選択中" : "未選択"}</span></div>
          <div class="job-grid">
            ${data.mainJobs
              .map((job) => {
                const sel = c.mainJobId === job.id;
                const keySkills = job.nodes
                  .filter((n) => n.kind === "active" || n.kind === "trigger")
                  .slice(0, 3)
                  .map((n) => data.byId.skills[n.skillId]?.name)
                  .join("・");
                return `
                <div class="card ${sel ? "is-selected" : ""}" style="margin:0; cursor:pointer;" data-action="pick-main-job" data-id="${job.id}">
                  <div style="display:flex; justify-content:space-between; font-weight:700;">
                    <span>${esc(job.name)}</span>
                    <span>${sel ? "[選択中]" : ""}</span>
                  </div>
                  <div style="font-size:12px;" class="muted">${esc(job.role)}</div>
                  <div style="font-size:11px; margin-top:4px;" class="num">${fmtStatsInline(job.baseBonus)}</div>
                  <div style="font-size:11px; margin-top:3px;" class="c-mp">技例: ${esc(keySkills)}</div>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="panel-head">
            <span>2. 継ぎ接ぐ道を選ぶ（2つ・各上限60SP）</span>
            <span class="num">${c.subLineIds.length}／2 選択中</span>
          </div>
          <div class="btn-row" style="margin-bottom:6px;">
            ${[["all","すべて"],["tactic","戦術系"],["mastery","ステ特化（極意）"]].map(([k,label])=>`<button class="btn is-sm ${(app.subFilter||"all")===k?"is-primary":""}" data-action="set-sub-filter" data-filter="${k}">${label}</button>`).join("")}
          </div>
          <div class="grid-3">
            ${data.subLines.filter((sub)=>(app.subFilter||"all")==="all"||((app.subFilter==="mastery")===sub.id.startsWith("sub_mastery_")))
              .map((sub) => {
                const sel = c.subLineIds.includes(sub.id);
                return `
                <div class="card ${sel ? "is-selected" : ""}" style="margin:0; cursor:pointer;" data-action="toggle-sub-line" data-id="${sub.id}">
                  <div style="display:flex; justify-content:space-between; font-weight:700;">
                    <span>${esc(sub.name)}</span>
                    <span>${sel ? "[選択中]" : ""}</span>
                  </div>
                  <div style="font-size:12px;" class="muted">${esc(sub.role)}</div>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        ${renderStartBonusSection(app)}

        <div class="btn-row" style="justify-content:flex-end; align-items:center; margin-top:10px;">
          ${canConfirm ? "" : `<span class="muted" style="font-size:12px;">${!c.mainJobId && c.subLineIds.length < 2 ? "メイン1つ・サブ2つを選択してください" : !c.mainJobId ? "メイン職業を選択してください" : `サブをあと${2 - c.subLineIds.length}つ選択してください`}</span>`}
          <button class="btn is-primary" data-action="confirm-create" ${canConfirm ? "" : "disabled"}>
            この『白紙』で第1幕を開始する
          </button>
        </div>
      </div>
    </div>
  `;
}

// 初期ボーナスステータス（合計5pt）。未振り分は開始時におすすめ配分で
// 自動補完されるため、振り忘れで損をしない。
function renderStartBonusSection(app) {
  const c = app.createForm;
  const bonus = normalizeStartBonus(c.bonusStartStats, c.mainJobId);
  const used = calcStartBonusUsed(bonus);
  const remain = START_BONUS_POINTS - used;
  const rec = c.mainJobId ? getRecommendedStartBonus(c.mainJobId) : Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
  const rows = STAT_KEYS.map((k) => {
    const per = GROWTH_CONFIG.apValuePerPoint[k];
    return `
      <div class="bonus-stat-row">
        <span class="bonus-stat-name">${STAT_LABELS[k]}</span>
        <span class="num muted bonus-stat-per">1ptで+${per}</span>
        ${rec[k] ? `<span class="tag is-hp num">おすすめ${rec[k]}</span>` : `<span></span>`}
        <span class="bonus-stat-ctrl">
          <button class="btn is-sm bonus-btn" data-action="bonus-dec" data-stat="${k}" ${bonus[k] <= 0 ? "disabled" : ""} aria-label="${STAT_LABELS[k]}を減らす">−</button>
          <span class="num bonus-stat-pt">${bonus[k]}pt</span>
          <button class="btn is-sm bonus-btn" data-action="bonus-inc" data-stat="${k}" ${remain <= 0 ? "disabled" : ""} aria-label="${STAT_LABELS[k]}を増やす">＋</button>
        </span>
      </div>`;
  }).join("");
  return `
    <div class="card">
      <div class="panel-head">
        <span>3. 初期ボーナスステータス（残り <span class="num c-warn">${remain}</span> pt）</span>
        <button class="btn is-sm" data-action="bonus-recommend" ${c.mainJobId ? "" : "disabled"}>おすすめ配分</button>
      </div>
      <div class="bonus-stat-grid">${rows}</div>
      <p class="muted" style="font-size:11px; margin:6px 0 0;">
        合計${START_BONUS_POINTS}ptまで自由に割り振れる。未振りのまま開始した場合は、残りが主職のおすすめ配分で自動的に振られる。開始後は育成画面で振り直せる。
      </p>
    </div>`;
}
