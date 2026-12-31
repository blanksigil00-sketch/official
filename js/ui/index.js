import { calcFreeAp, calcFreeSp, calcNeedExp, computePlayerBuild } from "../growth.js";
import { getQuestProgress } from "../state.js";
import { isLabyrinthUnlocked } from "../expedition.js";
import { esc, formatDialogText, renderMuteButton } from "./common.js";
import { renderBaseView } from "./baseView.js";
import { renderHuntView, renderLabyrinthView } from "./battleView.js";
import { renderEquipView, renderItemBoxView } from "./equipView.js";
import { renderGrowthView } from "./skillsView.js";
import { renderCreateScreen, renderHomeScreen, renderSelectScreen } from "./titleView.js";
import { normalizeTownSub, renderTownView } from "./townView.js";
import { renderSettingsView } from "./settingsView.js";

function resolveScene(app) {
  if (app.screen === "home" || app.screen === "select" || app.screen === "create") return "title";
  if (app.tab === "town") return normalizeTownSub(app.townSubTab);
  if (app.tab === "hunt" || app.tab === "labyrinth") return "hunt";
  if (app.tab === "equip" || app.tab === "build" || app.tab === "items") return "equip";
  if (app.tab === "growth" || app.tab === "skills") return "growth";
  if (app.tab === "settings") return "settings";
  return "base";
}


// --- スクロール位置の保存・復元 ---
// root.innerHTML の全置換でスクロールが先頭へ戻るのを防ぐ。
// 同一画面内の再描画では window と内部スクロールコンテナ
// （[data-scroll-key] 要素・.forge-recipe-list・キャラメイクの
// .title-shell・.main-workspace 等）の位置を即時復元し、
// 画面遷移（ホーム→選択→キャラメイク→プレイ、タブ切替）の
// ときだけ先頭へ戻す。.battle-log は常に最下部表示のため除外。
const SCROLL_CONTAINER_SELECTOR =
  "[data-scroll-key], .title-shell, .main-workspace, .forge-recipe-list, .growth-pane, .exp-main-panel, .battle-modal, .help-modal, .skill-deck-grid";

let lastViewKey = null;

export function viewKeyForApp(app) {
  if (app.screen !== "play") return app.screen;
  const sub = app.tab === "town" ? normalizeTownSub(app.townSubTab)
    : app.tab === "equip" ? (["sigil", "reforge"].includes(app.equipSubTab) ? app.equipSubTab : "gear")
    : app.tab === "items" ? (app.itemBoxSubTab === "materials" ? "materials" : "pouch") : "";
  return `play:${app.tab}:${sub}`;
}

function scrollElementKeys(root) {
  const counters = new Map();
  const entries = [];
  for (const el of root.querySelectorAll("*")) {
    const base = el.dataset?.scrollKey
      ? `key:${el.dataset.scrollKey}`
      : el.id
        ? `id:${el.id}`
        : `cls:${typeof el.className === "string" ? el.className : ""}`;
    const nth = counters.get(base) || 0;
    counters.set(base, nth + 1);
    entries.push({ el, key: `${base}#${nth}` });
  }
  return entries;
}

export function captureScrollState(root) {
  const containers = new Map();
  const known = new Set(root.querySelectorAll(SCROLL_CONTAINER_SELECTOR));
  for (const { el, key } of scrollElementKeys(root)) {
    if (el.classList?.contains("battle-log")) continue;
    if (known.has(el) || el.scrollTop > 0 || el.scrollLeft > 0) {
      containers.set(key, { top: el.scrollTop || 0, left: el.scrollLeft || 0 });
    }
  }
  const active = typeof document !== "undefined" ? document.activeElement : null;
  const focus =
    active && active.id && root.contains?.(active)
      ? {
          id: active.id,
          value: typeof active.value === "string" ? active.value : null,
          selectionStart: active.selectionStart ?? null,
          selectionEnd: active.selectionEnd ?? null,
        }
      : null;
  // D-27：details（図鑑の章・ストーリー振り返り）の開閉を再描画で失わない。
  const detailsOpen = new Map();
  for (const el of root.querySelectorAll("details[data-details-key]")) {
    detailsOpen.set(el.dataset.detailsKey, Boolean(el.open));
  }
  return {
    detailsOpen,
    windowX: typeof window !== "undefined" ? window.scrollX || 0 : 0,
    windowY:
      typeof window !== "undefined"
        ? window.scrollY || document.documentElement?.scrollTop || 0
        : 0,
    containers,
    focus,
  };
}

