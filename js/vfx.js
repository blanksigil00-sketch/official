// ============================================================================
// 白紙の刻印 — BLANK SIGIL: 戦闘VFX（ポップアップ / カットイン / SVGエフェクト）
// #cutin-layer は #app の外（body直下）にあるため、画面再描画で消えない。
// ============================================================================

let cutinQueue = [];
let cutinRunning = false;
// D-17：世代管理。画面遷移で cancelBattleVfx を呼ぶと、遅延中のポップアップ・
// カットインが遷移先の画面へ出ない。
let vfxGeneration = 0;
export function cancelBattleVfx() {
  vfxGeneration += 1;
  cutinQueue = [];
  cutinRunning = false;
  const layer = typeof document !== "undefined" ? document.getElementById("cutin-layer") : null;
  if (layer) layer.innerHTML = "";
}

// 戦闘速度（1x/2x/3x）に合わせた演出時間の倍率。main.js が設定する。
// CSSアニメーション側は --vfx-speed 変数で同じ倍率を共有する。
let vfxMult = 1.0;
let cutinMult = 1.0;
export function setVfxSpeedScale(nextVfxMult, nextCutinMult) {
  vfxMult = Number(nextVfxMult) || 1.0;
  cutinMult = Number(nextCutinMult) || 1.0;
}
const scaled = (ms) => Math.max(60, Math.round(ms * vfxMult));

export function flushBattleVfx(battle) {
  if (!battle || !battle.vfxQueue || battle.vfxQueue.length === 0) return;
  const events = battle.vfxQueue.splice(0, battle.vfxQueue.length);

  let popupOffset = 0;
  let effectOffset = 0;
  for (const ev of events) {
    if (ev.type === "hit") {
      triggerPanelHit(ev.target, ev.flash || "white");
    } else if (ev.type === "popup") {
      triggerDamagePopup(ev.target, ev.text, ev.label || "", ev.style || "normal", popupOffset * scaled(90));
      popupOffset++;
    } else if (ev.type === "cutin") {
      enqueueCutin(ev);
    } else if (ev.type === "effect") {
      triggerStageEffect(ev.kind, effectOffset * scaled(110), ev);
      effectOffset++;
    } else if (ev.type === "shake") {
      triggerStageShake();
    } else if (ev.type === "enemy_lunge") {
      triggerEnemyLunge();
    } else if (ev.type === "enemy_defeat") {
      triggerEnemyDefeat();
    }
  }
}

export function triggerPanelHit(target, flash = "white") {
  const el = document.getElementById(target === "enemy" ? "battle-enemy-panel" : "battle-player-panel");
  if (!el) return;
  const flashClass = `anim-flash-${flash}`;
  el.classList.remove("anim-hit-shake", "anim-flash-white", "anim-flash-red", "anim-flash-cyan");
  void el.offsetWidth; // reflow to restart animation
  el.classList.add("anim-hit-shake", flashClass);
  setTimeout(() => {
    el.classList.remove("anim-hit-shake", flashClass);
  }, scaled(240));
}

export function triggerDamagePopup(target, text, label = "", style = "normal", delayMs = 0) {
  const gen = vfxGeneration;
  setTimeout(() => {
    if (gen !== vfxGeneration) return; // D-17：遷移後の遅延表示を捨てる
    const host = document.getElementById(target === "enemy" ? "battle-enemy-panel" : "battle-player-panel");
    if (!host) return;
    // D-17：ポップアップ数の上限（多段・連打でDOMが膨らまないように）。
    const existing = host.querySelectorAll(".dmg-popup");
    if (existing.length >= 24) existing[0].remove();
    const pop = document.createElement("div");
    pop.className = `dmg-popup num is-${style}`;
    const jitterX = Math.round((Math.random() - 0.5) * 44);
    pop.style.left = `calc(50% + ${jitterX}px)`;
    pop.innerHTML = `${label ? `<span class="dmg-label">${escapeHtml(label)}</span>` : ""}<span>${escapeHtml(text)}</span>`;
    host.appendChild(pop);
    setTimeout(() => pop.remove(), scaled(760));
  }, delayMs);
}

