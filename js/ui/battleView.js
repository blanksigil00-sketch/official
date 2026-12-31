import { ELEMENT_DEFS, calcDropRate, normalizeBattleSpeed } from "../calc.js";
import { JUST_PARRY_CONFIG, TRAINING_PARRY_PATTERNS, canUseSkill, getLiveUnits, getTimelinePreview } from "../battle.js";
import { COURSE_DEFS, LABYRINTH_TIERS, STORY_MAP_ORDER, getOrderedMeal, getPendingLootCount, isLabyrinthUnlocked, isMapCleared, isMapUnlocked, labyrinthExpectedReward, labyrinthPools, normalizeCourse, normalizeLabyrinthTier } from "../expedition.js";
import { MAX_ACTIVE_QUESTS, getPouchCapacity, getQuestProgress, pouchItemLimit } from "../state.js";
import { battleSkillEntries, elementChip, esc, getSkillRoleClass, rarityLabel, sortConsumables } from "./common.js";
import { renderBattleBackground, renderItemSprite, renderVisualSlot } from "./svgAssets.js";
import { CUSTOM_ENEMY_SPRITE_IDS, renderEnemyVisual, spriteForEnemy } from "./enemySvg.js";
import { renderGrowthView } from "./skillsView.js";
import { renderItemPouchBoard, renderTrainingSettings } from "./townView.js";
import { learnedSigilIds, renderPresetQuickBar, sigilDetailHtml } from "./equipView.js";
import { calcFreeAp, calcFreeSp, resolveSigilInstance, sigilIconPath, sigilRarityRank } from "../growth.js";


const STATUS_ICON_LABELS = {
  poison: "毒", burn: "灼熱", frost: "凍傷", seal: "封印", gale: "風圧", pressure: "重圧",
  confusion: "混乱", peel: "剥離", oblivion: "忘却", stun: "スタン",
};

function buffIconName(bf) {
  const id = String(bf.id || "");
  if (bf.guaranteedCrit) return "guaranteed_crit";
  if (bf.nextMpHalf) return "mp_half";
  if (bf.regenMpFlat || bf.mpRegenBonus) return "mp_regen";
  if (bf.regenHpRate) return "regen";
  if (bf.followUpRateBonus || bf.followUpExtraRolls) return "follow_up";
  if (bf.counterMultBonus) return "counter";
  if (bf.consumeOnAttack || bf.nextAttackDmgBonus || bf.nextAttackDefPen) return "next_attack";
  if (bf.accDown) return "acc_down";
  if (bf.magicalTakenRate) return "taken_up";
  if (bf.atkRate) return bf.atkRate > 0 ? "atk_up" : "atk_down";
  if (bf.defRate) return bf.defRate > 0 ? "def_up" : "def_down";
  if (bf.magRate) return bf.magRate > 0 ? "mag_up" : "mag_down";
  if (bf.spdRate) return bf.spdRate > 0 ? "spd_up" : "spd_down";
  if (bf.critBonus) return bf.critBonus > 0 ? "crit_up" : "crit_down";
  if (bf.evadeFlat) return bf.evadeFlat > 0 ? "evade_up" : "evade_down";
  if (bf.allMitFlat) return "resist_up";
  if (bf.dmgMultBonus || bf.physDmgMult || bf.atkMult) return "atk_up";
  if (id.includes("erosion")) return "curse";
  if (id.includes("guard") || id.includes("wall") || id.includes("fort")) return "def_up";
  return "resist_up";
}

function renderStatusIcons(items, cls = "") {
  if (!items.length) return "";
  return `<div class="status-icon-rail ${cls}" aria-label="付与中の効果">${items.map((it) => `
    <span class="status-icon" title="${esc(it.detail)}" aria-label="${esc(it.detail)}">
      <img src="assets/status/${esc(it.icon)}.webp" alt="" loading="lazy">
      ${it.count ? `<span class="status-icon-count">${esc(it.count)}</span>` : ""}
      ${it.turns ? `<span class="status-icon-turns">${esc(it.turns)}</span>` : ""}
    </span>`).join("")}</div>`;
}

function buffIconItems(buffs) {
  return (buffs || []).map((bf) => {
    const turns = bf.permanent ? "∞" : bf.consumeOnAttack ? "次" : bf.durationTurns + (bf.justApplied && bf.appliedByOpponent ? 1 : 0);
    const detail = `${bf.label}${bf.description ? `：${bf.description}` : ""}${bf.permanent ? "（戦闘終了まで継続）" : bf.consumeOnAttack ? "（次撃で消費）" : `（残り${turns}手番）`}`;
    return { icon: buffIconName(bf), detail, turns, count: bf.stacks > 1 ? `x${bf.stacks}` : "" };
  });
}

function statusIconItems(statuses) {
  return Object.entries(STATUS_ICON_LABELS)
    .filter(([key]) => statuses?.[key])
    .map(([key, label]) => ({ icon: key, detail: `${label}（残り${statuses[key].turns}手番）`, turns: statuses[key].turns }));
}

export function renderHuntView(app) {
  if (!app.expedition) {
    return `<div class="exp-select-screen">${renderExpeditionSelect(app)}</div>`;
  }
  const exp = app.expedition;
  if (exp.mode === "battle" && app.battle) {
    return renderCombatView(app);
  }
  const headerBar = renderExpeditionTopBar(exp, app.data, app.storyReactions);
  if (exp.mode === "branch") {
    return `<div class="exp-screen">${headerBar}${renderBranchNodeView(app)}</div>`;
  }
  if (exp.mode === "treasure") {
    return `<div class="exp-screen">${headerBar}${renderTreasureView(app)}</div>`;
  }
  if (exp.mode === "summary_clear" || exp.mode === "summary_retreat" || exp.mode === "summary_defeat") {
    return `<div class="exp-screen">${headerBar}${renderExpeditionSummary(app)}</div>`;
  }
  return `<div class="exp-screen">${headerBar}${renderCombatView(app)}</div>`;
}

// CTBタイムラインのセルだけを生成する（ホバー時はこれで .timeline-strip の
// innerHTML のみを差し替え、画面全体を再描画しない）。
export function renderTimelineCells(app) {
  const b = app.battle;
  if (!b) return "";
  const timeline = getTimelinePreview(b, app.player, app.data, app.hoverAvWeight || 1.0);
  // 行動順バー（v1.1.12）：自はジョブ立ち絵、敵は敵スプライトの小アイコン＋名前。
  // v1.2：複数敵では各セルの敵ごとにアイコン・名前を出す。
  return timeline
    .map((t, idx) => {
      const enemy = t.isPlayer ? {} : (b.enemies?.[t.enemyIndex] || b.enemy || {});
      const enemyId = enemy.defId || enemy.id || "";
      const enemySprite = spriteForEnemy(enemy);
      const enemySrc = enemy.image || (CUSTOM_ENEMY_SPRITE_IDS.has(enemyId) ? `assets/enemies/${enemyId}.webp` : enemySprite.src);
      const enemyFilter = enemy.image || CUSTOM_ENEMY_SPRITE_IDS.has(enemyId) ? "" : (enemySprite.filter || "").replace(/drop-shadow\([^)]*\)/, "").trim();
      const name = t.isPlayer ? (app.player.name || "自分") : (enemy.name || t.name || "敵");
      const icon = t.isPlayer
        ? `<img class="tl-icon" src="assets/jobs/${esc(app.player.mainJobId)}.webp" alt="" decoding="async" onerror="this.remove()">`
        : `<img class="tl-icon" src="${esc(enemySrc)}" alt="" decoding="async"${enemyFilter ? ` style="filter:${esc(enemyFilter)}"` : ""} onerror="this.remove()">`;
      return `
      <div class="tl-cell ${t.isPlayer ? "is-player" : "is-enemy"} ${idx === 0 ? "is-first" : ""}" title="${idx === 0 ? "現在の手番・" : ""}${t.turnNum}手目：${esc(name)}${t.bonus ? `・恩恵：${esc(t.bonus.label)}` : ""}" aria-label="${idx === 0 ? "現在の手番、" : ""}${t.turnNum}手目 ${esc(name)}${t.bonus ? `、恩恵 ${esc(t.bonus.label)}` : ""}">
        <span class="tl-main">${icon}<span class="tl-name">${esc(name)}</span></span>${t.bonus ? `<span class="tl-bonus">${esc(t.bonus.short)}</span>` : ""}
      </div>`;
    })
    .join("");
}

// 進行表示：10戦でも崩れないプログレスドット形式。
// 戦闘は丸、分岐は菱形、最終戦は魔将／中ボスの印を付ける。
export function renderProgressHtml(exp) {
  const battleTotal = exp.course || exp.steps.filter((st) => st.type === "battle").length;
  let battleSeen = 0;
  let currentBattle = 0;
  const dots = exp.steps
    .map((st, idx) => {
      const done = idx < exp.stepIdx || exp.mode === "summary_clear";
      const cur = idx === exp.stepIdx && (exp.mode === "battle" || exp.mode === "branch" || exp.mode === "treasure");
      if (st.type === "battle") {
        battleSeen += 1;
        if (cur || (done && battleSeen <= battleTotal)) currentBattle = battleSeen;
      }
      const cls = cur ? "is-current" : done ? "is-done" : "";
      if (st.type === "branch") {
        return `<span class="progress-dot is-branch ${cls}" title="分岐：${esc(st.label)}"></span>`;
      }
      if (st.type === "treasure") {
        return `<span class="progress-dot is-treasure ${cls}" title="宝箱：${esc(st.label)}">宝</span>`;
      }
      const mark = exp.isLabyrinth && st.isBossNode ? "主" : st.isBossNode ? "魔" : st.isFinal ? "将" : st.isMidBoss ? "強" : "";
      return `<span class="progress-dot ${st.isFinal ? "is-final" : ""} ${cls}" title="${esc(st.label)}">${mark}</span>`;
    })
    .join("");
  const shownBattle = exp.mode === "summary_clear" ? battleTotal : Math.max(1, currentBattle || 1);
  return `<span class="progress-label num">第${shownBattle}戦／全${battleTotal}戦</span><span class="progress-dots">${dots}</span>`;
}

function renderStepsHtml(exp) {
  return renderProgressHtml(exp);
}

// 戦闘速度トグル（1x→2x→3x→1x）。[F]キーでも切替できる（Sはスキルキー）。
export function renderSpeedButton(app, extraClass = "") {
  const speed = normalizeBattleSpeed(app.battleSpeed);
  return `<button class="btn speed-btn ${extraClass}" data-action="cycle-battle-speed" title="戦闘速度を切り替える [F]"><span class="speed-label">速度: ${speed}x</span><span class="cmd-sub">[F] 1x / 2x / 3x</span></button>`;
}

function renderLootBadge(exp, data) {
  const lootCnt = getPendingLootCount(exp);
  const matDetail = [
    ...Object.entries(exp.pendingLoot.materials).map(([id, qty]) => `${data.byId.materials[id]?.name || id}x${qty}`),
    ...Object.entries(exp.pendingLoot.consumables || {}).map(([id, qty]) => `${data.byId.consumables[id]?.name || id}x${qty}`),
  ].join("、");
  return `
    <div class="pending-loot-pill num" title="未確定戦利品 ${esc(matDetail)}">
      未確定 <span class="c-warn">${lootCnt.gold}G</span>・戦利品${lootCnt.matTotal + lootCnt.consumableTotal}
    </div>`;
}

export function renderStoryReactions(reactions) {
  if (!Array.isArray(reactions) || reactions.length === 0) return "";
  return `<div class="story-reactions" role="status">${reactions.map((r) => `<p class="story-reaction"><strong>${esc(r.speaker)}</strong><span>${esc(r.text)}</span></p>`).join("")}</div>`;
}