export function restoreScrollState(root, state) {
  if (!state) return;
  const apply = () => {
    for (const { el, key } of scrollElementKeys(root)) {
      const saved = state.containers.get(key);
      if (saved && el.isConnected !== false) {
        el.scrollTop = saved.top;
        el.scrollLeft = saved.left;
      }
    }
  };
  apply();
  if (state.detailsOpen) {
    for (const el of root.querySelectorAll("details[data-details-key]")) {
      if (state.detailsOpen.has(el.dataset.detailsKey)) {
        el.open = state.detailsOpen.get(el.dataset.detailsKey);
      }
    }
  }
  // v1.0.21: 立ち絵など画像の読み込み完了で内容の高さが変わると、
  // 復元直後に scrollTop が上限へ丸められて先頭付近へ戻ることがある。
  // レイアウト確定後の次フレームでもう一度同じ位置を適用する。
  if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(apply);
  if (typeof window !== "undefined" && (state.windowX || state.windowY)) {
    window.scrollTo(state.windowX, state.windowY);
  }
  if (state.focus) {
    const el = root.querySelector?.(`#${state.focus.id}`) || document.getElementById(state.focus.id);
    if (el) {
      // 入力済みテキストは再描画側の値（createForm.name 等）を正とし、
      // ここではフォーカスとカーソル位置だけを戻す
      el.focus?.({ preventScroll: true });
      if (state.focus.selectionStart !== null && el.setSelectionRange) {
        try {
          el.setSelectionRange(state.focus.selectionStart, state.focus.selectionEnd);
        } catch {
          /* 選択範囲を持てない入力欄では無視する */
        }
      }
    }
  }
}

function scrollAllToTop(root) {
  for (const el of root.querySelectorAll(SCROLL_CONTAINER_SELECTOR)) {
    el.scrollTop = 0;
    el.scrollLeft = 0;
  }
  if (typeof window !== "undefined") window.scrollTo(0, 0);
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.scrollTop = 0;
  }
}