// --- SVG overlay effects on the battle stage -------------------------------

const EFFECT_SVGS = {
  // 物理攻撃：鋭い斜め斬撃スラッシュ閃光
  slash: `
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <path d="M28 168 L172 30 L186 44 L52 182 Z" fill="rgba(255,255,255,0.92)"/>
      <path d="M14 140 L150 14 L160 24 L34 154 Z" fill="rgba(251,191,36,0.75)"/>
      <path d="M52 190 L188 62 L196 72 L70 196 Z" fill="rgba(56,189,248,0.55)"/>
    </svg>`,
  // 魔法攻撃：青い魔導幾何学リングの拡散
  magic: `
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="78" fill="none" stroke="rgba(96,165,250,0.95)" stroke-width="5"/>
      <circle cx="100" cy="100" r="56" fill="none" stroke="rgba(56,189,248,0.8)" stroke-width="3"/>
      <polygon points="100,34 157,133 43,133" fill="none" stroke="rgba(147,197,253,0.9)" stroke-width="3"/>
      <polygon points="100,166 43,67 157,67" fill="none" stroke="rgba(192,132,252,0.75)" stroke-width="3"/>
      <circle cx="100" cy="100" r="12" fill="rgba(219,234,254,0.95)"/>
    </svg>`,
  blunt: `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="34" fill="rgba(254,215,170,0.9)"/><circle cx="100" cy="100" r="62" fill="none" stroke="rgba(251,146,60,0.9)" stroke-width="10"/><path d="M100 8 L112 52 M192 100 L148 112 M100 192 L88 148 M8 100 L52 88 M166 34 L132 68 M166 166 L132 132 M34 166 L68 132 M34 34 L68 68" stroke="rgba(255,237,213,0.95)" stroke-width="9" stroke-linecap="square"/></svg>`,
  shot: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M8 158 L150 52" stroke="rgba(254,249,195,0.95)" stroke-width="7"/><path d="M24 182 L166 76" stroke="rgba(251,191,36,0.7)" stroke-width="4"/><circle cx="158" cy="46" r="17" fill="rgba(255,255,255,0.95)"/><path d="M158 14 L166 38 L192 30 L172 50 L190 68 L164 60 L156 86 L148 60 L122 68 L142 50 L124 32 L150 38 Z" fill="rgba(253,224,71,0.9)"/></svg>`,
  fire: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 6 C126 48 164 66 158 116 C153 158 128 188 100 194 C70 188 44 158 42 116 C40 82 62 62 76 34 C82 58 92 68 100 72 C92 44 94 22 100 6 Z" fill="rgba(249,115,22,0.88)"/><path d="M100 58 C118 84 134 98 128 130 C123 156 112 172 100 176 C86 170 72 152 74 126 C76 102 90 84 100 58 Z" fill="rgba(253,224,71,0.95)"/></svg>`,
  water: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 8 C126 52 158 82 158 122 A58 58 0 1 1 42 122 C42 82 74 52 100 8 Z" fill="rgba(56,189,248,0.82)"/><path d="M64 132 C82 116 98 148 116 132 C128 122 140 128 148 138" fill="none" stroke="rgba(224,242,254,0.95)" stroke-width="9"/></svg>`,
  wind: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M14 66 H126 A30 30 0 1 0 96 36" fill="none" stroke="rgba(134,239,172,0.95)" stroke-width="11"/><path d="M8 112 H154 A34 34 0 1 1 120 146" fill="none" stroke="rgba(220,252,231,0.9)" stroke-width="9"/><path d="M30 158 H104" stroke="rgba(74,222,128,0.85)" stroke-width="8"/></svg>`,
  thunder: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M116 4 L48 112 H94 L72 196 L158 76 H108 Z" fill="rgba(250,204,21,0.96)" stroke="rgba(254,249,195,0.95)" stroke-width="4"/></svg>`,
  earth: `<svg viewBox="0 0 200 200" aria-hidden="true"><polygon points="100,14 164,58 186,132 138,188 56,188 14,126 38,52" fill="rgba(180,83,9,0.82)" stroke="rgba(253,186,116,0.95)" stroke-width="6"/><path d="M100 14 L92 82 L132 116 L104 188 M92 82 L38 52 M92 82 L186 132" stroke="rgba(255,237,213,0.9)" stroke-width="5" fill="none"/></svg>`,
  dark: `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="76" fill="rgba(49,10,101,0.88)"/><path d="M100 24 A76 76 0 1 0 100 176 A58 58 0 1 1 100 24 Z" fill="rgba(168,85,247,0.9)"/><circle cx="100" cy="100" r="14" fill="rgba(237,233,255,0.95)"/></svg>`,
  light: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 2 L116 72 L188 42 L132 94 L198 116 L128 124 L164 186 L108 140 L100 198 L90 140 L36 186 L72 124 L2 116 L68 94 L12 42 L84 72 Z" fill="rgba(254,249,195,0.95)"/><circle cx="100" cy="104" r="24" fill="#ffffff"/></svg>`,
  heal: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M82 34 H118 V82 H166 V118 H118 V166 H82 V118 H34 V82 H82 Z" fill="rgba(74,222,128,0.92)"/><circle cx="100" cy="100" r="84" fill="none" stroke="rgba(187,247,208,0.85)" stroke-width="5"/></svg>`,
  buff: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 12 L142 76 H116 V188 H84 V76 H58 Z" fill="rgba(96,165,250,0.92)"/><circle cx="100" cy="104" r="82" fill="none" stroke="rgba(191,219,254,0.85)" stroke-width="5"/></svg>`,
  debuff: `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 188 L58 124 H84 V12 H116 V124 H142 Z" fill="rgba(192,38,211,0.88)"/><circle cx="100" cy="96" r="82" fill="none" stroke="rgba(245,208,254,0.8)" stroke-width="5"/></svg>`,
  ultimate: `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="none" stroke="rgba(254,249,195,0.95)" stroke-width="7"/><circle cx="100" cy="100" r="64" fill="none" stroke="rgba(251,191,36,0.9)" stroke-width="5"/><path d="M100 0 L116 76 L196 58 L132 104 L186 164 L112 130 L100 200 L88 130 L14 164 L68 104 L4 58 L84 76 Z" fill="rgba(255,255,255,0.92)"/></svg>`,
  // パリィ成功：シアン色の十字閃光
  parry: `
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <path d="M92 8 L108 8 L104 92 L192 92 L192 108 L104 104 L108 192 L92 192 L96 104 L8 108 L8 92 L96 96 Z" fill="rgba(103,232,249,0.95)"/>
      <circle cx="100" cy="100" r="26" fill="none" stroke="rgba(207,250,254,0.95)" stroke-width="5"/>
      <circle cx="100" cy="100" r="9" fill="#ffffff"/>
    </svg>`,
  // 装甲破壊：黄金の亀裂＆破片飛散
  armor_break: `
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <path d="M100 100 L58 34 L76 40 L88 66 L104 22 L112 58 L146 30 L128 74 L176 66 L138 96 L184 122 L134 116 L156 162 L116 128 L104 180 L92 130 L52 168 L72 120 L20 132 L64 102 L24 74 L70 86 Z"
            fill="rgba(251,191,36,0.28)" stroke="rgba(253,224,71,0.98)" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="100" cy="100" r="14" fill="rgba(254,249,195,0.98)"/>
      <polygon points="34,44 48,38 42,54" fill="#fbbf24"/>
      <polygon points="162,36 176,48 158,54" fill="#fde047"/>
      <polygon points="168,150 154,164 148,146" fill="#f59e0b"/>
      <polygon points="30,156 46,150 40,168" fill="#fbbf24"/>
    </svg>`,
};