function renderExpeditionTopBar(exp, data, storyReactions = []) {
  const hpPct = Math.max(0, Math.min(100, Math.round((exp.hp / exp.maxHp) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((exp.mp / exp.maxMp) * 100)));
  return `
    <div class="panel exp-topbar">
      <div class="exp-steps-row">
        <strong class="exp-map-name">${esc(exp.mapName)}・${exp.course || 3}戦${esc(exp.courseLabel || "")}</strong>
        <div class="step-track">${renderStepsHtml(exp)}</div>
      </div>
      <div class="exp-status-row">
        <div class="num" style="font-size:12px;">
          引継ぎHP <span class="c-hp">${exp.hp}/${exp.maxHp}</span>（${hpPct}%）・MP <span class="c-mp">${exp.mp}/${exp.maxMp}</span>（${mpPct}%）・ポーチ残 <span class="c-warn">${exp.pouch.length}</span>
        </div>
        ${renderLootBadge(exp, data)}
      </div>
      ${renderStoryReactions(storyReactions)}
    </div>
  `;
}

// 章メタ（章タイトルと主な状態異常）。章タブ・章タイトル行の表示用。
export const CHAPTER_META = {
  1: { name: "鉄と砲火の要塞", ailment: "耐爆・破甲" },
  2: { name: "霧雨の古戦場", ailment: "毒（弱）" },
  3: { name: "腐食の廃都", ailment: "毒" },
  4: { name: "紅蓮の狂宴場", ailment: "灼熱" },
  5: { name: "白銀の刻印炉", ailment: "灼熱＋封印" },
  6: { name: "凍てつく記録廊", ailment: "凍傷" },
  7: { name: "黒鉄の英霊墓", ailment: "重圧" },
  8: { name: "黄金の秤宮", ailment: "混乱" },
  9: { name: "幾何学の門", ailment: "剥離" },
  10: { name: "白紙の玉座", ailment: "忘却" },
};

// 章が解放済みか（章内いずれかのステージが解放されていれば解放扱い）。
export function isChapterUnlocked(chapter, player, data) {
  return data.maps.some((m) => (m.act || 1) === chapter && isMapUnlocked(m, player));
}

// 探索タブの初期選択章：前回選択（解放済みの場合のみ）→ 解放済みの最新章。
export function resolveExploreChapter(app) {
  const chapters = [...new Set(app.data.maps.map((m) => m.act || 1))].sort((a, b) => a - b);
  const unlocked = chapters.filter((c) => isChapterUnlocked(c, app.player, app.data));
  const prev = Number(app.exploreChapter);
  if (unlocked.includes(prev)) return prev;
  return unlocked.length ? unlocked[unlocked.length - 1] : chapters[0] || 1;
}


// v1.1.17 迷宮タブ：難易度帯を選んで7戦周回へ入る。入場前チェックは入れない。
// v1.2.01 本編クリアまでは鍵をかけ、存在と解放条件だけを見せる。
export function renderLabyrinthView(app) {
  const p = app.player;
  if (!isLabyrinthUnlocked(p)) {
    return `
  <div class="labyrinth-screen">
    <div class="panel labyrinth-panel labyrinth-locked">
      <div class="panel-head"><span>古代竜と精霊の迷宮</span><span class="tag is-danger">未解放</span></div>
      <p class="labyrinth-lock-mark" aria-hidden="true">鍵</p>
      <p style="font-size:13px; margin-top:0;">
        滝と吊り橋の奥に、古代竜と精霊が棲む迷宮への入口がある。だが今は固く閉ざされ、入ることはできない。
      </p>
      <p style="font-size:13px;">
        解放条件：<strong>本編クリア</strong>（第10章「白紙の玉座」の主を倒す）
      </p>
      <p class="muted" style="font-size:12px;">
        クリア後の周回ダンジョン。刻印石はこの迷宮で手に入る。装備タブの刻印石・再刻印は未解放でも確認できる。
      </p>
      ${app.labyrinthMsg ? `<p class="item-msg" role="status">${esc(app.labyrinthMsg)}</p>` : ""}
      <div class="btn-row">
        <button class="btn map-start-btn" disabled aria-disabled="true">鍵がかかっている（本編クリアで解放）</button>
      </div>
    </div>
  </div>`;
  }
  const data = app.data;
  const tier = normalizeLabyrinthTier(app.labyrinthTier || p.settings?.labyrinthTier || 1);
  const rec = p.labyrinthRecords || { runs: 0, clears: 0, clearsByTier: {}, bossClears: { passive: 0, active: 0 }, bestTierCleared: 0 };
  const pools = labyrinthPools(data);
  const nextBoss = (rec.runs || 0) % 2 === 0 ? pools.bossActive : pools.bossPassive;
  const orderedMeal = getOrderedMeal(p);
  const tierButtons = LABYRINTH_TIERS.map((t) => {
    const reward = labyrinthExpectedReward(t.tier);
    const clears = rec.clearsByTier?.[t.tier] || rec.clearsByTier?.[String(t.tier)] || 0;
    return `
      <button type="button" class="btn labyrinth-tier-btn ${t.tier === tier ? "is-primary" : ""}"
        data-action="set-labyrinth-tier" data-tier="${t.tier}" aria-pressed="${t.tier === tier}">
        <span>Lv.${t.lv}帯</span>
        <span class="cmd-sub num">完走目安 EXP約${reward.exp.toLocaleString("ja-JP")}・約${reward.gold.toLocaleString("ja-JP")}G・素材ボーナス${reward.clearBonusMats}個${clears ? `・踏破${clears}回` : ""}</span>
      </button>`;
  }).join("");
  const reward = labyrinthExpectedReward(tier);
  return `
  <div class="labyrinth-screen">
    <div class="panel labyrinth-panel">
      <div class="panel-head"><span>古代竜と精霊の迷宮</span><span class="tag num">7戦固定・周回</span></div>
      <p class="muted" style="font-size:12px; margin-top:0;">
        滝と吊り橋の奥に、古代竜と精霊が棲む迷宮。通常5戦（敵1〜2体）、属性特化ドラゴン・精霊のランダム3体同時戦、
        最後に迷宮の主と戦う7戦固定の周回ダンジョン。HP・MP・ポーチは戦闘間で持ち越す。
        主は入場ごとに精霊王とマスタードラゴンが交互に現れる（次回：${esc(nextBoss?.name || "？？？")}）。
      </p>
      <div class="course-select-label">難易度帯（敵の強さ・経験値・金・素材・刻印のレア帯率が上がる）</div>
      <div class="labyrinth-tier-row">${tierButtons}</div>
      <div class="num" style="font-size:12px; margin-top:8px;">
        現在Lv.${p.lv}／ポーチ ${p.pouch.length}/${getPouchCapacity(p)}／食事：${orderedMeal ? esc(orderedMeal.name) : "未設定"}／
        入場 ${rec.runs || 0}回・踏破 ${rec.clears || 0}回（精霊王 ${rec.bossClears?.passive || 0}回・マスタードラゴン ${rec.bossClears?.active || 0}回）
      </div>
      <p class="muted" style="font-size:12px;">
        Lv.${LABYRINTH_TIERS[tier - 1].lv}帯の完走目安は経験値約${reward.exp.toLocaleString("ja-JP")}・金約${reward.gold.toLocaleString("ja-JP")}G＋素材＋未鑑定のルーン石約${reward.sigilExpected.toFixed(1)}個
        （通常・属性特化戦20%／主は1〜2個確定。レア帯率はアンコモン${Math.round(reward.sigilWeights.uncommon * 100)}%／レア${Math.round(reward.sigilWeights.rare * 100)}%／エピック${Math.round(reward.sigilWeights.epic * 100)}%／ミシック${(reward.sigilWeights.mythic * 100).toFixed(1).replace(/\.0$/, "")}%）。
        鑑定は主を倒した後の報酬確認で全部まとめて行う。途中帰還・敗北では未鑑定を持ち帰れない。
      </p>
      ${app.labyrinthMsg ? `<p class="item-msg" role="status">${esc(app.labyrinthMsg)}</p>` : ""}
      <div class="btn-row">
        <button class="btn is-primary map-start-btn" data-action="start-labyrinth" data-tier="${tier}">Lv.${LABYRINTH_TIERS[tier - 1].lv}帯で迷宮へ入る（7戦）</button>
      </div>
    </div>
  </div>`;
}

// 探索タブ（出撃選択）：訓練場は街の[訓練場]施設へ移設済み。
// PCは左カラム（食事ショートカット＋受注中依頼の小型表示）／右カラム（章タブ＋ダンジョン一覧）、
// スマホは縦順（食事バー → 章タブ＆ダンジョン → 小型依頼）。grid-area で並びを切り替える。
function renderExpeditionSelect(app) {
  const p = app.player;
  const data = app.data;
  const activeQuests = Object.keys(p.quests.active || {}).map((id) => data.byId.quests[id]).filter(Boolean);
  const selectedCourse = normalizeCourse(app.selectedCourse || p.settings?.expeditionCourse || 3);
  const chapters = [...new Set(data.maps.map((m) => m.act || 1))].sort((a, b) => a - b);
  const selectedChapter = resolveExploreChapter(app);

  // 連戦数（コース）はダンジョンをタップした展開枠の中で選ぶ2段階UI。
  // 初期表示ではコースボタンを並べず、戦闘速度だけをコンパクトに置く。
  const courseBar = `
    <div class="speed-select">
      <span class="course-select-label">戦闘速度</span>
      ${[1, 2, 3]
        .map(
          (n) =>
            `<button class="btn is-sm ${normalizeBattleSpeed(app.battleSpeed) === n ? "is-primary" : ""}" data-action="set-battle-speed" data-speed="${n}">${n}x</button>`
        )
        .join("")}
      <span class="muted" style="font-size:11px;">戦闘中は [F] キーでも切替。1xでは着弾に合わせるジャストパリィが有効、2x/3xは周回モード</span>
    </div>`;

  // ダンジョン一覧は1〜2行のコンパクト行。タップでその場に展開し、
  // 連戦数（現行3/5/10戦コース）を選んで出撃する2段階フロー。
  // 既存ステージID（1-1〜10-5）・クリアフラグ・依頼・次章解放は一切変更しない。
  const orderedMealForReminder = getOrderedMeal(p);
  const renderMapCard = (m) => {
    const bossStep = [...m.steps].reverse().find((st) => st.type === "battle");
    const previewEnemy = data.byId.enemies[bossStep?.encounters?.[0]?.enemyId];
    const isBossMap = Boolean(bossStep?.isBossNode);
    const finalLabel = isBossMap ? "最深部で魔将と対峙する" : "最後は区画の主と対峙する";
    const unlocked = isMapUnlocked(m, p);
    const cleared = isMapCleared(m, p);
    const idx = STORY_MAP_ORDER.findIndex((x) => x.mapId === m.id);
    const prevMap = idx > 0 ? data.byId.maps[STORY_MAP_ORDER[idx - 1].mapId] : null;
    const expanded = unlocked && app.exploreSelectedMapId === m.id;
    const ailment = CHAPTER_META[m.act || selectedChapter]?.ailment || "";
    const rowInner = `
        <span class="map-row-main">
          <span class="tag is-strong num">${esc(m.storyNo || "")}</span>
          <strong class="map-row-name">${esc(m.name)}</strong>
          ${cleared ? `<span class="tag is-clear">CLEAR</span>` : ""}
          ${isBossMap ? `<span class="tag is-danger">ボス</span>` : ""}
        </span>
        <span class="map-row-meta num">推奨 Lv.${m.recommendedLv}${ailment ? `・${esc(ailment)}` : ""}</span>
        <span class="map-row-chevron" aria-hidden="true">${unlocked ? (expanded ? "▲" : "▼") : "施錠"}</span>`;
    const row = unlocked
      ? `<button type="button" class="map-row ${expanded ? "is-expanded" : ""}" data-action="select-explore-map" data-map="${m.id}" aria-expanded="${expanded}">${rowInner}</button>`
      : `<div class="map-row is-locked" aria-disabled="true">${rowInner}
           <span class="map-row-lock-note">解放条件：${esc(prevMap?.storyNo || "")} ${esc(prevMap?.name || "前のダンジョン")}を踏破</span>
         </div>`;
    if (!expanded) return `<div class="map-entry">${row}</div>`;
    const courseButtons = Object.values(COURSE_DEFS).map((c) => `
          <button class="btn course-btn ${selectedCourse === c.battles ? "is-primary" : ""}" data-action="set-course" data-course="${c.battles}" aria-pressed="${selectedCourse === c.battles}">
            <span>${c.battles}戦・${c.label}</span>
            <span class="cmd-sub num">戦利品×${c.rewardMult.toFixed(2).replace(/0$/, "")}${c.battles === 10 ? "・5戦目に中間強敵" : ""}</span>
          </button>`).join("");
    return `
    <div class="map-entry is-expanded">
      ${row}
      <div class="map-expand">
        ${m.focusLabel ? `<div class="map-expand-focus">${esc(m.focusLabel)}</div>` : ""}
        <p class="muted map-expand-desc">${esc(m.description)}</p>
        <div class="map-expand-final">${finalLabel}（${esc(previewEnemy?.name || "")}）</div>
        <div class="course-select map-course-select">
          <span class="course-select-label">連戦数</span>
          ${courseButtons}
        </div>
        <div class="map-precheck num">食事：${orderedMealForReminder ? esc(orderedMealForReminder.name) : "未設定"} ／ ポーチ：${p.pouch.length}/${getPouchCapacity(p)}${isBossMap ? ` ／ ボス攻略目安 Lv.${[9,15,22,29,36,43,50,57,64,74][(m.act||1)-1]}（対策装備+2）${p.lv <= [9,15,22,29,36,43,50,57,64,74][(m.act||1)-1]-5 ? " ※Lv不足注意" : ""}` : ""}</div>
        ${orderedMealForReminder ? "" : `<div class="map-meal-reminder" role="note">※食事バフ未設定</div>`}
        <div class="btn-row">
          <button class="btn is-primary map-start-btn" data-action="start-expedition" data-map="${m.id}">${isBossMap ? `ボス挑戦（最終戦は魔将固定・${selectedCourse}戦コースで出撃）` : `${selectedCourse}戦コースで出撃する`}</button>
        </div>
      </div>
    </div>`;
  };

  // 章タブバー（1〜10章）。未解放章はロック表示で disabled、全クリア章は ✓。
  const chapterTabs = `
    <div class="chapter-tab-bar" role="tablist" aria-label="章選択">
      ${chapters.map((chapter) => {
        const maps = data.maps.filter((m) => (m.act || 1) === chapter);
        const unlocked = isChapterUnlocked(chapter, p, data);
        const allCleared = maps.length > 0 && maps.every((m) => isMapCleared(m, p));
        return `<button class="chapter-tab ${chapter === selectedChapter ? "is-active" : ""} ${allCleared ? "is-cleared" : ""} ${unlocked ? "" : "is-locked"}"
          data-action="set-explore-chapter" data-chapter="${chapter}" ${unlocked ? "" : "disabled"}
          title="${unlocked ? `第${chapter}章：${esc(CHAPTER_META[chapter]?.name || "")}` : "未解放（前の章を踏破すると解放）"}">${chapter}章${allCleared ? " ✓" : unlocked ? "" : `<span class="chapter-tab-lock">未解放</span>`}</button>`;
      }).join("")}
    </div>`;

  const chapterMaps = data.maps.filter((m) => (m.act || 1) === selectedChapter);
  const lvMin = Math.min(...chapterMaps.map((m) => m.recommendedLv));
  const lvMax = Math.max(...chapterMaps.map((m) => m.recommendedLv));
  const clearedCount = chapterMaps.filter((m) => isMapCleared(m, p)).length;
  const chapterHead = `
    <div class="chapter-title-row">
      <strong>第${selectedChapter}章：${esc(CHAPTER_META[selectedChapter]?.name || "")}</strong>
      <span class="muted num">推奨Lv.${lvMin}〜${lvMax}・主な備え ${esc(CHAPTER_META[selectedChapter]?.ailment || "")}・踏破 ${clearedCount}/${chapterMaps.length}</span>
    </div>`;
  const mapsHtml = `<div class="map-list">${chapterMaps.map(renderMapCard).join("")}</div>`;

  // 食事ショートカット：注文は街の食事処「灰の竈」（注文時に支払い済み）。
  // 未食事は警告枠＋[食事処へ]、食事済みはバフ要約＋[変更]。どちらも街→食事処へ直行する。
  const orderedMeal = getOrderedMeal(p);
  const mealPanel = orderedMeal
    ? `
    <div class="panel meal-shortcut is-ordered">
      <div class="panel-head"><span>食事（1探索バフ）</span><button class="btn is-sm" data-action="meal-edit">変更</button></div>
      <div class="meal-shortcut-body">注文済み：<strong>${esc(orderedMeal.name)}</strong>（${esc(orderedMeal.desc)}）</div>
      <p class="muted meal-shortcut-note">支払い済み。出発した時点で自動で付き、探索が終わるまで有効。</p>
    </div>`
    : `
    <div class="panel meal-shortcut is-warning">
      <div class="panel-head"><span>食事（1探索バフ）</span><span class="tag is-danger">未食事</span></div>
      <div class="meal-shortcut-body">食事が未設定です（出撃前に食事処でバフを付けられます）</div>
      <div class="btn-row"><button class="btn is-sm is-primary" data-action="meal-edit">食事処へ</button></div>
    </div>`;

  // 受注中のギルド依頼（小型）：1件1〜2行、最大高さ＋枠内スクロール。
  const readyCount = activeQuests.filter((q) => getQuestProgress(p, q).ready).length;
  const questPanel = `
    <div class="panel quest-mini-panel">
      <div class="panel-head">
        <span>受注中の依頼 (${activeQuests.length}/${MAX_ACTIVE_QUESTS})</span>
        ${readyCount > 0 ? `<button class="btn is-sm is-primary" data-action="goto-board">掲示板へ</button>` : ""}
      </div>
      ${
        activeQuests.length === 0
          ? `<p class="muted" style="font-size:12px; margin:0;">受注中の依頼なし。街の掲示板で受注できます。</p>`
          : `<div class="quest-mini-list" data-scroll-key="explore-quests">${activeQuests
              .map((q) => {
                const st = getQuestProgress(p, q);
                return `
                <div class="quest-mini-row ${st.ready ? "is-ready" : ""}">
                  <span class="quest-mini-title">${esc(q.title)}</span>
                  <span class="num ${st.ready ? "c-hp" : ""}">${st.current}/${st.required}${st.ready ? ` <span class="tag is-clear">報告可</span>` : ""}</span>
                </div>`;
              })
              .join("")}</div>`
      }
    </div>`;


  // v1.0.36：ポーチ準備は50枠ボード＋カテゴリタブ＋ミニグリッド＋選択詳細。
  // ボードで中身・空き・未拡張を一目で見せ、出し入れは右の分類グリッドで行う。
  const prepFilter = ["all", "heal", "support", "hinder"].includes(app.pouchPrepFilter)
    ? app.pouchPrepFilter : "all";
  const prepItems = sortConsumables(data.consumables).map((c) => {
    const cur = p.pouch.filter((id) => id === c.id).length;
    const box = Math.max(0, (p.consumables[c.id] || 0) - cur);
    const target = (p.pouchPreset || {})[c.id] || 0;
    const shortage = Math.max(0, target - cur);
    return { c, cur, box, target, shortage };
  });
  const prepVisible = prepItems.filter(({ c }) => prepFilter === "all" || c.category === prepFilter);
  const prepSelected = prepVisible.find(({ c }) => c.id === app.pouchPrepSelectedId) || prepVisible[0] || null;
  const prepShortageByFilter = (filter) => prepItems
    .filter(({ c, shortage }) => shortage > 0 && (filter === "all" || c.category === filter))
    .reduce((sum, x) => sum + x.shortage, 0);
  const prepTabs = [["all", "すべて"], ["heal", "回復"], ["support", "補助"], ["hinder", "妨害"]]
    .map(([v, label]) => {
      const shortage = prepShortageByFilter(v);
      return `<button type="button" class="seg-btn ${prepFilter === v ? "is-active" : ""}" data-action="set-pouch-prep-filter" data-filter="${v}" aria-pressed="${prepFilter === v}">${label}${shortage ? `<span class="pouch-prep-tab-shortage">不足${shortage}</span>` : ""}</button>`;
    }).join("");
  const prepCells = prepVisible.map(({ c, cur, box, shortage }) => {
    const isSel = prepSelected?.c.id === c.id;
    const stateCls = shortage > 0 && box < shortage ? "is-shortage" : cur > 0 ? "is-carried" : "";
    return `
      <button type="button" class="pouch-prep-cell ${stateCls} ${isSel ? "is-selected" : ""}"
        data-action="pouch-prep-select" data-id="${esc(c.id)}" aria-pressed="${isSel}"
        title="${esc(c.name)}：ポーチ ${cur}／箱 ${box}${shortage ? `／不足 ${shortage}` : ""}">
        ${renderItemSprite(c.icon, c.id, "vs-icon pouch-prep-cell-icon", c.name)}
        <span class="pouch-prep-cell-name">${esc(c.name)}</span>
        <span class="pouch-prep-cell-counts num"><span class="is-pouch">持${cur}</span><span>箱${box}</span>${shortage ? `<span class="is-shortage">不足${shortage}</span>` : ""}</span>
      </button>`;
  }).join("");
  let prepDetailHtml = `<span class="muted">この分類のアイテムがありません。</span>`;
  if (prepSelected) {
    const { c, cur, box, shortage } = prepSelected;
    const limit = pouchItemLimit(c.id);
    const limitRoom = Number.isFinite(limit) ? Math.max(0, limit - cur) : Infinity;
    const maxIn = Math.max(0, Math.min(box, getPouchCapacity(p) - p.pouch.length, limitRoom));
    prepDetailHtml = `
      <span class="pouch-prep-detail-main">
        ${renderItemSprite(c.icon, c.id, "vs-icon pouch-prep-detail-icon", c.name)}
        <strong>${esc(c.name)}</strong>
        <span class="num">ポーチ ${cur}／箱 ${box}${shortage ? `／<span class="pouch-prep-shortage-text">不足 ${shortage}</span>` : ""}</span>
      </span>
      <span class="pouch-prep-detail-btns">
        <button type="button" class="btn is-sm" data-action="pouch-move-out" data-id="${esc(c.id)}" data-qty="1" ${cur ? "" : "disabled"} aria-label="${esc(c.name)}をポーチから戻す">－1</button>
        <button type="button" class="btn is-sm" data-action="pouch-move-in" data-id="${esc(c.id)}" data-qty="1" ${maxIn >= 1 ? "" : "disabled"} aria-label="${esc(c.name)}をポーチへ入れる">＋1</button>
        <button type="button" class="btn is-sm is-primary" data-action="pouch-move-in" data-id="${esc(c.id)}" data-qty="${maxIn}" ${maxIn >= 1 ? "" : "disabled"}>MAX</button>
      </span>`;
  }
  const pouchBoardHtml = renderItemPouchBoard({
    data,
    pouch: p.pouch || [],
    capacity: getPouchCapacity(p),
    selectedId: prepSelected?.c.id || null,
    action: "pouch-prep-select",
    shortageCount: prepItems.reduce((sum, x) => sum + x.shortage, 0),
    className: "is-prep-pouch",
  });
  const pouchPrepHtml = `
    <div class="pouch-prep-bar">
      <div class="pouch-prep-head">
        <strong>ポーチ準備 <span class="num">${p.pouch.length} / ${getPouchCapacity(p)}</span></strong>
        ${app.itemMsg ? `<span class="item-msg" role="status">${esc(app.itemMsg)}</span>` : ""}
        <span class="pouch-prep-head-btns">
          <button type="button" class="btn is-sm is-primary" data-action="pouch-restock">一括補充</button>
          ${prepItems.some(({ box, shortage }) => shortage > box) ? '<button type="button" class="btn is-sm pouch-prep-shop-btn" data-action="goto-shop">道具屋へ</button>' : ""}
          <button type="button" class="btn is-sm" data-action="goto-equip">装備・武具</button>
        </span>
      </div>
      ${renderPresetQuickBar(app)}
      <div class="pouch-prep-body">
        ${pouchBoardHtml}
        <div class="pouch-prep-controls">
          <div class="seg-bar pouch-prep-tabs" role="tablist" aria-label="ポーチ準備の分類">${prepTabs}</div>
          <div class="pouch-prep-grid" role="grid" aria-label="ポーチ準備アイテム">${prepCells}</div>
          <div class="pouch-prep-detail">${prepDetailHtml}</div>
        </div>
      </div>
    </div>`;

  return `
    <div class="explore-layout">
      <div class="explore-meal">${mealPanel}</div>
      <div class="panel explore-main">
        <div class="panel-head"><span>連戦探索への出撃（HP・MP・ポーチ引継ぎ）</span></div>
        ${courseBar}
        ${chapterTabs}
        ${chapterHead}
        ${mapsHtml}
      </div>
      <div class="explore-quests">${questPanel}</div>
    </div>
    ${pouchPrepHtml}
  `;
}

// 宝箱のカラーSVG（木／銀／黄金、開封後は蓋が開いて中身が光る）。
// 引数はランク文字列。旧 golden 真偽値も受ける（true->gold / false->silver）。
export function treasureRankOf(rankOrGolden) {
  if (rankOrGolden === "gold" || rankOrGolden === "silver" || rankOrGolden === "wood") return rankOrGolden;
  if (rankOrGolden && typeof rankOrGolden === "object") {
    if (["gold", "silver", "wood"].includes(rankOrGolden.rank)) return rankOrGolden.rank;
    return rankOrGolden.golden ? "gold" : "silver";
  }
  return rankOrGolden ? "gold" : "silver";
}
const TREASURE_RANK_LABEL = { gold: "黄金の宝箱", silver: "銀の宝箱", wood: "木の宝箱" };

export function renderTreasureChestSvg(rankOrGolden = "silver", opened = false) {
  const rank = treasureRankOf(rankOrGolden);
  const golden = rank === "gold";
  const body = golden ? "#b8860b" : rank === "silver" ? "#6b7280" : "#5a4632";
  const bodyDark = golden ? "#8a6508" : rank === "silver" ? "#4b5563" : "#3e2f21";
  const trim = golden ? "#f0d47a" : rank === "silver" ? "#c7ccd4" : "#8a8f98";
  const glow = opened
    ? `<ellipse cx="60" cy="46" rx="34" ry="10" fill="${golden ? "#ffe9a8" : "#d8e6f0"}" opacity="0.85"/>
       <circle cx="42" cy="40" r="4" fill="#fff3c4"/><circle cx="60" cy="34" r="5" fill="#ffe9a8"/><circle cx="78" cy="40" r="4" fill="#fff3c4"/>`
    : "";
  const lid = opened
    ? `<path d="M22 44 L14 20 Q60 2 106 20 L98 44 Z" fill="${body}" stroke="${trim}" stroke-width="3"/>`
    : `<path d="M20 52 Q20 24 60 24 Q100 24 100 52 Z" fill="${body}" stroke="${trim}" stroke-width="3"/>
       <rect x="55" y="24" width="10" height="28" fill="${trim}"/>`;
  return `
  <svg class="treasure-chest-svg" viewBox="0 0 120 96" role="img" aria-label="${TREASURE_RANK_LABEL[rank]}">
    ${glow}
    ${lid}
    <rect x="20" y="50" width="80" height="36" rx="4" fill="${bodyDark}" stroke="${trim}" stroke-width="3"/>
    <rect x="20" y="50" width="80" height="8" fill="${body}"/>
    <rect x="55" y="50" width="10" height="36" fill="${trim}" opacity="0.8"/>
    <rect x="52" y="56" width="16" height="18" rx="3" fill="${golden ? "#f0d47a" : "#aab0ba"}" stroke="#2b2118" stroke-width="2"/>
    <circle cx="60" cy="63" r="3.5" fill="#2b2118"/>
    <rect x="58.5" y="63" width="3" height="7" fill="#2b2118"/>
  </svg>`;
}

// 宝箱の絵（v1.0.26）：金／銀／木の3段階、開封前後で差し替え。
// 画像が読み込めない場合は従来の手描きSVGへフォールバックする（SVGは残す）。
export function renderTreasureChestImage(rankOrGolden = "silver", opened = false) {
  const rank = treasureRankOf(rankOrGolden);
  const src = `assets/facilities/chest_${rank}_${opened ? "open" : "closed"}.webp`;
  const label = TREASURE_RANK_LABEL[rank];
  return `<span class="v24-treasure-chest"><img class="v24-treasure-chest-img" src="${src}" alt="${label}" onerror="this.nextElementSibling.style.display='block';this.remove()"><span class="v24-treasure-chest-fallback" style="display:none;">${renderTreasureChestSvg(rank, opened)}</span></span>`;
}

function renderTreasureView(app) {
  const exp = app.expedition;
  const data = app.data;
  const step = exp.steps[exp.stepIdx];
  const reward = step.reward;
  const rewardHtml = reward
    ? `
      <div class="treasure-reward">
        ${reward.gold > 0 ? `<div class="num c-warn" style="font-weight:700;">ゴールド +${reward.gold}G</div>` : ""}
        ${(reward.valuables || []).length ? `<div style="margin-top:6px;">換金品: ${reward.valuables.map((id) => { const v = data.byId.materials[id]; return `<span class="tag is-warn">${esc(v?.name || id)}（売値 ${(v?.sellPrice || 0).toLocaleString("ja-JP")}G）</span>`; }).join("")}</div>` : ""}
        <div style="margin-top:6px;">素材・納品品: ${
          reward.materials.length
            ? reward.materials.map((id) => `<span class="tag is-hp">${esc(data.byId.materials[id]?.name || id)}</span>`).join("")
            : "<span class='muted'>なし</span>"
        }</div>
        <div style="margin-top:6px;">消耗品: ${
          reward.consumables.length
            ? reward.consumables.map((id) => `<span class="tag is-mp">${esc(data.byId.consumables[id]?.name || id)}</span>`).join("")
            : "<span class='muted'>なし</span>"
        }</div>
        <p class="muted" style="font-size:12px;">すべて未確定戦利品に入った。拠点へ帰還・踏破で確定する。</p>
      </div>
      <div class="btn-row" style="justify-content:center; margin-top:10px;">
        <button class="btn is-primary" data-action="exp-next-step">次の区画へ進む [Enter]</button>
        <button class="btn" data-action="exp-retreat-safe">ここで拠点へ帰還（戦利品確定）</button>
      </div>`
    : `
      <p class="muted" style="margin-top:0;">${esc(step.desc || "宝箱を見つけた。")}</p>
      <div class="btn-row" style="justify-content:center; margin-top:10px;">
        <button class="btn is-primary" data-action="open-treasure">宝箱を開ける</button>
        <button class="btn" data-action="exp-next-step">開けずに進む</button>
      </div>`;
  return `
    <div class="panel exp-main-panel treasure-panel">
      <div class="panel-head"><span>宝箱を発見した — ${esc(step.label)}</span></div>
      <div class="treasure-visual">${renderTreasureChestImage(step, step.opened)}</div>
      ${rewardHtml}
    </div>`;
}

function renderBranchNodeView(app) {
  const exp = app.expedition;
  const data = app.data;
  const step = exp.steps[exp.stepIdx];
  const res = exp.branchResult;

  if (res) {
    return `
      <div class="panel exp-main-panel">
        <div class="panel-head"><span>分岐結果：${esc(step.label)}</span></div>
        <p style="font-size:14px;">${esc(res.text)}</p>
        ${
          res.gainedMats?.length
            ? `<div style="margin-bottom:8px;">獲得戦利品（未確定）: ${res.gainedMats
                .map((id) => `<span class="tag is-hp">${esc(data.byId.materials[id]?.name || id)}</span>`)
                .join("")}</div>`
            : ""
        }
        ${
          res.questUpdates?.length
            ? `<div style="margin-bottom:8px;">${res.questUpdates.map((qu) => `<span class="tag is-hp">[依頼進行] ${esc(qu.quest.title)} (${qu.progress}/${qu.quest.required})</span>`).join("")}</div>`
            : ""
        }
        ${
          res.gainedEquip
            ? `<div class="card is-drop rarity-${esc(res.gainedEquip.rarity || "rare")}">
                 <span class="drop-badge">戦利品</span>
                 <strong class="equip-name-drop">${esc(res.gainedEquip.name)}</strong>
               </div>`
            : ""
        }
        <div class="btn-row" style="margin-top:10px;">
          <button class="btn is-primary" data-action="exp-next-step">次の区画へ進む [Enter]</button>
          <button class="btn" data-action="exp-retreat-safe">ここで拠点へ帰還（戦利品確定）</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="panel exp-main-panel">
      <div class="panel-head"><span>分かれ道：${esc(step.label)} — 行動を選択</span></div>
      <p class="muted" style="margin-top:0;">${esc(step.desc || "進む前に行動を選択できます。")}</p>
      <div class="grid-3">
        <div class="card branch-card branch-scavenge ${(app.branchFocus||0)===0?"is-kb-focus":""}">
          <div style="font-weight:700; margin-bottom:4px; color:var(--c-warn);">1. 廃材を漁る（採取）</div>
          <p class="muted" style="font-size:12px;">鍛冶素材・納品品を2〜3個回収する（回復なし）。装備は素材で鍛造して作る。</p>
          <button class="btn is-primary" data-action="branch-scavenge"><span class="key-badge">[1]</span>採取する</button>
        </div>
        <div class="card branch-card branch-camp ${(app.branchFocus||0)===1?"is-kb-focus":""}">
          <div style="font-weight:700; margin-bottom:4px; color:var(--c-hp);">2. 野営で息を整える（焚き火）</div>
          <p class="muted" style="font-size:12px;">HP・MPを10%回復し、状態異常を全解除する。奥の強敵に備える安定択。</p>
          <button class="btn" data-action="branch-camp"><span class="key-badge">[2]</span>野営する</button>
        </div>
        <div class="card branch-card branch-retreat ${(app.branchFocus||0)===2?"is-kb-focus":""}">
          <div style="font-weight:700; margin-bottom:4px; color:var(--c-shield);">3. 拠点へ帰還する（撤退）</div>
          <p class="muted" style="font-size:12px;">現在の未確定戦利品をすべて安全に持ち帰り、HP/MPを全回復して探索を終了する。</p>
          <button class="btn" data-action="exp-retreat-safe"><span class="key-badge">[3]</span>帰還して確定</button>
        </div>
      </div>
    </div>
  `;
}

function renderExpeditionSummary(app) {
  const exp = app.expedition;
  const data = app.data;
  const sum = exp.summary;
  const titleMap = exp.isLabyrinth ? {
    summary_clear: `迷宮踏破 — Lv.${exp.summary?.labyrinth?.tierLv || ""}帯・報酬確認`,
    summary_retreat: "迷宮から途中帰還 — 戦利品を確定（未鑑定は持ち帰れない）",
    summary_defeat: "迷宮で敗北 — 拠点へ強制送還（未鑑定は失われた）",
  } : exp.isVirtual ? {
    summary_clear: exp.virtualMode === "rush" ? "連続記録・完走 — 11体の記録を解体" : "記録再現・撃破 — 報酬確定",
    summary_retreat: "記録中断 — 報酬確定（消費は復元）",
    summary_defeat: `記録再現・敗北 — ${exp.virtualDefeated || 0}体撃破で終了（ペナルティなし）`,
  } : {
    summary_clear: "探索踏破 — 全戦利品を持ち帰還！",
    summary_retreat: "拠点帰還 — 未確定戦利品を確定",
    summary_defeat: "探索壊滅 — 拠点へ強制送還（戦利品の一部を喪失）",
  };
  const cls = exp.mode === "summary_defeat" ? "c-danger" : "c-hp";

  const confirmedMats = Object.entries(sum.confirmedMaterials || {})
    .map(([id, qty]) => `<span class="tag is-hp">${esc(data.byId.materials[id]?.name || id)} x${qty}</span>`)
    .join("");
  const lostMats = Object.entries(sum.lostMaterials || {})
    .map(([id, qty]) => `<span class="tag is-danger">${esc(data.byId.materials[id]?.name || id)} x${qty}</span>`)
    .join("");
  const confirmedCons = Object.entries(sum.confirmedConsumables || {})
    .map(([id, qty]) => `<span class="tag is-mp">${esc(data.byId.consumables[id]?.name || id)} x${qty}</span>`)
    .join("");
  const lostCons = Object.entries(sum.lostConsumables || {})
    .map(([id, qty]) => `<span class="tag is-danger">${esc(data.byId.consumables[id]?.name || id)} x${qty}</span>`)
    .join("");

  // 刻印鑑定（v1.2第4段階）：完走時のみ、報酬確認の後に全部まとめて鑑定する。
  // 鑑定が終わるまで再出撃・帰還ボタンは出さない（拠点鑑定なし）。
  const lab = exp.isLabyrinth ? sum.labyrinth : null;
  const identifyUids = Array.isArray(lab?.identifyUids) ? lab.identifyUids : [];
  const identifyStones = identifyUids
    .map((uid) => (app.player.sigils || []).find((it) => it.uid === uid))
    .filter(Boolean);
  const pendingIdentify = exp.mode === "summary_clear" && identifyStones.some((it) => it.identified === false);
  let identifyHtml = "";
  if (lab && exp.mode === "summary_clear" && identifyStones.length) {
    if (pendingIdentify) {
      identifyHtml = `
      <div class="card sigil-identify-card" style="margin-top:10px;">
        <div style="font-weight:700; margin-bottom:6px;">刻印鑑定 — 未鑑定のルーン石 ${identifyStones.length}個</div>
        <div class="sigil-identify-row">${identifyStones.map(() => `<img class="sigil-identify-icon" src="${sigilIconPath(null, null, false)}" alt="未鑑定のルーン石" loading="lazy" onerror="this.remove()">`).join("")}</div>
        <p class="muted" style="font-size:12px; margin:6px 0;">中身は拾った時点で決まっている。鑑定は無料で、全部まとめて開く。特級（ミシック）は自動でロックされる。</p>
        <button class="btn is-primary" data-action="identify-sigils">全部まとめて鑑定する（無料）</button>
      </div>`;
    } else {
      const learned = learnedSigilIds(app);
      const sorted = identifyStones.slice().sort((a, b) =>
        sigilRarityRank(b.rarity) - sigilRarityRank(a.rarity));
      identifyHtml = `
      <div class="card sigil-identify-card" style="margin-top:10px;">
        <div style="font-weight:700; margin-bottom:6px;">刻印鑑定の結果 — ${identifyStones.length}個（性能チェックとロックはここで）</div>
        ${sorted.map((inst) => {
          const res = resolveSigilInstance(inst, data);
          const isMythic = inst.rarity === "mythic";
          return `
          <div class="sigil-identify-result sigil-rarity-${inst.rarity} ${isMythic ? "is-mythic" : ""}">
            ${isMythic ? `<div class="sigil-identify-mythic-label">特級（ミシック）— 自動ロック済み</div>` : ""}
            <div class="equip-detail">${sigilDetailHtml(app, inst, learned)}</div>
            <div class="btn-row equip-detail-actions">
              <button class="btn is-sm" data-action="toggle-sigil-lock" data-uid="${esc(inst.uid)}">${inst.locked ? "ロック解除" : "ロックする（再刻印の材料にしない）"}</button>
            </div>
          </div>`;
        }).join("")}
        <p class="muted" style="font-size:12px; margin:6px 0 0;">装備は装備タブの「刻印石」から。不要な石は再刻印（5個＋50,000G）の材料にできる。</p>
      </div>`;
    }
  }

  return `
    <div class="panel exp-main-panel">
      <div class="panel-head"><span class="${cls}">${titleMap[exp.mode]}</span></div>
      ${renderStoryReactions(app.storyReactions)}

      <div class="grid-2">
        <div class="card is-ready">
          <div style="font-weight:700; margin-bottom:6px;">${exp.isVirtual ? "報酬確定" : "持ち帰り確定"}</div>
          <div class="num c-warn">ゴールド: +${sum.confirmedGold}G</div>
          <div style="margin-top:6px;">素材・納品品: ${confirmedMats || "<span class='muted'>なし</span>"}</div>
          ${confirmedCons ? `<div style="margin-top:6px;">消耗品: ${confirmedCons}</div>` : ""}
          <div style="margin-top:6px;">装備: ${
            sum.confirmedEquips.length
              ? sum.confirmedEquips
                  .map((eq) => `<div><span class="drop-badge">戦利品</span> <strong class="equip-name-drop">${esc(eq.name)}</strong></div>`)
                  .join("")
              : "<span class='muted'>なし</span>"
          }</div>
        </div>

        ${
          exp.mode === "summary_defeat"
            ? `
          <div class="card" style="border-color:var(--c-danger);">
            <div style="font-weight:700; margin-bottom:6px;" class="c-danger">喪失した戦利品</div>
            <div class="num c-danger">ゴールド: -${sum.lostGold}G</div>
            <div style="margin-top:6px;">素材・納品品: ${lostMats || "<span class='muted'>なし</span>"}</div>
            ${lostCons ? `<div style="margin-top:6px;">消耗品: ${lostCons}</div>` : ""}
            <div style="margin-top:6px;">装備: ${
              sum.lostEquips.length
                ? sum.lostEquips.map((eq) => `<div class="c-danger">× ${esc(eq.name)}</div>`).join("")
                : "<span class='muted'>なし</span>"
            }</div>
          </div>`
            : `<div class="card"><div class="muted" style="font-size:12px;">${exp.isVirtual ? "記録装置が静まった。ポーチの消費は戦闘前の状態へ戻っている。主職変更100,000Gの稼ぎ場として周回できる。" : "拠点帰還によりHP・MPは全回復しました。鍛冶屋で装備を鍛造・強化したり、道具屋で納品品を換金しましょう。"}</div></div>`
        }
      </div>

      ${exp.isLabyrinth && sum.labyrinth ? `
      <div class="card" style="margin-top:10px;">
        <div style="font-weight:700; margin-bottom:6px;">迷宮の報酬確認</div>
        <div class="num">獲得経験値: +${(sum.labyrinth.expTotal || 0).toLocaleString("ja-JP")} EXP</div>
        <div class="num" style="margin-top:4px;">未鑑定のルーン石: ${exp.mode === "summary_clear"
          ? `${sum.labyrinth.unidentifiedKept || 0}個を持ち帰った${sum.labyrinth.unidentifiedLost ? `（所持上限で${sum.labyrinth.unidentifiedLost}個は持ちきれなかった）` : ""}`
          : `${sum.labyrinth.unidentifiedLost || 0}個を失った（途中帰還・敗北では持ち帰れない）`}</div>
      </div>` : ""}
      ${identifyHtml}
      ${pendingIdentify ? `<p class="muted" style="font-size:12px; margin-top:8px;">鑑定を終えるまで次へ進めない（拠点での鑑定はない）。</p>` : `
      <div class="btn-row" style="margin-top:10px;">
        <button class="btn is-primary" data-action="exp-redeploy">${exp.isLabyrinth ? `同条件でもう一周（Lv.${sum.labyrinth?.tierLv || ""}帯・7戦）` : exp.isVirtual ? "同条件でもう一度" : `同条件で再出撃（${exp.course || 3}戦）`}</button>
        <button class="btn" data-action="exp-close">${exp.isLabyrinth ? "迷宮タブへ戻る" : exp.isVirtual ? "拠点へ戻る" : "狩場一覧へ戻る"}</button>
        <button class="btn btn-forge-primary" data-action="exp-close-to-forge">鍛冶屋へ直行</button>
      </div>`}
    </div>
  `;
}

// ============================================================================
// 戦闘画面：完全1画面・3段構成（上段バー / バトルステージ / コマンドデッキ）
// ============================================================================

function renderCombatView(app) {
  const exp = app.expedition;
  const b = app.battle;
  const p = app.player;
  const data = app.data;
  const { pUnit, eUnit, build } = getLiveUnits(b, p, data);
  const locked = b.phase !== "waiting_player";
  const intent = b.enemy.nextIntent;
  const isHeavyIntent = Boolean(b.enemy.chargeBonus > 0 || intent?.isHeavy || intent?.kind === "charge");
  // 予兆カウント（v1.1.12・表示のみ／v1.2複数敵対応）：
  // 各敵の大技が来るまでに自分があと何回行動できるかを行動順から数える。
  const omenFor = (enemy) => {
    const it = enemy.nextIntent;
    const heavy = Boolean(enemy.chargeBonus > 0 || it?.isHeavy || it?.kind === "charge");
    if (!heavy) return "";
    const enemyActionsUntilHeavy = it?.kind === "charge" && !(enemy.chargeBonus > 0) ? 2 : 1;
    const order = getTimelinePreview(b, p, data, 1.0);
    let enemySeen = 0;
    let playerActions = 0;
    for (const entry of order) {
      if (entry.isPlayer) { playerActions += 1; continue; }
      if (entry.enemyIndex !== enemy.enemyIndex) continue;
      enemySeen += 1;
      if (enemySeen >= enemyActionsUntilHeavy) {
        return `<span class="tag is-danger num" title="大技が来るまでに自分が行動できる回数">あと${playerActions}手</span>`;
      }
    }
    return "";
  };
  const omenCountHtml = omenFor(b.enemy);
  const intentBadgesHtml = (b.enemies || [b.enemy]).filter((e) => e.hp > 0).map((e) => {
    const it = e.nextIntent;
    const heavy = Boolean(e.chargeBonus > 0 || it?.isHeavy || it?.kind === "charge");
    return `<span class="intent-badge ${heavy ? "is-heavy" : ""} ${e.enemyIndex === b.targetIndex ? "is-target" : ""}">
          <span>${(b.enemies || []).length > 1 ? `<strong>${esc(e.name)}</strong> ` : ""}<strong>次手予兆:</strong> ${esc(it?.name || "不明")}</span>
          <span class="tag ${heavy ? "is-danger" : "is-warn"}">${esc(it?.intent || "攻撃")}${it?.sureHit ? "・必中" : ""}</span>${it?.doubleHit || it?.hitSpecs ? `<span class="tag is-danger">[2連撃]</span>` : ""}${it?.barrierPierce ? `<span class="tag is-danger">[障壁貫通]</span>` : ""}${it?.kind === "charge" ? `<span class="tag is-warn">[予兆中断可]</span>` : ""}${omenFor(e)}${it?.conditionReason ? `<span class="tag">${esc(it.conditionReason)}</span>` : ""}
        </span>`;
  }).join("");
  const targetChipsHtml = (b.enemies || []).length > 1 ? `<div class="enemy-target-row" role="group" aria-label="攻撃対象の選択">
        <span class="muted">対象</span>
        ${b.enemies.map((e) => `<button type="button" class="btn is-sm enemy-target-chip ${e.enemyIndex === b.targetIndex ? "is-primary" : ""}" data-action="battle-target" data-index="${e.enemyIndex}" ${e.hp <= 0 || locked ? "disabled" : ""} aria-pressed="${e.enemyIndex === b.targetIndex}">${esc(e.name)} <span class="num">HP ${b.isTraining ? "∞" : `${e.hp}/${e.maxHp}`}</span>${e.hp <= 0 ? " 撃破" : ""}</button>`).join("")}
        <span class="key-badge">↑↓で対象切替</span>
      </div>` : "";
  const isAlert = Boolean(b.enemy.chargeBonus > 0 || b.enemy.phase2Active);
  const curBonus = b.phase === "waiting_player" ? b.bonusQueue[b.turnCount] : null;

  const pHpPct = Math.max(0, Math.min(100, Math.round((b.player.hp / b.player.maxHp) * 100)));
  const pMpPct = Math.max(0, Math.min(100, Math.round((b.player.mp / b.player.maxMp) * 100)));
  const eHpPct = b.isTraining ? 100 : Math.max(0, Math.min(100, Math.round((b.enemy.hp / b.enemy.maxHp) * 100)));

  const lowHpActive = Boolean(build.effects.lowHpDoubleDmg && b.player.hp <= b.player.maxHp * 0.25);
  const dragonActive = Boolean(build.effects.dragonActive);
  const defConverted = build.effects._defConvertedAtk || 0;

  const pIcons = [];
  if (b.player.hitShield > 0) pIcons.push({ icon: "barrier", detail: `${b.player.hitShieldLabel || "障壁"}（残り${b.player.hitShield}回）`, count: `x${b.player.hitShield}` });
  if (b.player.absorbShield > 0) pIcons.push({ icon: "absorb", detail: `${b.player.absorbShieldLabel || "吸収バリア"}（吸収量${b.player.absorbShield}）`, count: b.player.absorbShield });
  if (b.player.parryStance) pIcons.push({ icon: "parry", detail: `パリィ待機：${b.player.parryStance.label}` });
  if (lowHpActive) pIcons.push({ icon: "atk_up", detail: "火事場：与ダメージ200%" });
  if (dragonActive) pIcons.push({ icon: "phase2", detail: "死線の暴竜：攻撃・速200%" });
  if (build.effects._lowHpMitActive) pIcons.push({ icon: "resist_up", detail: "不落：被ダメージ-15%" });
  if (defConverted > 0) pIcons.push({ icon: "atk_up", detail: `防御→攻撃+${defConverted}` });
  pIcons.push(...buffIconItems(b.player.buffs));
  if ((b.player.sunCount || 0) > 0 || (b.player.moonCount || 0) > 0) {
    const dualReady = b.player.sunCount >= 6 && b.player.moonCount >= 6;
    pIcons.push({ icon: "sun_moon", detail: `陽${b.player.sunCount}/6 陰${b.player.moonCount}/6${dualReady ? " 双刻完成" : ""}`, count: `${b.player.sunCount}/${b.player.moonCount}` });
  }
  if (b.player.airborne) pIcons.push({ icon: "airborne", detail: `滞空：${b.player.airborne.name}（残り${b.player.airborne.turnsLeft}手番）`, turns: b.player.airborne.turnsLeft });
  if ((b.player.flasks || 0) > 0) pIcons.push({ icon: "flask", detail: `魔法瓶（${b.player.flasks}個）`, count: `x${b.player.flasks}` });
  if (b.player.convertStance) pIcons.push({ icon: "mp_regen", detail: "錬金転換の構え" });
  if ((b.player.attackStacks || 0) > 0) pIcons.push({ icon: "atk_up", detail: `闘神の呼吸 x${b.player.attackStacks}（+${b.player.attackStacks * 8}%）`, count: `x${b.player.attackStacks}` });
  pIcons.push(...statusIconItems(b.player.statuses));

  let armorHtml = "";
  if (b.enemy.maxArmor > 0) {
    if (b.enemy.breakTurns > 0) {
      armorHtml = `<div class="armor-bar is-broken num">装甲解体中 — 被ダメージ1.5倍・残り${b.enemy.breakTurns}行動</div>`;
    } else {
      const blocks = Array.from({ length: b.enemy.maxArmor }, (_, i) =>
        `<span class="armor-pip ${i < b.enemy.armor ? "is-on" : "is-off"}"></span>`
      ).join("");
      armorHtml = `
        <div class="armor-bar">
          <span class="num">鉄鋼装甲 ${b.enemy.armor}/${b.enemy.maxArmor} (物理-${Math.round(b.enemy.armorPhysMit * 100)}%)</span>
          <span class="armor-pips">${blocks}</span>
        </div>`;
    }
  }

  const eIcons = [];
  if (b.enemy.magicResist > 0) eIcons.push({ icon: "magic_resist", detail: `魔法耐性${b.enemy.magicResistArmorOnly ? "（装甲時）" : ""}：魔法-${Math.round(b.enemy.magicResist * 100)}%` });
  if (b.enemy.phase2Active) eIcons.push({ icon: "phase2", detail: `第二形態：${b.enemy.phase2?.label || "解放"}` });
  if (b.enemy.guarding) eIcons.push({ icon: "guarding", detail: "防御中" });
  if (b.enemy.chargeBonus > 0) eIcons.push({ icon: "charge", detail: `タメ強化+${Math.round(b.enemy.chargeBonus * 100)}%` });
  if (b.enemy.breakTurns > 0) eIcons.push({ icon: "armor_break", detail: `装甲解体中：被ダメージ150%（残り${b.enemy.breakTurns}行動）`, turns: b.enemy.breakTurns });
  eIcons.push(...buffIconItems(b.enemy.buffs));
  eIcons.push(...statusIconItems(b.enemy.statuses));

  const narration = b.narration || b.logs[b.logs.length - 1]?.text || "戦闘開始！";
  const mapDef = data.byId.maps[exp.mapId] || null;
  const labStep = exp.isLabyrinth ? exp.steps[exp.stepIdx] : null;
  const bgStage = labStep ? { bgImage: labStep.bgImage, bossGrade: labStep.labyrinthKind === "boss" ? undefined : "none" } : mapDef;
  const stageCls = `battle-stage${b.enemy.isBoss ? " is-boss-stage" : ""}${isAlert ? " is-alert" : ""}${mapDef?.bossGrade === "none" ? " is-bright-stage" : ""}`;

  // --- 下段：コマンドデッキ ---
  let deckBody = "";
  if (b.phase === "victory") {
    const res = b.result;
    const isLastStep = exp.stepIdx >= exp.steps.length - 1;
    deckBody = `
      <div class="battle-result is-victory">
        <div class="battle-result-main">
          <div class="battle-result-title c-hp">${exp.isVirtual ? "記録撃破" : "戦闘勝利"} <span class="num c-warn">${exp.isVirtual ? "" : `EXP +${res.exp} / `}+${res.gold}G</span></div>
          <div class="battle-result-detail">
            ${res.leveledUp.length ? `<span class="c-warn"><strong>レベルアップ！ Lv.${p.lv}（HP・MPを3割回復）</strong></span> ` : ""}
            <span>戦利品: ${res.droppedMats.length ? res.droppedMats.map((id) => esc(data.byId.materials[id]?.name || id)).join("、") : "なし"}${res.extraTriggered ? " <span class='c-hp'>[追加抽選!]</span>" : ""}</span>
            ${res.droppedEquip ? `<span><span class="drop-badge">戦利品</span> <strong class="equip-name-drop">${esc(res.droppedEquip.name)}</strong></span>` : ""}
            ${exp.isLabyrinth && res.sigilDrops ? `<span class="c-warn"><img class="sigil-result-icon" src="${sigilIconPath(null, null, false)}" alt="" loading="lazy" onerror="this.remove()">未鑑定のルーン石 +${res.sigilDrops}個（所持 ${res.unidentifiedSigils || 0}個・鑑定は主を倒した後）</span>` : ""}
            ${exp.isLabyrinth && res.sigilDropCapped ? `<span class="muted">刻印石の所持上限（500個）でルーン石を持ちきれなかった</span>` : ""}
            ${res.mysterySigilDropped ? `<span class="c-warn"><img class="sigil-result-icon" src="${sigilIconPath("passive", "mystery", true)}" alt="" loading="lazy" onerror="this.remove()">【ドロップ】謎の刻印を手に入れた！（最大HP・MP+20%／最初のパッシブ枠専用）</span>` : ""}
            ${res.questUpdates.map((qu) => `<span class="c-hp">[依頼進行] ${esc(qu.quest.title)} (${qu.progress}/${qu.quest.required})</span>`).join("")}
          </div>
        </div>
        <div class="battle-result-actions">
          ${res.leveledUp.length && !app.lvUpPromptDone && !exp.isTraining && (calcFreeAp(p) > 0 || calcFreeSp(p) > 0) ? `<button class="btn is-primary" data-action="battle-growth-open">今すぐ割り振る（LvUP）</button>` : ""}
          <button class="btn is-primary" data-action="exp-next-step">
            ${exp.isLabyrinth ? (isLastStep ? "報酬確認へ進む [Space]" : "迷宮の奥へ進む [Space]") : exp.isVirtual ? (isLastStep ? "報酬を確定する [Space]" : "次の記録へ進む [Space]") : (isLastStep ? "探索完了・戦利品確定 [Space]" : "次のステップへ進む [Space]")}
          </button>
          <button class="btn" data-action="exp-retreat-safe">${exp.isLabyrinth ? "途中帰還して確定（未鑑定は失う）" : exp.isVirtual ? "ここで中断して確定" : "ここで帰還して確定"}</button>
        </div>
      </div>`;
  } else if (b.phase === "defeat") {
    deckBody = `
      <div class="battle-result is-defeat">
        <div class="battle-result-main">
          <div class="battle-result-title c-danger">${exp.isLabyrinth ? "敗北 — 迷宮から送還" : exp.isVirtual ? "敗北 — 記録終了" : "敗北 — 探索失敗"}</div>
          <div class="battle-result-detail muted">${exp.isLabyrinth ? "未確定の戦利品の一部と未鑑定のルーン石を失い、拠点へ強制送還されます。" : exp.isVirtual ? "ペナルティなし。倒した分の報酬は確定し、ポーチの消費は戻ります。" : "未確定の戦利品の一部を失い、拠点へ強制送還されます。"}</div>
        </div>
        <div class="battle-result-actions">
          <button class="btn is-danger" data-action="exp-confirm-defeat">${exp.isVirtual ? "結果を確認する" : "送還結果を確認する"}</button>
        </div>
      </div>`;
  } else {
    // v1.0.34：表示・キーバッジ・キー処理で同一のスキル一覧を使う
    // （錬金・増幅除外、魔法瓶x1/x2/x3展開、QWE/ASDの6枠割当）。
    // 6件超はページ送りし、表示も現在ページの6件だけ出す（高さ固定）。
    const allSkillEntries = battleSkillEntries(build, data);
    const skillPageCount = Math.max(1, Math.ceil(allSkillEntries.length / 6));
    const skillPage = Math.min(app.battleSkillPage || 0, skillPageCount - 1);
    const skillEntries = allSkillEntries.slice(skillPage * 6, skillPage * 6 + 6);

    const air = b.player.airborne;
    const rightBlock = air
      ? `
        <div class="skill-deck-head"><span>滞空中：${esc(air.name)}（残り${air.turnsLeft}手番・落下倍率${(air.fallMult + (air.turnsLeft - 1) * 0.3).toFixed(2)}）</span></div>
        ${allSkillEntries.some(({ skill: sk }) => sk.chantStart) ? `<div class="element-select-row"><span class="muted">詠唱手番</span>${[1,2,3,4].map((n) => `<button type="button" class="btn is-sm element-select-btn ${(app.chantTurns || 2) === n ? "is-primary" : ""}" data-action="set-chant-turns" data-turns="${n}">${n}手番 ${[150,320,550,750][n-1]}%</button>`).join("")}</div>` : ""}
              ${b.player.chant ? `<div class="element-select-row"><span class="tag is-mp">詠唱中：${esc(b.player.chant.name)} 残り${b.player.chant.turnsLeft}手番（完成で魔法${Math.round(b.player.chant.mult * 100)}%）</span><button type="button" class="btn is-sm is-primary" data-action="battle-chant-continue" ${locked ? "disabled" : ""}>詠唱を続ける</button></div>` : ""}
              <div class="skill-deck-grid">
          ${air.turnsLeft > 1 ? `<button class="btn cmd-btn role-guard" data-action="battle-airborne" data-choice="continue" ${locked ? "disabled" : ""}>
            <span class="cmd-name">滞空継続</span><span class="cmd-desc">空に留まる。落下倍率は下がるが無敵が続く</span>
            <span class="cmd-sub num">MP 0</span></button>` : ""}
          <button class="btn cmd-btn role-phys" data-action="battle-airborne" data-choice="fall" ${locked ? "disabled" : ""}>
            <span class="cmd-name">通常落下</span><span class="cmd-desc">落下攻撃（倍率${(air.fallMult + (air.turnsLeft - 1) * 0.3).toFixed(2)}・命中時MP+3）</span>
            <span class="cmd-sub num">MP 0 / 重さ 1.10</span></button>
          ${build.effects.fallSkillCrash ? `<button class="btn cmd-btn role-phys" data-action="battle-airborne" data-choice="crash" ${locked || b.player.mp < 4 ? "disabled" : ""}>
            <span class="cmd-name">崩落槍</span><span class="cmd-desc">落下威力-20%、装甲-3＋敵AV+25遅延</span>
            <span class="cmd-sub num">追加MP 4</span></button>` : ""}
          ${build.effects.fallSkillMeteor ? `<button class="btn cmd-btn role-phys" data-action="battle-airborne" data-choice="meteor" ${locked || b.player.mp < 8 || (b.player.cooldowns.sk_dr_meteor || 0) > 0 ? "disabled" : ""}>
            <span class="cmd-name">流星</span><span class="cmd-desc">落下倍率+0.90・会心率+30%・着地硬直なし</span>
            <span class="cmd-sub num">追加MP 8${(b.player.cooldowns.sk_dr_meteor || 0) > 0 ? ` / CT:${b.player.cooldowns.sk_dr_meteor}` : ""}</span></button>` : ""}
        </div>`
      : app.showItemMenu
      ? (() => {
          // v1.0.25 戦闘中ポーチ：携行中の残数アイテムだけをミニグリッド表示。
          // セル選択では使用せず、下部詳細で「使用／錬金・増幅」を選ぶ（誤爆回避）。
          const grouped = sortConsumables(data.consumables)
            .map((c) => ({ c, idx: exp.pouch.indexOf(c.id), qty: exp.pouch.filter((id) => id === c.id).length }))
            .filter((x) => x.qty > 0);
          const selected = grouped.find((x) => x.c.id === app.battlePouchSelectedId) || grouped[0] || null;
          const hasAmplify = build.activeSkillIds.includes("sk_al_amplify");
          const canAmplify = Boolean(selected && hasAmplify && selected.c.id !== "con_mega_potion" &&
            canUseSkill(data.byId.skills.sk_al_amplify, b, p, data, { itemId: selected.c.id }).ok);
          const cells = grouped.map(({ c, idx, qty }, i) => `
            <button type="button" class="v25-battle-pouch-cell ${selected?.c.id === c.id ? "is-selected" : ""}"
              data-action="battle-pouch-select" data-id="${c.id}" data-index="${idx}" data-hover-av="${c.avWeight}"
              title="${esc(c.name)}：${esc(c.description)}（行動の重さ ${Number(c.avWeight || 0.65).toFixed(2)}）"
              aria-pressed="${selected?.c.id === c.id}" ${locked ? "disabled" : ""}>
              ${renderItemSprite(c.icon, c.id, "vs-icon v25-battle-pouch-icon", c.name)}
              <span class="v25-battle-pouch-badge num">×${qty}</span>
              <span class="v25-battle-pouch-key num">${i + 1}</span>
            </button>`).join("");
          const detail = selected ? `
            <div class="v25-battle-pouch-detail">
              <span class="v25-battle-pouch-detail-main"><strong>${esc(selected.c.name)} ×${selected.qty}</strong>
                <span>${esc(selected.c.description)}</span>
                <span class="num muted">行動の重さ ${Number(selected.c.avWeight || 0.65).toFixed(2)}</span></span>
              <span class="v25-battle-pouch-actions">
                <button class="btn is-sm is-primary" data-action="battle-pouch-item" data-index="${selected.idx}" data-hover-av="${selected.c.avWeight}" ${locked ? "disabled" : ""}>使用</button>
                ${hasAmplify ? `<button class="btn is-sm" data-action="battle-amplify-item" data-index="${selected.idx}" data-hover-av="0.72"
                  title="錬金・増幅：${esc(selected.c.name)}を160%で発動（MP6・魔法瓶+1）${selected.c.id === "con_mega_potion" ? "。特効回復薬は対象外" : ""}"
                  ${locked || !canAmplify ? "disabled" : ""}>錬金・増幅${selected.c.id === "con_mega_potion" ? "（対象外）" : ""}</button>` : ""}
              </span>
            </div>` : "";
          return `
        <div class="skill-deck-head">
          <span>携行ポーチ（残 ${exp.pouch.length} 個）<span class="key-badge"> 1〜9選択／Enter使用／Backspace戻る</span></span>
          <button class="btn is-sm" data-action="toggle-item-menu" ${locked ? "disabled" : ""}>スキルへ戻る</button>
        </div>
        ${exp.pouch.length === 0
          ? `<p class="muted deck-empty">ポーチに残っているアイテムがありません。</p>`
          : `<div class="v25-battle-pouch-grid" role="grid" aria-label="携行ポーチ">${cells}</div>${detail}`}`;
        })()
      : `
        <div class="skill-deck-head">
          <span>アクティブスキル<span class="key-badge"> QWE/ASD</span>${skillPageCount > 1 ? ` <button type="button" class="btn is-sm" data-action="battle-skill-page" data-dir="-1" ${locked ? "disabled" : ""}>←</button> ${skillPage + 1}/${skillPageCount} <button type="button" class="btn is-sm" data-action="battle-skill-page" data-dir="1" ${locked ? "disabled" : ""}>→</button>` : ""}</span>
          ${curBonus ? `<span class="bonus-chip" title="${esc(curBonus.desc)}">恩恵：${esc(curBonus.label)}</span>` : `<span class="muted num">${b.turnCount}手目</span>`}
        </div>
        ${
          skillEntries.length === 0
            ? `<p class="muted deck-empty">習得済みアクティブスキルがありません。</p>`
            : `${allSkillEntries.some(({ skill: sk }) => sk.elementSelectable) ? `<div class="element-select-row"><span class="muted">属性選択（アトリビュートソニック／剣印／式神符）</span>${ELEMENT_DEFS.map((el) => `<button type="button" class="btn is-sm element-select-btn ${(app.sonicElement || "fire") === el.id ? "is-primary" : ""}" data-action="set-sonic-element" data-element="${el.id}" aria-pressed="${(app.sonicElement || "fire") === el.id}"><img src="assets/elements/element_${el.id}.webp" alt="" loading="lazy">${el.label}</button>`).join("")}</div>` : ""}
              <div class="skill-deck-grid">
                ${skillEntries
                  .map(({ skill: sk, flaskCount, keyLabel }) => {
                    const chk = canUseSkill(sk, b, p, data, { flaskCount: flaskCount || 1 });
                    const costStr = chk.ok ? `MP ${chk.mpCost}` : chk.reason;
                    const hpCondReady = sk.requireHpRateAtMost != null && b.player.hp / Math.max(1, b.player.maxHp) <= sk.requireHpRateAtMost;
                    // 終極の一閃: 進捗 [陽x/6 陰y/6]・解禁点灯・使用済表示
                    const dualUsed = sk.maxUsesPerBattle && (b.player.usedBattleSkills?.[sk.id] || 0) >= sk.maxUsesPerBattle;
                    const dualReady = sk.requireSunMoon != null && !dualUsed &&
                      (b.player.sunCount || 0) >= sk.requireSunMoon && (b.player.moonCount || 0) >= sk.requireSunMoon;
                    const dualSuffix = sk.requireSunMoon != null
                      ? ` <span class="num">${dualUsed ? "[使用済]" : `[陽${b.player.sunCount || 0}/6 陰${b.player.moonCount || 0}/6]`}</span>`
                      : "";
                    const roleCls = getSkillRoleClass(sk) + ((hpCondReady || dualReady) && chk.ok ? " is-berserk-ready" : "");
                    return `
                    <button class="btn cmd-btn ${roleCls}" data-action="battle-skill" data-id="${sk.id}" data-flask="${flaskCount || ""}" data-hover-av="${sk.avWeight ?? 1.0}"
                            title="${esc(sk.description)}" ${locked || !chk.ok ? "disabled" : ""}>
                      <span class="cmd-name"><span class="key-badge">[${keyLabel}]</span>${esc(sk.name)}${sk.element ? elementChip(sk.element) : ""}${dualSuffix}${sk.armorBreak ? ` <span class="c-shield num">[破甲${sk.armorBreak}]</span>` : ""}</span>
                      <span class="cmd-desc">${esc(sk.description)}</span>
                      <span class="cmd-sub num">${esc(costStr)} / AV ${(sk.avWeight ?? 1.0).toFixed(2)}</span>
                    </button>`;
                  })
                  .join("")}
              </div>`
        }`;

    deckBody = `
      <div class="command-deck">
        <div class="basic-commands">
          <button class="btn cmd-basic role-phys" data-action="battle-basic" data-hover-av="1.0" ${locked || app.showItemMenu ? "disabled" : ""}>
            <span>[1] 通常攻撃</span><span class="cmd-sub">${build.effects.armorBreakBonus ? `破甲+${build.effects.armorBreakBonus}` : "MP消費なし"}</span>
          </button>
          <button class="btn cmd-basic role-guard" data-action="battle-guard" data-hover-av="0.85" ${locked || app.showItemMenu ? "disabled" : ""}>
            <span>[2] 防御・待機</span><span class="cmd-sub">被ダメ-30%</span>
          </button>
          <button class="btn cmd-basic role-heal ${app.showItemMenu ? "is-primary" : ""}" data-action="toggle-item-menu" ${locked ? "disabled" : ""}>
            <span>[3] ポーチ道具 (残${exp.pouch.length})</span><span class="cmd-sub">右デッキで選択</span>
          </button>
        </div>
        <div class="skill-deck">${rightBlock}</div>
        <div class="battle-aux-col">
          ${renderSpeedButton(app, "aux-btn")}
          <button class="btn aux-btn" data-action="open-battle-modal" data-modal="log">詳細ログ</button>
          <button class="btn aux-btn" data-action="open-battle-modal" data-modal="analysis">敵解析・泥</button>
          ${exp.isTraining
            ? `<button class="btn aux-btn is-danger" data-action="training-end">訓練終了</button>`
            : `<button class="btn aux-btn is-danger" data-action="exp-retreat-confirm" ${locked ? "disabled" : ""}>撤退</button>`}
          ${app.justParry ? `<div class="parry-tap-guide">タップでパリィ！</div>` : ""}
        </div>
      </div>`;
  }

  return `
  <div class="battle-screen">
    <div class="battle-topbar">
      <div class="battle-top-steps">
        <strong class="exp-map-name">${esc(exp.mapName)}${exp.isTraining || exp.isVirtual ? "" : `・${exp.course || 3}戦${esc(exp.courseLabel || "")}`}</strong>
        <div class="step-track">${exp.isTraining ? `<span class="tag is-strong">ノーリスク訓練中</span>` : renderStepsHtml(exp)}</div>
      </div>
      ${exp.isTraining ? "" : renderLootBadge(exp, data)}
      <div class="timeline-strip" title="行動順（指を置くと次手の予告が変わる）">${renderTimelineCells(app)}</div>
    </div>
    ${exp.isTraining ? renderTrainingHud(app) : ""}

    <div class="battle-main-wrap">
    <section class="vfx-host ${stageCls}" id="battle-enemy-panel">
      ${renderBattleBackground(exp.mapId, b.enemy, { stage: bgStage, isTraining: exp.isTraining })}
      <div class="enemy-info-band">
        <div class="enemy-hud">
          <div class="enemy-hud-name">
            <strong>${esc(b.enemy.name)}</strong>
            <span class="tag is-strong">${esc(b.enemy.tag)}</span>
            <span class="num muted">Lv.${b.enemy.lv}</span>
            <span class="enemy-hud-hp num">HP ${b.isTraining ? "∞" : `${b.enemy.hp}/${b.enemy.maxHp}`}</span>
            ${exp.isTraining || (p.codexSeen?.enemies || []).includes(b.enemy.defId) || (p.defeatedEnemies?.[b.enemy.defId] || 0) > 0
              ? `${elementChip(b.enemy.elementWeak, "弱点")}${elementChip(b.enemy.elementResist, "耐性")}` : ""}
          </div>
          <div class="bar-track is-lg"><div class="bar-fill is-enemy" style="width:${eHpPct}%"></div></div>
          ${armorHtml}
        </div>
      </div>
      <div class="enemy-status-band">
        ${intentBadgesHtml}
        ${targetChipsHtml}
      </div>

      <div class="stage-center-visual">
        ${renderStatusIcons(eIcons, "is-enemy")}
        ${(b.enemies || []).length > 1
          ? `<div class="enemy-visual-row">${b.enemies.map((e) => `
            <button type="button" class="enemy-visual-cell ${e.enemyIndex === b.targetIndex ? "is-target" : ""} ${e.hp <= 0 ? "is-defeated" : ""}" data-action="battle-target" data-index="${e.enemyIndex}" ${e.hp <= 0 || locked ? "disabled" : ""} aria-label="対象：${esc(e.name)}">
              ${renderEnemyVisual(e, "vs-enemy-stage is-multi")}
              <span class="enemy-visual-name">${esc(e.name)} <span class="num">HP ${b.isTraining ? "∞" : `${e.hp}/${e.maxHp}`}</span></span>
            </button>`).join("")}</div>`
          : `<div class="enemy-visual-wrap${b.enemy.hp <= 0 ? " anim-enemy-defeat" : ""}">
          ${renderEnemyVisual(b.enemy, "vs-enemy-stage")}
          <div class="enemy-ground-shadow" aria-hidden="true"></div>
        </div>`}
        ${renderStatusIcons(pIcons, "is-player")}
        ${renderJustParryRing(app)}
        ${app.encounterBanner ? `<div class="encounter-banner" role="status">
          <div class="encounter-banner-text">${esc(app.encounterBanner.text)}</div>
          ${app.encounterBanner.gate ? `<button type="button" class="btn is-primary encounter-start-btn" data-action="encounter-start">戦闘開始</button>` : ""}
        </div>` : ""}
      </div>


      <div class="narration-bar" aria-live="polite"><span class="narration-text">${esc(narration)}</span></div>
    </section>

    <section class="battle-deck">
      <div class="player-status-strip vfx-host" id="battle-player-panel">
        <span class="player-status-name">${esc(p.name)}</span>
        <div class="player-gauge">
          <span class="num player-gauge-label">HP <span class="c-hp">${b.player.hp}/${b.player.maxHp}</span></span>
          <div class="bar-track"><div class="bar-fill" style="width:${pHpPct}%"></div></div>
        </div>
        <div class="player-gauge">
          <span class="num player-gauge-label">MP <span class="c-mp">${b.player.mp}/${b.player.maxMp}</span></span>
          <div class="bar-track"><div class="bar-fill is-mp" style="width:${pMpPct}%"></div></div>
        </div>
        <span class="num muted player-status-stats">攻撃 ${pUnit.atk}・魔力 ${pUnit.mag}・防御 ${pUnit.def}・素早さ ${pUnit.spd}・残MP ${Math.round((b.player.mp / Math.max(1, b.player.maxMp)) * 100)}%</span>
        ${b.player.swordSeal ? `<span class="element-history">剣印 ${elementChip(b.player.swordSeal.element)}${b.player.swordSeal.lockTurns > 0 ? `<span class="tag">切替不可 残${b.player.swordSeal.lockTurns}手番</span>` : ""}</span>` : ""}
        ${(b.player.talismans || []).length ? `<span class="element-history">札 ${b.player.talismans.length}/10 ${b.player.talismans.map((el) => elementChip(el)).join("")}${b.player.talismanBuffTurns > 0 ? `<span class="tag is-mp">起爆後バフ残${b.player.talismanBuffTurns}手番</span>` : ""}</span>` : ""}
        ${b.player.chant ? `<span class="element-history"><span class="tag is-mp">詠唱中 ${esc(b.player.chant.name)} 残${b.player.chant.turnsLeft}手番</span></span>` : ""}
        ${p.mainJobId === "main_sniper" ? `<span class="element-history">照準 ${"●".repeat(b.player.aimStacks || 0)}${"○".repeat(Math.max(0, 3 + (build.effects.aimCapBonus || 0) - (b.player.aimStacks || 0)))} <span class="num">${b.player.aimStacks || 0}/${3 + (build.effects.aimCapBonus || 0)}</span></span>` : ""}
        ${p.mainJobId === "job_heavy_knight" ? `<span class="element-history">衝撃 <span class="num">${Math.floor(b.player.shock || 0)}/100</span><span class="bar-track" style="display:inline-block;width:72px;vertical-align:middle;"><span class="bar-fill" style="display:block;width:${Math.min(100, b.player.shock || 0)}%"></span></span></span>` : ""}
        ${b.enemy.elementCollapseTurns > 0 ? `<span class="element-history"><span class="tag is-danger">属性崩壊 残${b.enemy.elementCollapseTurns}手番</span></span>` : ""}
        ${(b.player.elementHistory || []).length || b.player.nextMagicBonus > 0 ? `<span class="element-history">属性履歴 ${(b.player.elementHistory || []).map((el) => elementChip(el)).join("")}${b.player.nextMagicBonus > 0 ? `<span class="tag is-mp">次魔法${Math.round((1 + b.player.nextMagicBonus) * 100)}%</span>` : ""}</span>` : ""}
      </div>
      ${deckBody}
    </section>
    ${app.parryTapOverlay ? `<div id="parry-tap-overlay" aria-hidden="true"></div>` : ""}
    </div>

    ${app.battleModal ? renderBattleModal(app, eUnit, pUnit, build) : ""}
    ${app.battleGrowthOpen ? `<div class="battle-growth-overlay"><div class="battle-growth-modal">
      <div class="panel-head"><span>レベルアップ割り振り（AP＝能力／SP＝スキル）</span><span class="muted" style="font-size:11px;">※ここで増やした分だけ戻せる。確定済みの振り直しは街/拠点のみ</span></div>
      <div class="battle-growth-body">${renderGrowthView(app)}</div>
      <div class="btn-row"><button class="btn" data-action="battle-growth-reset">やり直す</button><button class="btn is-primary" data-action="battle-growth-close">確定して戦闘へ戻る</button></div>
    </div></div>` : ""}
    ${exp.isTraining && app.trainingDetailOpen ? `<div class="battle-modal-overlay v24-training-detail-overlay">
      <div class="battle-modal v24-training-detail-modal" role="dialog" aria-modal="true" aria-label="訓練詳細">
        <div class="panel-head"><span>訓練詳細</span><button class="btn is-sm" data-action="close-training-detail">閉じる</button></div>
        <div class="v24-training-detail-body">${renderTrainingSettings(app)}</div>
        <div class="btn-row v24-training-detail-actions">
          <button class="btn is-primary" data-action="training-detail-apply">適用して計測リセット</button>
          <button class="btn" data-action="close-training-detail">閉じる</button>
        </div>
      </div>
    </div>` : ""}
  </div>`;
}


function renderTrainingHud(app) {
  const b = app.battle;
  const t = b.training;
  if (!t) return "";
  const avg = t.playerActions > 0 ? Math.round(t.totalDamage / t.playerActions) : 0;
  const dps = t.elapsedAv > 0 ? Math.round(t.totalDamage / (t.elapsedAv / 100)) : 0;
  const judgeLabel = t.lastParryJudge === "just"
    ? `JUST (${t.lastParryDiffMs > 0 ? "+" : ""}${t.lastParryDiffMs}ms)`
    : t.lastParryJudge === "miss"
      ? `MISS (${t.lastParryDiffMs}ms 早押し ×${JUST_PARRY_CONFIG.counterHitMult.toFixed(1)})`
      : t.lastParryJudge === "pass" ? "見送り" : "—";
  const rate = t.parryTotal > 0 ? Math.round((t.parryJustCount / t.parryTotal) * 100) : 0;
  const patternChips = b.trainingMode === "parry"
    ? `<span class="training-pattern-chips">${Object.entries(TRAINING_PARRY_PATTERNS).map(([key, label]) =>
        `<button class="btn is-sm ${app.expedition.trainingPattern === key ? "is-primary" : ""}" data-action="set-training-pattern" data-pattern="${key}">${esc(label)}</button>`).join("")}</span>`
    : "";
  const metrics = b.trainingMode === "parry"
    ? `<span>直前誤差 <strong class="num">${esc(judgeLabel)}</strong></span>
       <span>連続JUST <strong class="num">${t.parryStreak}</strong>（MAX ${t.parryMaxStreak}）</span>
       <span>成功率 <strong class="num">${t.parryJustCount}/${t.parryTotal} (${rate}%)</strong></span>
       <span>早押しMISS <strong class="num">${t.parryMissCount}</strong></span>`
    : `<span>最大単発 <strong class="num c-warn">${t.maxHit}</strong></span>
       <span>累計ダメ <strong class="num">${t.totalDamage}</strong></span>
       <span>行動数/平均 <strong class="num">${t.playerActions} / ${avg}</strong></span>
       <span>DPS(対・行動の重さ) <strong class="num c-hp">${dps}</strong></span>`;
  return `
    <div class="training-hud">
      <span class="tag is-strong">訓練計測</span>
      ${metrics}
      ${patternChips}
      <span class="training-hud-actions">
        <button class="btn is-sm" data-action="open-training-detail">訓練詳細</button>
        <button class="btn is-sm" data-action="training-reset">計測リセット</button>
        <button class="btn is-sm is-danger" data-action="training-end">訓練終了</button>
      </span>
    </div>`;
}

// ジャストパリィ（PS防御）：収束リングはモンスターSVG専用ステージ内のみに重ね、
// 入力は予兆中の全画面タップ（#parry-tap-overlay、main.jsが生成・解除）と
// Space・Pキーで受ける。旧PARRYボタンは細い状態ガイドバーへ縮小した。
// リングの収束アニメーションは main.js が requestAnimationFrame で
// #just-parry-ring-outer の transform を直接更新する。
function renderJustParryRing(app) {
  const jp = app.justParry || null;
  if (!jp) return "";
  return `<div class="just-parry-ring-wrap" aria-hidden="true">
         <div class="just-parry-ring-target ${jp.tier === "heavy" ? "is-heavy" : ""}"></div>
         <div class="just-parry-ring-outer ${jp.tier === "heavy" ? "is-heavy" : ""}" id="just-parry-ring-outer"></div>
       </div>`;
}

// D-15：ジャストパリィのガイドボタンUIは撤去済み。

function renderBattleModal(app, eUnit, pUnit, build) {
  const b = app.battle;
  const data = app.data;
  const isLog = app.battleModal === "log";
  const body = isLog
    ? `<div class="battle-log battle-log-modal">
         ${b.logs.map((l) => `<div class="log-line tone-${l.tone}">${esc(l.text)}</div>`).join("")}
       </div>`
    : `
      <div class="num" style="font-size:13px; margin-bottom:8px;">
        ${esc(b.enemy.name)}（Lv.${b.enemy.lv} / ${esc(b.enemy.tag)}）<br>
        HP ${b.isTraining ? "∞" : `${b.enemy.hp}/${b.enemy.maxHp}`}${b.enemy.maxArmor ? `・鉄鋼装甲 ${b.enemy.armor}/${b.enemy.maxArmor}` : ""}${b.enemy.magicResist > 0 ? `・魔法耐性 魔法-${Math.round(b.enemy.magicResist * 100)}%` : ""}<br>
        攻撃 ${eUnit.atk}・魔力 ${eUnit.mag}・防御 ${eUnit.def}・素早さ ${eUnit.spd}・技 ${eUnit.tec}・運 ${eUnit.luk}
      </div>
      <div class="panel-head"><span>ドロップ表</span></div>
      <div style="font-size:13px;">
        ${b.enemy.drops
          .map((d) => {
            const mat = data.byId.materials[d.itemId];
            const rate = Math.round(
              calcDropRate(d.baseRate * (app.expedition?.materialDropMult || 1), pUnit.luk, Math.min(0.65, (build.effects.dropRateMult || 0) + (b.dropBonusTriggered ? 0.5 : 0) + (app.expedition?.courseDropBonus || 0) + ((app.expedition?.dropOilBattlesLeft || 0) > 0 ? (app.expedition?.dropOilBonus || 0) : 0))) * 100
            );
            return `<div>${esc(mat?.name || d.itemId)} <span class="tag rarity-tag-${esc(mat?.rarity || "common")}">${rarityLabel(mat?.rarity)}</span> <span class="num c-hp">${rate}%</span></div>`;
          })
          .join("")}
        <div style="margin-top:4px;" class="muted">装備ドロップなし（装備は素材で鍛造＋強化）</div>
      </div>`;

  return `
    <div class="battle-modal-overlay" data-action="close-battle-modal">
      <div class="battle-modal" role="dialog" aria-modal="true" aria-label="${isLog ? "詳細ログ" : "敵解析・ドロップ表"}">
        <div class="panel-head">
          <span>${isLog ? "詳細ログ" : "敵解析・ドロップ表"}</span>
          <button class="btn is-sm" data-action="close-battle-modal">閉じる [Esc]</button>
        </div>
        ${body}
      </div>
    </div>`;
}