export function renderApp(root, app) {
  document.body.dataset.scene = resolveScene(app);

  // 同一画面内の再描画ではスクロール位置を保持し、
  // 画面遷移・タブ切替のときだけ先頭へ戻す
  const viewKey = viewKeyForApp(app);
  const sameView = viewKey === lastViewKey;
  lastViewKey = viewKey;
  const savedScroll = sameView ? captureScrollState(root) : null;
  const commit = (html) => {
    root.innerHTML = html;
    if (savedScroll) restoreScrollState(root, savedScroll);
    else scrollAllToTop(root);
  };

  if (app.screen === "home") {
    commit(renderHomeScreen(app) + (app.helpOpen ? renderHelpOverlay(app) : ""));
    return;
  }
  if (app.screen === "select") {
    commit(renderSelectScreen(app) + (app.helpOpen ? renderHelpOverlay(app) : ""));
    return;
  }
  if (app.screen === "create") {
    commit(renderCreateScreen(app) + (app.helpOpen ? renderHelpOverlay(app) : ""));
    return;
  }

  const p = app.player;
  const data = app.data;
  const build = computePlayerBuild(p, data);
  const job = data.byId.skillLines[p.mainJobId];
  const freeAp = calcFreeAp(p);
  const freeSp = calcFreeSp(p);
  const readyQuests = data.quests.filter((q) => getQuestProgress(p, q).ready).length;
  const inExpedition = Boolean(app.expedition);

  const inBattle = Boolean(app.expedition && app.battle && app.expedition.mode === "battle");
  const twoColTabs = new Set(["hunt", "equip", "items", "town"]);
  const useTwoCol = twoColTabs.has(app.tab) && !inBattle && !app.expedition;

  let workspaceHtml = "";
  if (app.tab === "hunt") workspaceHtml = renderHuntView(app);
  else if (app.tab === "labyrinth") workspaceHtml = app.expedition ? renderHuntView(app) : renderLabyrinthView(app);
  else if (app.tab === "town") workspaceHtml = renderTownView(app);
  else if (app.tab === "equip") workspaceHtml = renderEquipView(app);
  else if (app.tab === "items") workspaceHtml = renderItemBoxView(app);
  else if (app.tab === "growth") workspaceHtml = renderGrowthView(app);
  else if (app.tab === "base") workspaceHtml = renderBaseView(app);
  else if (app.tab === "settings") workspaceHtml = renderSettingsView(app);

  const growthBadge = freeAp > 0 || freeSp > 0 ? `AP${freeAp}/SP${freeSp}` : "";
  const expeditionTab = app.expedition?.isLabyrinth ? "labyrinth" : "hunt";
  const navItems = [
    { id: "hunt", label: "探索", key: "1", badge: inExpedition && expeditionTab === "hunt" ? "進行" : "" },
    { id: "labyrinth", label: "迷宮", key: "2", badge: inExpedition && expeditionTab === "labyrinth" ? "進行" : isLabyrinthUnlocked(app.player) ? "" : "未解放" },
    { id: "town", label: "街", key: "3", badge: readyQuests > 0 ? `報${readyQuests}` : "" },
    { id: "equip", label: "装備", key: "4", badge: "" },
    { id: "items", label: "アイテムボックス", key: "5", badge: "" },
    { id: "growth", label: "育成", key: "6", badge: growthBadge },
    { id: "base", label: "拠点", key: "7", badge: "" },
    { id: "settings", label: "設定", key: "8", badge: "" },
  ];

  const TAB_BG = {
    hunt: "assets/backgrounds/bg_tab_explore.webp", // v1.0.22 探索＝ダンジョン入口（明るい町は街タブ側）
    labyrinth: "assets/backgrounds/bg_labyrinth_tab.webp", // v1.1.17 迷宮タブ＝白竜の空き地
    town: "assets/backgrounds/bg_tab_town.webp",
    equip: "assets/backgrounds/bg_tab_equip.webp",
    items: "assets/backgrounds/bg_tab_itembox.webp", // v1.2.1 アイテムボックス専用（棚真正面＋開いたボックス）
    growth: "assets/backgrounds/bg_tab_growth.webp",
  };
  // v1.2.04 育成内の転職タブは教会のような神殿の専用背景。割り振り側は従来の育成背景のまま。
  const shellBg = app.tab === "growth" && !app.battleGrowthOpen && app.growthSubTab === "jobchange"
    ? "assets/backgrounds/bg_tab_jobchange.webp"
    : TAB_BG[app.tab] || "assets/backgrounds/bg_main_menu.webp";
  // v1.0.23: ログを読み返している間は最下部へ跳ばない（底付近のときだけ追従）
  const oldLogEl = root.querySelector(".battle-log:not(.battle-log-modal)");
  const logStick = !oldLogEl || oldLogEl.scrollHeight - oldLogEl.scrollTop - oldLogEl.clientHeight < 40;
  // D-12：戦闘ログモーダルは読み返し位置を保持し、底付近のときだけ追従する。
  const oldModalLogEl = root.querySelector(".battle-log-modal");
  const modalLogTop = oldModalLogEl ? oldModalLogEl.scrollTop : null;
  const modalLogStick = !oldModalLogEl
    || oldModalLogEl.scrollHeight - oldModalLogEl.scrollTop - oldModalLogEl.clientHeight < 40;
  commit(`
    <div class="app-shell ${inBattle ? "is-battle-shell" : ""} ${app.tab === "hunt" && !inBattle ? "is-explore-shell" : ""} ${!inBattle ? `is-${app.tab}-shell` : ""}">
      ${inBattle ? "" : `<img class="main-menu-bg" src="${shellBg}" alt="" aria-hidden="true" decoding="async" onerror="this.remove()"><div class="main-menu-shade" aria-hidden="true"></div>`}
      <header class="top-header">
        <div class="header-left">
          <span class="header-brand"><span style="color:#f0f4f8">白紙</span><span style="color:#cbd5e1">の</span><span style="color:#c49a52">刻印</span></span>
          <button class="header-name-btn" data-action="open-rename" title="名前を変更する">${esc(p.name)}</button>
          <span class="tag is-strong">${esc(job?.name || "")}</span>
          <span class="num">Lv.${p.lv}</span>
          <span class="num muted">経験値 ${p.exp}/${calcNeedExp(p.lv)}</span>
        </div>
        <div class="header-right">
          <span class="num c-warn" style="font-weight:700;">${p.gold}G</span>
          <span class="num muted header-hpmp">HP ${build.stats.maxHp} / MP ${build.stats.maxMp}</span>
          <button class="btn is-sm" data-action="open-help" title="解体手引きを開く">手引き</button>
          ${renderMuteButton(app)}<button class="btn is-sm" data-action="back-title" ${inBattle ? "disabled" : ""}>タイトルへ戻る</button>
        </div>
      </header>

      ${inBattle ? "" : `<nav class="nav-bar">
        ${navItems
          .map(
            (n) => `
          <button class="nav-btn nav-${n.id} ${app.tab === n.id ? "is-active" : ""}"
                  data-action="switch-tab" data-tab="${n.id}"
                  ${inExpedition && n.id !== expeditionTab && n.id !== "settings" ? "disabled" : ""}>
            <span>${n.label}${n.badge ? `<span class="nav-badge num">${n.badge}</span>` : ""}</span>
            <span class="nav-key num">[${n.key}]</span>
          </button>`
          )
          .join("")}
      </nav>`}

      <main data-scroll-key="main-workspace" class="main-workspace ${useTwoCol ? "is-two-col" : ""} ${inBattle ? "is-battle" : ""} ${app.expedition ? "is-expedition" : ""} ${app.tab === "growth" ? "is-growth" : ""}">
        ${workspaceHtml}
      </main>
    </div>
    ${app.activeScenario ? renderScenarioOverlay(app) : ""}
    ${app.renameOpen ? renderRenameOverlay(app) : ""}
    ${app.helpOpen ? renderHelpOverlay(app) : ""}
    ${app.tutorial ? renderTutorialBox(app) : ""}
  `);

  const logEl = root.querySelector(".battle-log:not(.battle-log-modal)");
  if (logEl && logStick) {
    logEl.scrollTop = logEl.scrollHeight;
    if (typeof requestAnimationFrame !== "undefined") {
      requestAnimationFrame(() => { logEl.scrollTop = logEl.scrollHeight; });
    }
  }
  const modalLogEl = root.querySelector(".battle-log-modal");
  if (modalLogEl) {
    const applyModalLog = () => {
      modalLogEl.scrollTop = modalLogStick || modalLogTop === null
        ? modalLogEl.scrollHeight
        : modalLogTop;
    };
    applyModalLog();
    if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(applyModalLog);
  }
}