export function triggerStageEffect(kind, delayMs = 0, opts = {}) {
  const svg = EFFECT_SVGS[opts.ultimate ? "ultimate" : kind] || EFFECT_SVGS.slash;
  const gen = vfxGeneration;
  setTimeout(() => {
    if (gen !== vfxGeneration) return; // D-17：遷移後の遅延表示を捨てる
    const host = opts.target === "player"
      ? document.getElementById("battle-player-panel")
      : document.querySelector("#battle-enemy-panel .stage-center-visual") ||
        document.getElementById("battle-enemy-panel");
    if (!host) return;
    const el = document.createElement("div");
    el.className = `vfx-overlay is-${kind}${opts.weak ? " is-weak" : ""}${opts.crit ? " is-crit" : ""}${opts.ultimate ? " is-ultimate" : ""}`;
    el.innerHTML = svg;
    host.appendChild(el);
    setTimeout(() => el.remove(), scaled(opts.ultimate ? 820 : 520));
  }, delayMs);
}

export function triggerStageShake() {
  const stage = document.getElementById("battle-enemy-panel");
  if (!stage) return;
  stage.classList.remove("anim-stage-shake");
  void stage.offsetWidth;
  stage.classList.add("anim-stage-shake");
  setTimeout(() => stage.classList.remove("anim-stage-shake"), scaled(240));
}