function renderScenarioOverlay(app) {
  const sc = app.activeScenario;
  const idx = app.scenarioLineIdx || 0;
  const line = sc.lines[idx] || { speaker: "", text: "" };
  return `
    <div class="scenario-overlay" data-action="scenario-next">
      <div class="scenario-box">
        <div class="panel-head">
          <span>${esc(sc.title)}</span>
          <span class="num muted">${idx + 1} / ${sc.lines.length}</span>
        </div>
        <div class="scenario-speaker">${esc(formatDialogText(line.speaker, app.player))}</div>
        <p class="scenario-text">${esc(formatDialogText(line.text, app.player))}</p>
        <div class="btn-row" style="justify-content:space-between;">
          <button class="btn is-sm" data-action="scenario-skip">スキップ</button>
          <button class="btn is-primary" data-action="scenario-next">${idx + 1 < sc.lines.length ? "次へ [Enter]" : "閉じる [Enter]"}</button>
        </div>
      </div>
    </div>
  `;
}

function renderRenameOverlay(app) {
  return `
    <div class="battle-modal-overlay" data-action="cancel-rename">
      <div class="battle-modal rename-modal" role="dialog" aria-modal="true" aria-label="呼称の変更">
        <div class="panel-head"><span>呼称の変更</span></div>
        <p class="muted" style="font-size:12px; margin-top:0;">新しい名前を刻む。空欄のままなら「白紙」になる。</p>
        <input class="input" id="rename-input" type="text" maxlength="16" value="${esc(app.renameDraft ?? app.player.name)}" placeholder="白紙" />
        <div class="btn-row" style="margin-top:10px; justify-content:flex-end;">
          <button class="btn" data-action="cancel-rename">やめる</button>
          <button class="btn is-primary" data-action="confirm-rename">この名前にする</button>
        </div>
      </div>
    </div>
  `;
}


function renderTutorialBox(app) {
  const t = app.tutorial;
  return `
    <div class="tutorial-overlay">
      <div class="tutorial-box">
        <div class="panel-head">
          <span>バルドの手ほどき — ${esc(t.title)}</span>
        </div>
        <p class="tutorial-text">${esc(formatDialogText(t.text, app.player))}</p>
        <div class="btn-row" style="justify-content:flex-end;">
          <button class="btn is-primary" data-action="tutorial-close">わかった</button>
        </div>
      </div>
    </div>`;
}

function renderHelpOverlay(app) {
  const items = [
    ["用語：AVとCT", "AVは行動の重さ。小さいほど次に早く動ける。1.00が標準で、0.80なら標準より軽く、1.45なら重い。CTは再使用までの手番数。説明欄では原則として「再使用まで2手番」のように書く。"],
    ["能力と育成", "攻撃は物理火力、防御は被物理軽減、魔力は魔法火力と魔法軽減、技は命中・会心・弩系火力、速は行動回転と回避、運は会心・状態異常・ドロップ・賭博系に反映される。APはステータス、SPは主職1＋サブ2のサブスキルラインに振る。六角形チャートは6能力の輪郭。育成画面の割り振りは仮振り→[確定する]でロックされ、確定済み分は下げられない。振り直しは[リセット]（確認付き）のみ。戦闘中のレベルアップで開く割り振りは操作ごとに保存され、途中でリロードするとその時点の割り振りで確定扱いになる。"],

    ["連戦探索と未確定戦利品", "ダンジョンは3/5/10戦の連戦。HP・MP・ポーチは引き継がれる。戦利品は帰還するまで未確定で、全滅すると半分を失う。分岐では採取・野営・撤退を選べる。探索途中でリロード・タイトルへ戻ると未確定戦利品と食事効果は消えるが、経験値・撃破記録・討伐依頼の進捗は残る。採取依頼の進捗は素材を持ち帰るまで確定せず、中断時は探索開始時の進捗へ戻り食事代が返金される。全滅時の保持は素材の種類ごとに切り捨てて数える。"],
    ["属性と弱点", "攻撃には炎・水・風・雷・土・闇・光の属性が付くものがある。敵ごとに弱点属性が1つ、耐性属性が1つある。弱点を突くと通常の敵でダメージ140%、ボスで120%になる。耐性属性だと通常70%、ボス85%に減る。無属性の攻撃は常に100%。弱点と耐性は、倒した敵なら図鑑と戦闘画面で確認できる。状態異常の継続ダメージには属性倍率は乗らない。賢者のアトリビュートソニックは撃つ前に属性を選べる。異なる3属性の魔法を当てるとマナリチャージが発動し、最大MPの10%回復と次の魔法の威力125%が付く。"],
    ["新主職3職（魔法剣士・陰陽師・魔術師）", "魔法剣士は剣印で剣に属性を宿す（切替はMP12・行動消費なし・切替直後の1撃は追撃200%・切替後2手番は再切替不可）。通常攻撃と物理技に魔法追撃（魔力の60%）が乗り、魔剣は弱点属性ダメージを増幅する。陰陽師は五行（風・炎・土・雷・水）の札を上限10枚まで貼り、五芒星陣で札5枚を任意起爆する。相生順（風→炎→土→雷→水）に貼ると2枚分進む。魔術師はオーバーチャージで詠唱手番（1〜3手番、58ptで4手番）を設定し、完成で魔法150%／320%／550%／750%・必中。詠唱中は被ダメージ+25%、被弾ごとに20%で中断する。適正武器は魔法剣士＝魔剣、陰陽師＝扇・法具、魔術師＝魔導書。"],
    ["新サブ3本・改稿・オフハンド・転職", "属性術は弱点を突くほど強くなり、70pt属性崩壊は5手番だけ敵の全耐性を弱点化する（魔法220%、1戦闘1回）。魔力増幅は消費MPで魔法威力が伸び、魔力圧・魔力過負荷・魔力解放の合計上限は180%。呪符術は札技で遅延と束縛を配る。スナイパーは敵の行動で照準が溜まり（予兆で+2）、射撃で消費して威力と貫通が伸びる。3段以上で確定会心＋遅延、予兆中断は1戦闘3回まで。重騎士は被弾で衝撃が溜まり（受けたダメージの10%、上限100）、盾撃30・城壁返し40・重剣撃50・衝撃解放は全消費。オフハンド枠は指輪・腕輪が全職共通、双剣士は剣、アサシンは短剣、魔術師は魔導書、陰陽師は法具・呪具、重騎士は盾を持てる。左手武器は全ステータス30%反映。転職（主職／サブ変更）は本編クリア後に解放され、育成タブの中の「転職」で行う。主職変更100,000G、サブ変更50,000Gで、そのラインのSPは全て戻る。未クリアの間は転職に鍵と解放条件が表示される。"],
    ["鉄鋼装甲とブレイク（解体）", "装甲持ちの敵は物理ダメージがカットされる。破甲スキル・パリィ・閃光玉・重破甲爆弾・魔法で装甲を削り切り、解体中（被ダメ150%）に叩き込むのが基本。装甲削りはその行動の全段が終わった後にまとめて適用されるため、破甲した一撃自体は装甲軽減を受ける。ブレイクの残りは敵の行動ごとに減る。"],
    ["CTBタイムライン・予兆・パリィ", "上部のタイムラインが行動順。敵の次手予兆を見て、タメ強撃にはパリィ待機・防御・閃光玉で備える。戦闘速度は1x/2x/3x切替（[F]キー）。速度1xでは敵の着弾±65ms（ボス必中大技±55ms）に画面タップでジャストパリィ（75%軽減＋反撃）。攻撃ごとにタイミングの速度がランダムに変化する。早押しは200%のカウンター被弾になるので、自信がない技は見送る判断も大事だ。早押しの2.0倍は多段攻撃の全段に乗る。3手番ごとの恩恵枠（確定会心・与ダメ150%など）はその手番の行動者に付くため、敵の手番に当たると敵が恩恵を受ける。"],
    ["素材（鍛冶）と納品品（ギルド・換金）の違い", "鍛冶素材は鍛造・強化専用で売却できない。納品品はクラフトに使えず、ギルドの納品依頼や換金でゴールドに替える。消耗品の購入と納品品の換金は街の道具屋、ポーチ編成・一括補充と所持品の確認はアイテムボックスタブの[ポーチ]・[素材]、依頼の受注・報告は街の掲示板に集約されている。ゴールドは強化・食事・ポーチ拡張・設計図・切り札消耗品に使う。"],
    ["刻印石（v1.2）", "刻印枠は5枠（アクティブ3・パッシブ2）で、Lv.100／200／300／400／500の順に解放される。謎の刻印（最大HP・MP+20%）はラスボス『アスモダイ』を初めて倒すと手に入るドロップ品で、最初のパッシブ枠専用。Lv.100で効果が有効になる。アクティブ刻印は借りた技・反応を戦闘で使え（消費MP・再使用は元スキル準拠）、パッシブ刻印は常在効果が付く。すでにSPで習得済みの技・常在と重なる刻印は効果が重ならない。刻印石の所持上限は500個で、特級（ミシック）は取得時に自動ロックされる。SP総量は240で打ち止めとなり、Lv.69以降は代わりにレベルごとにAP+2される。刻印石は迷宮で未鑑定のルーン石として落ち（通常・属性特化戦20%／主は1〜2個確定）、主を倒した後の報酬確認で全部まとめて無料鑑定する。途中帰還・敗北では未鑑定を持ち帰れず、拠点での鑑定もない。不要な石は再刻印（石5個＋50,000G、新しい石のレア帯はアンコモン60%／レア30%／エピック8%／ミシック2%）で作り直せる。ロック中・装備中は再刻印の材料にできない。"],
    ["古代竜と精霊の迷宮", "本編クリア（第10章「白紙の玉座」の主を倒す）で解放される、探索タブの下の迷宮タブから入る7戦固定の周回ダンジョン。未解放の間は迷宮タブに鍵と解放条件が表示され、入場できない。通常5戦（敵1〜2体）、属性特化ドラゴン・精霊のランダム3体同時戦、最後に迷宮の主（精霊王／マスタードラゴンが入場ごとに交互）と戦う。難易度帯はLv.100／200／300／400／500の5段階で、帯が高いほど敵が強く経験値・金・素材と刻印のレア帯率が増える（ミシック率は帯1の2%から帯5の6%まで）。HP・MP・ポーチは持ち越し、食事の注文も通常探索と同じく消費される。途中帰還では戦利品が確定し、敗北では一部を失う。未鑑定のルーン石は途中帰還・敗北では持ち帰れない。"],
    ["仮想戦闘（クリア後）", "本編クリア後、拠点の古代の記録装置から章ボス11体（レオン含む）と再戦できる。個別再戦は本編同等と強化版（HP200%・攻撃130%）の2段階、連続記録は強化版11体をHP・MP・ポーチ持ち越しで倒す。敗北ペナルティはなく、ポーチの消費も戦闘前へ戻り、食事注文も消費されない。報酬は金が中心で、初回記録では素材も多めに出る。連続記録の完走ボーナスは30,000G。主職変更100,000Gの稼ぎ場として周回できる。"],
    ["操作一覧", "PC推奨。1通常攻撃／2防御／3ポーチ、スキルは6枠1ページで上段QWE・下段ASD（6件超は←→キー／マウスホイール／前後ボタンでページ送り）。ポーチ選択中は1〜9でアイテム選択、Enter/Zで使用、Aで錬金・増幅、Backspace/Esc/Xで戻る（この間、攻撃・防御・スキルキーは無効）。Space/Z/Enter/Pでジャストパリィ（Zはパリィ専用でスキルキーと競合しない）、F速度、Lログ、I解析、Mミュート、B撤退、K訓練リセット、分かれ道は1/2/3と矢印＋決定。探索外では1〜8でタブ切替。モーダル表示中は背面のキー操作を受け付けず、Esc/Backspaceで閉じる。"],
    ["各章ボス攻略目安", "1章Lv.9、2章Lv.15、3章Lv.22、4章Lv.29、5章Lv.36、6章Lv.43、7章Lv.50、8章Lv.57、9章Lv.64、10章Lv.74（対策装備+2前提）。"],
    ["状態異常とバフの持続の数え方", "状態異常タグの数字は継続ダメージの残り回数。封印と、混乱・剥離・忘却・風圧・重圧の付随効果（命中低下など）は、その数字より1手番早く切れる（例：付与直後に封印3と出ても、MPスキルが封じられるのは自手番2回分）。敵に付けたデバフ（魔力浸食・腐食酸瓶・妨害の煙筒など）と、敵の手番中に付いた反応バフ（闘志燃焼など）は、タグの残り手番が実効どおりに表示される。会心率は最低3%、状態異常の付与率は最低5%の下限があり、完全耐性でもわずかに通る。敵がスタンで行動を飛ばした手番は、バフ・ブレイク・転換構えの残り手番が減らない。"],
    ["食事処「灰の竈」と食事の注文", "食事（1探索バフ）は街の食事処「灰の竈」で注文する。代金は注文時に支払い、次の探索に出発した時点で自動で付いて消費される。出発画面では注文できない。出発前なら食事処で取消（全額返金）・変更ができる。"],
  ];
  const shownItems = app.helpSection === "growth" ? items.slice(0, 1) : items;
  return `
    <div class="battle-modal-overlay" data-action="close-help">
      <div class="battle-modal help-modal" role="dialog" aria-modal="true" aria-label="取扱説明書">
        <div class="panel-head">
          <span>${app.helpSection === "growth" ? "育成の説明" : "取扱説明書"}</span>
          <button class="btn is-sm" data-action="close-help">閉じる [Esc]</button>
        </div>
        ${shownItems.map(([title, body], i) => `
          <div class="help-item">
            <div class="help-item-title">${i + 1}. ${esc(title)}</div>
            <p class="help-item-body">${esc(body)}</p>
          </div>`).join("")}
      </div>
    </div>`;
}