export function triggerEnemyLunge() {
  const wrap = document.querySelector("#battle-enemy-panel .enemy-visual-wrap");
  if (!wrap) return;
  wrap.classList.remove("anim-enemy-lunge");
  void wrap.offsetWidth;
  wrap.classList.add("anim-enemy-lunge");
  setTimeout(() => wrap.classList.remove("anim-enemy-lunge"), scaled(460));
}

export function triggerEnemyDefeat() {
  const wrap = document.querySelector("#battle-enemy-panel .enemy-visual-wrap");
  if (!wrap) return;
  wrap.classList.add("anim-enemy-defeat");
}

// --- Cutin banners (layer lives outside #app) ------------------------------

export function enqueueCutin(ev) {
  cutinQueue.push(ev);
  if (cutinQueue.length > 3) cutinQueue.shift();
  if (!cutinRunning) runNextCutin();
}

function runNextCutin() {
  if (cutinQueue.length === 0) {
    cutinRunning = false;
    return;
  }
  cutinRunning = true;
  const ev = cutinQueue.shift();
  const layer = document.getElementById("cutin-layer");
  if (!layer) {
    cutinRunning = false;
    return;
  }

  const banner = document.createElement("div");
  banner.className = `cutin-banner is-${ev.tone || "boss"}`;
  banner.innerHTML = `
    <span class="cutin-speaker">${escapeHtml(ev.speaker || "")}</span>
    <span class="cutin-text">${escapeHtml(ev.text || "")}</span>
  `;
  layer.innerHTML = "";
  layer.appendChild(banner);

  const dur = Math.max(620, Math.round((ev.duration || 1300) * cutinMult));
  setTimeout(() => {
    banner.classList.add("is-out");
    setTimeout(() => {
      banner.remove();
      runNextCutin();
    }, Math.max(80, Math.round(180 * cutinMult)));
  }, dur);
}

export function triggerForgeStrikeAnimation() {
  // D-08：鍛造（forge-preview-bench）と強化（forge-enhance-bench）の両方で発火させる。
  const bench = document.getElementById("forge-preview-bench")
    || document.getElementById("forge-enhance-bench");
  if (!bench) return;
  bench.classList.remove("anim-forge-strike");
  void bench.offsetWidth;
  bench.classList.add("anim-forge-strike");
  setTimeout(() => bench.classList.remove("anim-forge-strike"), 320);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
