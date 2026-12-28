// ============================================================================
// モンスタービジュアル（通常=無骨×ファンタジー／ボス=細身で威圧的な人型悪魔）
// - 通常モンスター: 種族素体20種 × 章カラーパレット × 装飾オーバーレイで生成。
//   彩度を落とした鉄・骨・血・腐敗・煤の色調に、継ぎ接ぎの鉄板、革紐、鎖、
//   包帯、傷跡、欠けた骨棘を重ね、戦い慣れた無骨で粗野な質感にする。
// - 章ボス10体＋レオン: 画面を圧迫する専用造形に、巨大な悪魔翼・湾曲した大角・
//   棘の光背・逆五芒の魔方陣・業火の亀裂・鉤爪の追加腕を重ね、
//   通常モンスターとは明確に格の違う威圧感と悪魔感を出す。
// - 訓練木馬3種: 釘・傷・汚れまで描き込んだ無骨な専用SVG。
// - 将来の透過WebP差し替え: enemy.image があれば <img>、失敗時はSVGへ自動フォールバック
// 共通アートルール: viewBox 0 0 240 240 / 荒く太いアウトライン #050608 /
// グラデーションによる深い影と質感差。filterは使わず背面グローは半透明レイヤー。
// アニメーションはCSS側で transform/opacity のみ（呼吸・浮遊・不規則な揺れ）。
// ============================================================================

const O = "#050608"; // 煤と血に沈むアウトライン
const S = (w = 4) => `stroke="${O}" stroke-width="${w + 0.55}" stroke-linejoin="bevel" stroke-linecap="square"`;

// 章カラーパレット（鉄・骨・血・腐敗・煤。差し色は血・毒・発光眼に絞る）
const CHAPTER_PALETTES = [
  null,
  { base: "#59636d", dark: "#20262d", light: "#9aa3a8", accent: "#9e2f1d", accent2: "#8a6a2f" }, // 1 鉄と砲火
  { base: "#52666a", dark: "#1d2b2e", light: "#93a7a4", accent: "#276b5d", accent2: "#66743a" }, // 2 霧雨
  { base: "#59683f", dark: "#26301f", light: "#9aa578", accent: "#642b52", accent2: "#5d7d2e" }, // 3 腐食
  { base: "#74443a", dark: "#351d20", light: "#ad8a70", accent: "#8a3d1d", accent2: "#7d1f2d" }, // 4 紅蓮
  { base: "#767d84", dark: "#2c3138", light: "#b8bcc0", accent: "#9e3d18", accent2: "#8a6a2f" }, // 5 白銀の炉
  { base: "#536b78", dark: "#1d2d38", light: "#9db2ba", accent: "#2d7180", accent2: "#55496e" }, // 6 凍てつく記録廊
  { base: "#4c5260", dark: "#171b24", light: "#8d96a3", accent: "#8e2434", accent2: "#8a6a2f" }, // 7 英霊墓
  { base: "#7d683c", dark: "#3a2f1d", light: "#b3a077", accent: "#4d3566", accent2: "#38636b" }, // 8 黄金の秤宮
  { base: "#626873", dark: "#20242d", light: "#a7abb0", accent: "#8e1f30", accent2: "#38636b" }, // 9 幾何学の門
  { base: "#999184", dark: "#2b2830", light: "#cfc8ba", accent: "#8e1f30", accent2: "#8a6a2f" }, // 10 白紙の玉座
];
const BOSS_LV_THRESHOLDS = [9, 16, 23, 30, 37, 44, 51, 58, 65, 75];

export function chapterOfEnemy(enemy) {
  const lv = Number(enemy?.lv) || 1;
  const i = BOSS_LV_THRESHOLDS.findIndex((t) => lv <= t);
  return i < 0 ? 10 : i + 1;
}

function hashOf(str) {
  let h = 2166136261;
  for (const ch of String(str || "")) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

// ---- グラデーション（描画ごとに一意ID。図鑑等で複数SVGが並んでも衝突しない） ----
let uidSeq = 0;
let curUid = "0";
function enrich(p) {
  return {
    ...p,
    gB: `url(#gB${curUid})`, // 体（light→base→dark）
    gD: `url(#gD${curUid})`, // 暗部（dark→ほぼ黒）
    gM: `url(#gM${curUid})`, // 金属（明→base→dark→明）
    gA: `url(#gA${curUid})`, // 差し色（accent2→accent→dark）
    gR: `url(#gR${curUid})`, // 放射グロー
  };
}
function defsFor(p) {
  return `<defs>
    <linearGradient id="gB${curUid}" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="${p.light}"/><stop offset="0.42" stop-color="${p.base}"/>
      <stop offset="0.74" stop-color="${p.dark}"/><stop offset="1" stop-color="#08090d"/>
    </linearGradient>
    <linearGradient id="gD${curUid}" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="${p.dark}"/><stop offset="0.58" stop-color="#11131a"/>
      <stop offset="1" stop-color="#050608"/>
    </linearGradient>
    <linearGradient id="gM${curUid}" x1="0" y1="0" x2="1" y2="0.9">
      <stop offset="0" stop-color="#aeb4b5"/><stop offset="0.3" stop-color="${p.base}"/>
      <stop offset="0.62" stop-color="${p.dark}"/><stop offset="0.85" stop-color="${p.light}"/>
      <stop offset="1" stop-color="${p.dark}"/>
    </linearGradient>
    <linearGradient id="gA${curUid}" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="${p.accent2}"/><stop offset="0.55" stop-color="${p.accent}"/>
      <stop offset="1" stop-color="${p.dark}"/>
    </linearGradient>
    <radialGradient id="gR${curUid}" cx="0.5" cy="0.42" r="0.62">
      <stop offset="0" stop-color="${p.accent}" stop-opacity="0.24"/>
      <stop offset="0.58" stop-color="#160a0d" stop-opacity="0.2"/>
      <stop offset="1" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

// ---- 共通パーツ（リアル寄り） -----------------------------------------------
// 鋭いアーモンド型の眼。暗い眼窩・発光する虹彩・縦スリット瞳孔・眉の影。
function eyesReal(cx, cy, dx, r, iris, slit = true) {
  const eye = (x, flip, dy, rr, tear) => `
    <path d="M${x - rr * 1.42} ${cy + dy + rr * 0.3} L${x - rr * 0.55} ${cy + dy - rr * 0.92} L${x + rr * 0.72} ${cy + dy - rr * 0.72} L${x + rr * 1.34} ${cy + dy + rr * 0.02} L${x + rr * 0.42} ${cy + dy + rr * 0.82} L${x - rr * 0.72} ${cy + dy + rr * 0.72} Z" fill="#030405" ${S(2.8)}/>
    <ellipse cx="${x + flip * rr * 0.1}" cy="${cy + dy}" rx="${rr * 0.46}" ry="${rr * 0.66}" fill="${iris}" transform="rotate(${flip * -9} ${x} ${cy + dy})"/>
    ${slit
      ? `<path d="M${x + flip * rr * 0.1} ${cy + dy - rr * 0.62} L${x + flip * rr * 0.28} ${cy + dy} L${x + flip * rr * 0.05} ${cy + dy + rr * 0.64} L${x - flip * rr * 0.08} ${cy + dy} Z" fill="${O}"/>`
      : `<circle cx="${x + flip * rr * 0.1}" cy="${cy + dy}" r="${rr * 0.23}" fill="${O}"/>`}
    <circle cx="${x - rr * 0.18}" cy="${cy + dy - rr * 0.34}" r="${rr * 0.1}" fill="#d8d2c2" opacity="0.82"/>
    <path d="M${x - flip * rr * 1.62} ${cy + dy - rr * 1.28} L${x + flip * rr * 1.12} ${cy + dy - rr * 0.38} L${x + flip * rr * 0.72} ${cy + dy - rr * 0.08}" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="square"/>
    ${tear ? `<path d="M${x - flip * rr * 0.34} ${cy + dy + rr * 0.72} q${flip * 3} ${rr * 1.5} ${-flip * 1} ${rr * 2.35} q${-flip * 6} ${-rr * 0.9} ${flip * 1} ${-rr * 2.35} Z" fill="#64101d" opacity="0.88"/>` : ""}`;
  return `<g class="mon-eyes">${eye(cx - dx, 1, -1.5, r * 1.06, true)}${eye(cx + dx, -1, 2.2, r * 0.9, false)}</g>`;
}
// 兜のスリット等で光る眼（細く鋭い発光）
function eyesGlow(cx, cy, dx, color, w = 17) {
  const eye = (x, flip, dy, ww) => `
    <path d="M${x - flip * ww} ${cy + dy - 7} L${x - flip * ww * 0.28} ${cy + dy - 1} L${x + flip * ww * 0.82} ${cy + dy + 1} L${x - flip * ww * 0.18} ${cy + dy + 7} L${x - flip * ww * 0.72} ${cy + dy + 3} Z" fill="#030405"/>
    <path d="M${x - flip * ww * 0.82} ${cy + dy - 4} L${x + flip * ww * 0.68} ${cy + dy + 1} L${x - flip * ww * 0.34} ${cy + dy + 5} Z" fill="${color}"/>
    <path d="M${x - flip * ww * 0.52} ${cy + dy - 1} L${x + flip * ww * 0.34} ${cy + dy + 1}" stroke="#e8e0ca" stroke-width="1.7" stroke-linecap="square" opacity="0.78"/>
    <path d="M${x - flip * ww * 0.42} ${cy + dy + 6} q${flip * 2} 13 ${-flip * 1} 22 q${-flip * 5} -8 ${flip * 1} -22 Z" fill="#64101d" opacity="0.82"/>`;
  return `<g class="mon-eyes mon-eyes-glow">${eye(cx - dx, 1, -1.5, w * 1.08)}${eye(cx + dx, -1, 2.4, w * 0.88)}</g>`;
}
// 牙の並ぶ顎。暗い口腔・舌・不揃いな牙・歯茎の影。
function maw(cx, cy, w, open = 16) {
  return `<g>
    <path d="M${cx - w} ${cy} Q${cx - w * 0.4} ${cy + open * 1.9} ${cx} ${cy + open * 1.85} Q${cx + w * 0.4} ${cy + open * 1.9} ${cx + w} ${cy} Q${cx} ${cy + open * 0.55} ${cx - w} ${cy} Z" fill="#1c050b" ${S(3.2)}/>
    <path d="M${cx - w * 0.55} ${cy + open * 1.45} Q${cx} ${cy + open * 1.05} ${cx + w * 0.55} ${cy + open * 1.45} Q${cx} ${cy + open * 1.95} ${cx - w * 0.55} ${cy + open * 1.45} Z" fill="#57101e"/>
    <path d="M${cx - w * 0.86} ${cy + 1} l5 ${open * 0.95} l6 -${open * 0.8} M${cx - w * 0.42} ${cy + open * 0.28} l4 ${open * 0.6} l5 -${open * 0.5} M${cx + w * 0.86} ${cy + 1} l-5 ${open * 0.95} l-6 -${open * 0.8} M${cx + w * 0.42} ${cy + open * 0.28} l-4 ${open * 0.6} l-5 -${open * 0.5}" fill="#cfc3a4" ${S(2.2)}/>
    <path d="M${cx - w * 0.6} ${cy + open * 1.62} l5 -${open * 0.62} l6 ${open * 0.55} M${cx + w * 0.6} ${cy + open * 1.62} l-5 -${open * 0.62} l-6 ${open * 0.55}" fill="#a99a78" ${S(2.2)}/>
    <path d="M${cx - w} ${cy} Q${cx} ${cy + open * 0.55} ${cx + w} ${cy}" fill="none" stroke="#000000" stroke-width="3" opacity="0.45"/>
    <path d="M${cx - w * 0.72} ${cy + open * 0.72} q-3 ${open * 0.9} 1 ${open * 1.35} q5 -${open * 0.55} 3 -${open * 1.3} Z M${cx + w * 0.48} ${cy + open * 1.05} q-2 ${open * 0.72} 1 ${open * 1.05} q5 -${open * 0.42} 3 -${open} Z" fill="#64101d" opacity="0.9"/>
  </g>`;
}
function shine(cx, cy, rx, ry, rot = -24, op = 0.3) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#d8d2c2" opacity="${op}" transform="rotate(${rot} ${cx} ${cy})"/>`;
}
function shadePath(d, p, op = 0.34) {
  return `<path d="${d}" fill="${p.dark}" opacity="${op}"/>`;
}
// 輪郭の縁に沿うリムライト
function rim(d, color, w = 3, op = 0.55) {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
}
// 鱗・甲殻の重なり模様
function scales(cx, cy, cols, rows, sw, color, op = 0.3) {
  let out = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = cx + (c - (cols - 1) / 2) * sw + (r % 2 ? sw / 2 : 0);
      const y = cy + r * sw * 0.62;
      out += `<path d="M${(x - sw / 2).toFixed(0)} ${y.toFixed(0)} Q${x.toFixed(0)} ${(y + sw * 0.72).toFixed(0)} ${(x + sw / 2).toFixed(0)} ${y.toFixed(0)}" fill="none" stroke="${color}" stroke-width="2.2" opacity="${op}"/>`;
    }
  }
  return out;
}
// 毛並みの房（中心から放射状の鋭い毛束）
function furTufts(cx, cy, r, count, color, len = 20, a0 = Math.PI * 0.95, a1 = Math.PI * 2.05) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const a = a0 + ((a1 - a0) * i) / Math.max(1, count - 1);
    const bx = cx + Math.cos(a) * r, by = cy + Math.sin(a) * r * 0.92;
    const tx = cx + Math.cos(a) * (r + len), ty = cy + Math.sin(a) * (r + len) * 0.92 + 6;
    const px = Math.cos(a + Math.PI / 2) * 7, py = Math.sin(a + Math.PI / 2) * 7;
    out += `<path d="M${(bx - px).toFixed(0)} ${(by - py).toFixed(0)} L${tx.toFixed(0)} ${ty.toFixed(0)} L${(bx + px).toFixed(0)} ${(by + py).toFixed(0)} Z" fill="${color}" ${S(2.6)}/>`;
  }
  return out;
}
// ひび・傷・汚れのディテール
function cracks(paths, color = "#10121a", op = 0.5) {
  return paths.map((d) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" opacity="${op}"/>`).join("");
}
function scratches(x, y, color = "#a7abb0", op = 0.5) {
  return `<path d="M${x} ${y} l16 22 M${x + 9} ${y - 3} l15 21 M${x + 18} ${y - 5} l13 19" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" opacity="${op}"/>`;
}
function rivets(points, color = "#39415a") {
  return points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${color}"/><circle cx="${x - 1.2}" cy="${y - 1.2}" r="1.3" fill="#d8d2c2" opacity="0.7"/>`).join("");
}
function chain(x1, y1, x2, y2, color = "#8a97a8") {
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 13));
  let out = "";
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n, y = y1 + ((y2 - y1) * i) / n;
    out += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="6" ry="4" fill="none" stroke="${color}" stroke-width="2.8" transform="rotate(${i % 2 ? 55 : -35} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  return out;
}
// 後方へ反る角（節の刻み付き）
function hornPair(cx, cy, dx, len, color, flip = 1) {
  const horn = (x, f) => `
    <path d="M${x} ${cy} Q${x + f * len * 0.85} ${cy - len * 0.5} ${x + f * len * 0.5} ${cy - len * 1.05} Q${x + f * len * 0.18} ${cy - len * 0.5} ${x - f * 12} ${cy + 6} Z" fill="${color}" ${S(3.4)}/>
    <path d="M${x + f * 4} ${cy - len * 0.3} q${f * len * 0.34} ${-len * 0.1} ${f * len * 0.4} ${-len * 0.34} M${x + f * 2} ${cy - len * 0.55} q${f * len * 0.26} ${-len * 0.08} ${f * len * 0.3} ${-len * 0.3}" fill="none" stroke="${O}" stroke-width="2.2" opacity="0.4"/>`;
  return horn(cx - dx, -flip) + horn(cx + dx, flip);
}
// 裾の裂けたマント（縦の襞の影付き）
function cape(p, color, top = 92) {
  return `<path d="M54 ${top} Q24 146 34 224 L58 196 L72 232 L90 198 L106 228 L124 194 L140 234 L154 198 L178 228 L188 194 L208 220 Q214 148 186 ${top} Q120 ${top + 34} 54 ${top} Z" fill="${color}" ${S(4)}/>
    <path d="M66 ${top + 48} l13 7 l-9 13 l-11 -8 Z M164 ${top + 66} l12 6 l-8 14 l-11 -9 Z M112 ${top + 82} l10 6 l-7 11 l-9 -7 Z" fill="#090a0e" opacity="0.72"/>
    <path d="M76 ${top + 14} Q66 160 74 206 M104 ${top + 20} Q100 162 106 210 M140 ${top + 20} Q146 162 140 208 M166 ${top + 14} Q176 158 168 204" fill="none" stroke="#000000" stroke-width="5" opacity="0.32" stroke-linecap="round"/>
    <path d="M90 ${top + 18} Q84 158 90 202 M124 ${top + 22} Q124 164 126 208 M154 ${top + 16} Q160 158 154 200" fill="none" stroke="#d8d2c2" stroke-width="3" opacity="0.14" stroke-linecap="round"/>`;
}
// 膜翼（指骨の骨格線付き）side: -1=左, 1=右
function membraneWing(p, side, fill, bone = "#1d212e") {
  const m = (x) => 120 + side * (x - 120);
  return `<path d="M${m(88)} 118 Q${m(38)} 78 ${m(10)} 30 Q${m(48)} 44 ${m(66)} 66 Q${m(78)} 46 ${m(92)} 74 Q${m(100)} 56 ${m(104)} 92 Q${m(96)} 108 ${m(98)} 132 Q${m(84)} 124 ${m(76)} 140 Q${m(80)} 126 ${m(88)} 118 Z" fill="${fill}" ${S(3.8)}/>
    <path d="M${m(92)} 116 Q${m(52)} 76 ${m(14)} 36 M${m(94)} 118 Q${m(70)} 84 ${m(66)} 66 M${m(96)} 122 Q${m(92)} 96 ${m(92)} 74" fill="none" stroke="${bone}" stroke-width="3.4" opacity="0.65" stroke-linecap="round"/>
    <path d="M${m(48)} 82 l13 5 l-8 13 l-12 -7 Z M${m(72)} 112 l11 4 l-7 11 l-10 -6 Z" fill="#090a0e" opacity="0.78"/>`;
}
// 羽翼（重なる羽根の列）side: -1=左, 1=右
function featherWing(side, base, tip) {
  const m = (x) => 120 + side * (x - 120);
  let feathers = "";
  for (let i = 0; i < 5; i++) {
    const y = 66 + i * 22, len = 84 - i * 7;
    feathers += `<path d="M${m(96)} ${y} Q${m(96 - len * 0.55)} ${y - 18} ${m(96 - len)} ${y + 2 + i * 6} L${m(102 - len * 0.72)} ${y + 8 + i * 3} L${m(96 - len * 0.86)} ${y + 17 + i * 4} Q${m(96 - len * 0.48)} ${y + 15} ${m(96)} ${y + 19} Z" fill="${i % 2 ? tip : base}" ${S(3)}/>`;
  }
  return feathers;
}
function magicCircle(cx, cy, r, color, inner = null) {
  const ticks = Array.from({ length: 24 }, (_, i) => {
    if ([3, 4, 11, 17, 18].includes(i)) return "";
    const a = (Math.PI / 12) * i + (i % 5 === 0 ? 0.035 : -0.018);
    const long = i % 2 === 0;
    const r1 = r * (long ? 0.82 : 0.9) - (i % 7 === 0 ? 7 : 0);
    return `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r).toFixed(1)}" y2="${(cy + Math.sin(a) * r).toFixed(1)}" stroke="${color}" stroke-width="${long ? 3.6 : 2}"/>`;
  }).join("");
  const poly = (n, rr, rot, jitter = 0) => Array.from({ length: n }, (_, i) => {
    const a = ((Math.PI * 2) / n) * i + rot + (i % 2 ? jitter : -jitter * 0.6);
    const rad = rr * (i % 3 === 0 ? 0.94 : 1.02);
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(" ");
  return `<g class="mon-aura mon-aura-spin mon-broken-circle" opacity="0.92">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="58 13 24 9 92 18 36 11"/>
    <circle cx="${cx + 2}" cy="${cy - 2}" r="${r * 0.94}" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="3 8 18 12" opacity="0.78"/>
    <circle cx="${cx - 2}" cy="${cy + 2}" r="${r * 0.66}" fill="none" stroke="${inner || color}" stroke-width="2.1" stroke-dasharray="76 16 30 12" opacity="0.72"/>
    <polygon points="${poly(6, r * 0.8, -Math.PI / 2, 0.035)}" fill="none" stroke="${color}" stroke-width="2.3" stroke-dasharray="54 10 28 8" opacity="0.84"/>
    <polygon points="${poly(3, r * 0.66, Math.PI / 2, 0.05)}" fill="none" stroke="${inner || color}" stroke-width="1.8" stroke-dasharray="42 12" opacity="0.68"/>
    <polygon points="${poly(3, r * 0.66, -Math.PI / 2, -0.04)}" fill="none" stroke="${inner || color}" stroke-width="1.8" stroke-dasharray="30 9 52 14" opacity="0.68"/>
    <path d="M${cx - r * 0.72} ${cy - r * 0.58} l24 18 l-14 16 l28 12 M${cx + r * 0.58} ${cy + r * 0.66} l-22 -16 l15 -13 l-26 -10" fill="none" stroke="${color}" stroke-width="2.6" opacity="0.72"/>
    ${ticks}</g>`;
}


// ---- ホラー化レイヤー -------------------------------------------------------
// 既存素体の判別を保ちながら、歪んだ輪郭・裂け目・縫い目・露出骨・
// 増殖する眼/腕・血痕を重ねる。seedで左右や配置を変え、個体差も出す。
function stitches(x, y, len, angle = 0, color = "#8f846c") {
  const ticks = Array.from({ length: 4 }, (_, i) => {
    const px = -len / 2 + (len / 3) * i;
    return `<path d="M${px - 5} -7 L${px + 5} 7 M${px + 5} -7 L${px - 5} 7" stroke="${color}" stroke-width="2.25" stroke-linecap="square"/>`;
  }).join("");
  return `<g class="mon-stitches" transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M${-len / 2 - 5} 0 L${len / 2 + 5} 2" stroke="#170408" stroke-width="5" stroke-linecap="square"/>${ticks}</g>`;
}
function bloodDrips(points, scale = 1) {
  return `<g class="mon-blood">${points.map(([x, y, len]) =>
    `<path d="M${x} ${y} q${-4 * scale} ${len * 0.55} ${-1 * scale} ${len} q${7 * scale} ${-len * 0.34} ${3 * scale} ${-len} Z" fill="#64101d" opacity="0.92"/>`).join("")}</g>`;
}
function extraEye(x, y, r, iris, angle = 0) {
  return `<g class="mon-extra-eye" transform="rotate(${angle} ${x} ${y})">
    <path d="M${x - r * 1.5} ${y + r * 0.18} L${x - r * 0.45} ${y - r} L${x + r * 0.82} ${y - r * 0.72} L${x + r * 1.48} ${y + r * 0.1} L${x + r * 0.3} ${y + r * 0.92} L${x - r * 0.8} ${y + r * 0.72} Z" fill="#050608" ${S(2.7)}/>
    <ellipse cx="${x}" cy="${y}" rx="${r * 0.48}" ry="${r * 0.68}" fill="${iris}"/>
    <path d="M${x} ${y - r * 0.62} L${x + r * 0.2} ${y} L${x} ${y + r * 0.64} L${x - r * 0.18} ${y} Z" fill="#050608"/>
    <path d="M${x - r * 0.5} ${y + r * 0.72} q-3 ${r * 1.25} 0 ${r * 1.9} q6 ${-r * 0.72} 3 ${-r * 1.85} Z" fill="#64101d" opacity="0.88"/></g>`;
}
function exposedRibs(x, y, flip = 1, scale = 1) {
  const ribs = [0, 1, 2, 3].map((i) =>
    `<path d="M${x} ${y + i * 13 * scale} Q${x + flip * 25 * scale} ${y + (3 + i * 13) * scale} ${x + flip * 30 * scale} ${y + (20 + i * 12) * scale}" fill="none" stroke="#8f846c" stroke-width="${5.2 * scale}" stroke-linecap="square"/>`).join("");
  return `<g class="mon-exposed-ribs"><path d="M${x - flip * 5} ${y - 8} L${x + flip * 36 * scale} ${y + 6} L${x + flip * 31 * scale} ${y + 66 * scale} L${x - flip * 8} ${y + 58 * scale} Z" fill="#1c050b" opacity="0.88"/>${ribs}</g>`;
}
function jaggedBackplate(p, seed, boss = false) {
  const flip = seed % 2 ? 1 : -1;
  const reach = boss ? 124 : 112;
  const spikes = Array.from({ length: boss ? 13 : 10 }, (_, i) => {
    const t = i / ((boss ? 13 : 10) - 1);
    const a = Math.PI * (0.98 + t * 1.04) + ((seed >> (i % 7)) % 5 - 2) * 0.025;
    const inner = boss ? 70 : 64;
    const outer = reach - (i % 3) * (boss ? 13 : 10) - (i === 5 ? 18 : 0);
    const bx = 120 + Math.cos(a) * inner, by = 126 + Math.sin(a) * inner * 0.94;
    const tx = 120 + Math.cos(a) * outer + flip * (i % 4 === 0 ? 9 : 0), ty = 126 + Math.sin(a) * outer * 0.94;
    const px = Math.cos(a + Math.PI / 2) * (boss ? 13 : 10), py = Math.sin(a + Math.PI / 2) * (boss ? 13 : 10);
    return `<path d="M${(bx - px).toFixed(0)} ${(by - py).toFixed(0)} L${tx.toFixed(0)} ${ty.toFixed(0)} L${(bx + px).toFixed(0)} ${(by + py).toFixed(0)} Z" fill="${i % 3 === 0 ? "#2a211d" : "#11131a"}" ${S(boss ? 3.6 : 3.1)} opacity="0.96"/>`;
  }).join("");
  const extraArm = boss || seed % 3 === 0 ? `
    <path d="M${120 - flip * 58} 150 Q${120 - flip * 116} 138 ${120 - flip * 128} 92" fill="none" stroke="#11131a" stroke-width="${boss ? 17 : 13}" stroke-linecap="square"/>
    <path d="M${120 - flip * 58} 150 Q${120 - flip * 116} 138 ${120 - flip * 128} 92" fill="none" stroke="${p.dark}" stroke-width="${boss ? 9 : 7}" stroke-linecap="square"/>
    <path d="M${120 - flip * 128} 92 l${-flip * 13} -25 M${120 - flip * 126} 94 l${flip * 2} -30 M${120 - flip * 123} 96 l${flip * 17} -21" stroke="#8f846c" stroke-width="${boss ? 7 : 5.5}" stroke-linecap="square"/>` : "";
  return `<g class="mon-horror-back">${spikes}${extraArm}
    <path d="M${120 + flip * 72} 196 Q${120 + flip * 116} 186 ${120 + flip * 124} 142" fill="none" stroke="#0b0c11" stroke-width="${boss ? 13 : 10}" stroke-linecap="square" opacity="0.9"/>
    <path d="M${120 + flip * 124} 142 l${flip * 13} -20 M${120 + flip * 121} 145 l${-flip * 4} -24" stroke="#8f846c" stroke-width="5.5" stroke-linecap="square"/></g>`;
}
function horrorFront(p, seed, boss = false) {
  const flip = seed % 2 ? 1 : -1;
  const eyeX = 120 + flip * (boss ? 49 : 42);
  const eyeY = (boss ? 154 : 158) + (seed % 4) * 7;
  return `<g class="mon-horror-front">
    <path d="M${120 - flip * 62} 72 L${120 - flip * 34} 104 L${120 - flip * 50} 132 L${120 - flip * 24} 166" fill="none" stroke="#090a0e" stroke-width="${boss ? 6 : 4.6}" opacity="0.58"/>
    ${boss || seed % 3 === 0 ? "" : stitches(120 + flip * 28, 196, 46, flip * -13)}
    ${extraEye(eyeX, eyeY, boss ? 13 : 10.5, seed % 3 === 0 ? "#71803a" : "#8e2434", flip * 12)}
    ${boss ? exposedRibs(120 - flip * 52, 146, flip, 0.78) : ""}
    ${bloodDrips([[120 - flip * 54, boss ? 116 : 126, boss ? 42 : 30], [120 + flip * 62, boss ? 132 : 146, boss ? 34 : 24]], boss ? 1.15 : 0.92)}
    <path d="M${120 + flip * 66} 76 l${flip * 26} -30 l${flip * 2} 34 l${flip * 20} -18 l${-flip * 12} 34 Z" fill="#241d1a" ${S(3.2)} opacity="0.94"/>
  </g>`;
}
// 通常モンスター用：継ぎ接ぎ装甲・革紐・鎖・包帯・傷跡で「無骨」に寄せる。
// 増殖眼や露出骨のようなホラー要素はボス側へ集約し、通常敵は粗野で戦い慣れた印象にする。
function ruggedBackplate(p, seed) {
  const flip = seed % 2 ? 1 : -1;
  const spikes = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const a = Math.PI * (1.02 + t * 0.96) + ((seed >> (i % 5)) % 3 - 1) * 0.018;
    const inner = 66;
    const outer = 104 - (i % 3) * 9 - (i === 4 ? 12 : 0);
    const bx = 120 + Math.cos(a) * inner, by = 128 + Math.sin(a) * inner * 0.94;
    const tx = 120 + Math.cos(a) * outer, ty = 128 + Math.sin(a) * outer * 0.94;
    const px = Math.cos(a + Math.PI / 2) * 11, py = Math.sin(a + Math.PI / 2) * 11;
    return `<path d="M${(bx - px).toFixed(0)} ${(by - py).toFixed(0)} L${tx.toFixed(0)} ${ty.toFixed(0)} L${(bx + px).toFixed(0)} ${(by + py).toFixed(0)} Z" fill="${i % 3 === 0 ? "#3a3128" : "#171a20"}" ${S(3.2)} opacity="0.96"/>`;
  }).join("");
  return `<g class="mon-rugged-back">${spikes}
    <path d="M${120 - flip * 72} 118 L${120 - flip * 112} 88 L${120 - flip * 104} 142 L${120 - flip * 66} 158 Z" fill="${p.accent2}" ${S(3.8)} opacity="0.92"/>
    <path d="M${120 - flip * 104} 104 L${120 - flip * 76} 132 M${120 - flip * 98} 132 L${120 - flip * 72} 112" stroke="#0b0c11" stroke-width="3" opacity="0.55"/>
    ${rivets([[120 - flip * 98, 104], [120 - flip * 82, 142]], "#8d96a3")}
    <path d="M${120 + flip * 62} 108 L${120 + flip * 108} 126 L${120 + flip * 96} 196 L${120 + flip * 82} 172 L${120 + flip * 70} 204 L${120 + flip * 58} 154 Z" fill="#241d1a" ${S(3.6)} opacity="0.94"/>
    <path d="M${120 + flip * 74} 126 Q${120 + flip * 86} 158 ${120 + flip * 78} 188 M${120 + flip * 92} 134 Q${120 + flip * 98} 158 ${120 + flip * 92} 182" fill="none" stroke="#000000" stroke-width="4" opacity="0.34"/>
  </g>`;
}
function ruggedFront(p, seed) {
  const flip = seed % 2 ? 1 : -1;
  const patchColor = ["#2f6fb8", "#e07a2e", "#f2e6cf", "#2f9a8a", "#e8b84a", "#35a8c8"][((seed >> 6) ^ seed) % 6];
  const variant = ((seed >> 8) ^ seed) % 3;
  const plateX = 120 - flip * 58;
  const dirt = `<path d="M${120 - flip * 44} 210 q${flip * 18} -8 ${flip * 34} 1 q${-flip * 16} 9 ${-flip * 34} -1 Z M${120 + flip * 28} 216 q${flip * 20} -7 ${flip * 34} 2 q${-flip * 18} 8 ${-flip * 34} -2 Z" fill="#17120f" opacity="0.58"/>`;
  const brokenSpike = `<path d="M${120 - flip * 70} 82 l${-flip * 25} -28 l${flip * 7} 34 l${-flip * 17} -13 l${flip * 12} 31 Z" fill="#2a211d" ${S(3.1)} opacity="0.95"/>`;
  if (variant === 0) {
    return `<g class="mon-rugged-front mon-rugged-plate">${brokenSpike}
      <path d="M${plateX - 27} 158 L${plateX + 23} 147 L${plateX + 30} 189 L${plateX - 17} 203 Z" fill="${patchColor}" ${S(3.7)} opacity="0.97"/>
      <path d="M${plateX - 21} 166 L${plateX + 24} 157 M${plateX - 13} 191 L${plateX + 26} 181" stroke="#0b0c11" stroke-width="3" opacity="0.5"/>
      ${rivets([[plateX - 17, 162], [plateX + 17, 155], [plateX - 7, 194], [plateX + 19, 185]], "#8d96a3")}
      ${scratches(plateX - 12, 164, "#d8d2c2", 0.42)}
      <path d="M${120 + flip * 32} 134 L${120 - flip * 34} 194" stroke="#3a2817" stroke-width="11" stroke-linecap="square" opacity="0.92"/>
      <path d="M${120 + flip * 32} 134 L${120 - flip * 34} 194" stroke="#6e4c2e" stroke-width="4.4" stroke-linecap="square" opacity="0.9"/>
      <circle cx="120" cy="166" r="9" fill="none" stroke="#8a6a2f" stroke-width="4.6"/>
      ${dirt}</g>`;
  }
  if (variant === 1) {
    const bx = 120 - flip * 46;
    return `<g class="mon-rugged-front mon-rugged-bandage">${brokenSpike}
      <path d="M${bx - 30} 158 L${bx + 28} 146 L${bx + 34} 160 L${bx - 24} 174 Z" fill="#8f846c" ${S(3)} opacity="0.94"/>
      <path d="M${bx - 26} 180 L${bx + 32} 168 L${bx + 36} 182 L${bx - 20} 196 Z" fill="#776c56" ${S(3)} opacity="0.94"/>
      <path d="M${bx - 16} 152 l12 14 M${bx + 4} 148 l12 14 M${bx - 12} 174 l12 14 M${bx + 10} 170 l12 14" stroke="#554a38" stroke-width="2.8" opacity="0.78"/>
      <path d="M${bx + flip * 30} 154 q${flip * 18} 8 ${flip * 14} 28 q${-flip * 14} -4 ${-flip * 22} -16 Z" fill="#9a8d70" ${S(2.8)} opacity="0.92"/>
      <path d="M${120 + flip * 42} 118 l${flip * 27} -12 M${120 + flip * 38} 133 l${flip * 30} -11 M${120 + flip * 34} 148 l${flip * 26} -10" stroke="#a7abb0" stroke-width="3.4" stroke-linecap="square" opacity="0.66"/>
      <path d="M76 211 h88" stroke="#3a3128" stroke-width="7" stroke-linecap="square" opacity="0.9"/>
      <path d="M88 207 v8 M106 207 v8 M124 207 v8 M142 207 v8 M156 207 v8" stroke="#8a6a2f" stroke-width="3" opacity="0.8"/>
      ${dirt}</g>`;
  }
  return `<g class="mon-rugged-front mon-rugged-patch">${brokenSpike}
    <path d="M${120 - flip * 64} 142 L${120 - flip * 28} 134 L${120 - flip * 22} 164 L${120 - flip * 56} 174 Z" fill="#f2e6cf" ${S(3.5)} opacity="0.94"/>
    <path d="M${120 + flip * 30} 168 L${120 + flip * 64} 160 L${120 + flip * 70} 190 L${120 + flip * 38} 200 Z" fill="${patchColor}" ${S(3.5)} opacity="0.92"/>
    ${rivets([[120 - flip * 54, 146], [120 - flip * 34, 142], [120 + flip * 42, 172], [120 + flip * 60, 166]], "#8d96a3")}
    ${stitches(120, 188, 58, flip * -9, "#9a8d70")}
    <path d="M${120 + flip * 52} 126 l${flip * 22} -30 l${flip * 4} 34 l${flip * 18} -18 l${-flip * 10} 34 Z" fill="#3a3128" ${S(3.2)} opacity="0.95"/>
    <path d="M${120 - flip * 42} 116 l${-flip * 24} 18 M${120 - flip * 36} 130 l${-flip * 25} 17" stroke="#a7abb0" stroke-width="3.2" stroke-linecap="square" opacity="0.58"/>
    ${dirt}</g>`;
}

// 通常フィールドモンスター用：無骨さは残しつつ、結晶・羽根・枝角・蔦・精霊の
// 奔流で「ファンタジーの魔物」として読める輪郭と発光を足す。
const FANTASY_COLORS = [
  ["#7ad8f0", "#c8a24a"],
  ["#7a4a3a", "#d8c9a8"],
  ["#4a6b3a", "#c8a24a"],
  ["#3a4a6b", "#a86a4a"],
];
function fantasyBackplate(p, seed) {
  const flip = seed % 2 ? 1 : -1;
  const variant = ((seed >> 5) ^ seed) % 4;
  const [fc1, fc2] = FANTASY_COLORS[variant];
  const orbs = `<g class="mon-fantasy-orbs">
    <circle cx="${120 - flip * 88}" cy="58" r="7" fill="${fc1}" opacity="0.96"/>
    <circle cx="${120 + flip * 94}" cy="84" r="5.5" fill="${fc2}" opacity="0.95"/>
    <circle cx="${120 + flip * 78}" cy="38" r="4" fill="#e0b46a" opacity="0.95"/>
    <path d="M${120 - flip * 88} 44 v-10 M${120 - flip * 95} 51 h14 M${120 + flip * 94} 72 v-9 M${120 + flip * 88} 78 h12" stroke="#e0b46a" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>
  </g>`;
  let motif = "";
  if (variant === 0) {
    const shard = (side, x, y, h, w, c) => `<path d="M${x} ${y} L${x + side * w} ${y - h * 0.42} L${x + side * w * 0.28} ${y - h} L${x - side * w * 0.42} ${y - h * 0.36} Z" fill="${c}" ${S(3)} opacity="0.96"/><path d="M${x + side * w * 0.28} ${y - h} L${x} ${y}" stroke="#e8f2ee" stroke-width="2" opacity="0.55"/>`;
    motif = shard(-1, 58, 150, 116, 32, fc1) + shard(-1, 76, 158, 80, 24, fc2) + shard(1, 182, 150, 124, 34, fc2) + shard(1, 164, 160, 84, 24, fc1);
  } else if (variant === 1) {
    motif = featherWing(-1, p.dark, fc1) + featherWing(1, p.dark, fc2) +
      `<path d="M104 58 Q120 18 138 54 Q126 44 120 66 Q112 44 104 58 Z" fill="${fc1}" ${S(3)}/>`;
  } else if (variant === 2) {
    const antler = (side) => {
      const m = (x) => 120 + side * (x - 120);
      return `<path d="M${m(88)} 70 Q${m(52)} 52 ${m(34)} 12 M${m(66)} 54 Q${m(48)} 44 ${m(42)} 24 M${m(52)} 38 Q${m(38)} 34 ${m(28)} 20" fill="none" stroke="#cfc3a4" stroke-width="7" stroke-linecap="round"/>
        <path d="M${m(58)} 88 Q${m(28)} 96 ${m(18)} 132 Q${m(46)} 126 ${m(62)} 108 Z M${m(72)} 116 Q${m(42)} 130 ${m(34)} 162 Q${m(62)} 150 ${m(76)} 132 Z" fill="${fc1}" ${S(3)} opacity="0.96"/>`;
    };
    motif = antler(-1) + antler(1);
  } else {
    const wisp = (side, y, c) => {
      const m = (x) => 120 + side * (x - 120);
      return `<path d="M${m(76)} ${y} Q${m(34)} ${y - 28} ${m(22)} ${y - 72} Q${m(54)} ${y - 42} ${m(62)} ${y - 18} Q${m(48)} ${y + 8} ${m(76)} ${y} Z" fill="${c}" ${S(3)} opacity="0.9"/>
        <path d="M${m(70)} ${y - 8} Q${m(46)} ${y - 30} ${m(40)} ${y - 54}" fill="none" stroke="#e8f2ee" stroke-width="2.4" opacity="0.55"/>`;
    };
    motif = wisp(-1, 150, fc1) + wisp(1, 142, fc2) + wisp(-1, 196, fc2) + wisp(1, 202, fc1);
  }
  return `<g class="mon-fantasy-back">${motif}<g opacity="0.72">${orbs}</g></g>`;
}
function speciesTexture(p, seed, form) {
  const flip = seed % 2 ? 1 : -1;
  const dark = "#14100c", light = "#e8dcc2";
  let body = "";
  if (["serpent", "dragon", "crab", "insect", "elemental"].includes(form)) {
    body = scales(120, 128, 8, 6, 24, dark, 0.72) + scales(120, 140, 7, 5, 22, light, 0.22);
  } else if (["beast", "bat", "goblin", "plant"].includes(form)) {
    const strokes = Array.from({ length: 18 }, (_, i) => {
      const x = 62 + (i % 6) * 23 + ((seed >> (i % 5)) % 7);
      const y = 118 + Math.floor(i / 6) * 30;
      return `<path d="M${x} ${y} q${flip * 8} 12 ${flip * 3} 24" fill="none" stroke="${i % 3 ? dark : light}" stroke-width="3" stroke-linecap="round" opacity="${i % 3 ? 0.72 : 0.26}"/>`;
    }).join("");
    body = strokes;
  } else if (["slime", "golem", "ghost"].includes(form)) {
    const bumps = Array.from({ length: 16 }, (_, i) => {
      const x = 58 + ((i * 37 + seed) % 124), y = 104 + ((i * 29 + seed) % 104), r = 4 + (i % 4) * 2;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 3 ? dark : light}" opacity="${i % 3 ? 0.62 : 0.24}"/>`;
    }).join("");
    const drips = [74, 104, 138, 168].map((x, i) => `<path d="M${x} ${168 + i * 8} q4 24 -2 38 q-7 -12 -4 -38 Z" fill="${dark}" opacity="0.58"/>`).join("");
    body = bumps + drips;
  } else if (["skeleton", "doll", "cultist", "knight", "grimoire", "drone", "turret", "eye"].includes(form)) {
    body = cracks(["M78 118 l24 18 l-14 22 l20 16", "M162 112 l-20 24 l16 18 l-12 20", "M104 196 l18 12 l-8 14"], dark, 0.68)
      + scratches(82, 150, light, 0.34) + scratches(140, 132, light, 0.28);
  }
  return `<g class="mon-species-texture">${body}</g>`;
}

function archetypeOverlay(p, seed, form, fc1, fc2) {
  const flip = seed % 2 ? 1 : -1;
  const gold = "#c8a24a", bone = "#e8dcc2", dark = "#14100c";
  const shield = (x, y, c) => `<path d="M${x} ${y} h42 v36 q0 30 -21 42 q-21 -12 -21 -42 Z" fill="${c}" ${S(3.4)}/><circle cx="${x + 21}" cy="${y + 36}" r="10" fill="${gold}" ${S(2.6)}/><path d="M${x + 21} ${y + 4} v64 M${x + 5} ${y + 32} h32" stroke="${dark}" stroke-width="2.6" opacity="0.45"/>`;
  const sword = (x, y, f) => `<path d="M${x} ${y} L${x + f * 10} ${y - 58} L${x + f * 20} ${y - 62} L${x + f * 14} ${y + 4} Z" fill="#c8ccd0" ${S(3)}/><path d="M${x - f * 8} ${y + 8} h30" stroke="${gold}" stroke-width="7" stroke-linecap="square"/><path d="M${x + f * 6} ${y + 10} v24" stroke="#4a2f1d" stroke-width="8" stroke-linecap="square"/>`;
  const staff = (x, y) => `<path d="M${x} ${y} V${y + 118}" stroke="#4a2f1d" stroke-width="8" stroke-linecap="square"/><path d="M${x} ${y - 34} L${x + 15} ${y - 8} L${x} ${y + 16} L${x - 15} ${y - 8} Z" fill="#62b6e8" ${S(3)}/><path d="M${x} ${y - 34} V${y + 16}" stroke="#e8f2ee" stroke-width="2.4" opacity="0.7"/>`;
  let out = "";
  if (form === "goblin") {
    out = `<path d="M82 76 Q120 28 158 76 L146 96 Q120 78 94 96 Z" fill="#8a3d24" ${S(3.4)}/>` + shield(172, 132, "#7a4a2a") +
      `<path d="M48 128 l-14 58 M34 186 l-8 22 M42 190 l2 24" stroke="#6a4a2a" stroke-width="12" stroke-linecap="square"/>`;
  } else if (form === "skeleton" || form === "knight") {
    out = sword(42, 128, -1) + shield(170, 126, form === "knight" ? "#5a6672" : "#7a4a2a");
  } else if (form === "cultist") {
    out = staff(42, 74) + `<path d="M84 132 L120 226 L156 132 L142 226 H98 Z" fill="none" stroke="${gold}" stroke-width="3.4" opacity="0.82"/><path d="M120 150 l12 18 l-12 18 l-12 -18 Z" fill="none" stroke="${gold}" stroke-width="3"/>`;
  } else if (form === "dragon" || form === "serpent") {
    const bands = Array.from({ length: 6 }, (_, i) => `<path d="M${92 + (i % 2) * 6} ${138 + i * 15} Q120 ${148 + i * 15} ${148 - (i % 2) * 6} ${138 + i * 15}" fill="none" stroke="${bone}" stroke-width="5" opacity="0.72"/>`).join("");
    out = bands + `<path d="M176 196 Q222 188 228 146 Q204 164 188 158 Q206 178 176 196 Z" fill="${fc1}" ${S(3.2)}/>`;
  } else if (form === "beast") {
    out = `<path d="M184 150 Q228 132 224 88 Q198 116 182 118 Q204 138 184 150 Z" fill="${p.light}" ${S(3.2)}/>`;
  } else if (form === "slime") {
    out = `<ellipse cx="88" cy="92" rx="30" ry="16" fill="#e8f6f2" opacity="0.5" transform="rotate(-24 88 92)"/><circle cx="72" cy="122" r="8" fill="#e8f6f2" opacity="0.42"/><circle cx="158" cy="104" r="6" fill="#e8f6f2" opacity="0.36"/>`;
  } else if (form === "ghost") {
    out = `<path d="M58 188 L78 224 L96 194 L114 228 L132 196 L150 226 L166 192 L184 220 L188 160 L52 160 Z" fill="#dfe8e2" ${S(3)} opacity="0.5"/>`;
  } else if (form === "insect" || form === "crab") {
    const legs = [-1, 1].map((side) => [0, 1, 2].map((i) => {
      const x = 120 + side * 58, y = 142 + i * 24;
      return `<path d="M${x} ${y} Q${120 + side * 104} ${y - 18} ${120 + side * 112} ${y + 34}" fill="none" stroke="${dark}" stroke-width="10" stroke-linecap="square"/><path d="M${x} ${y} Q${120 + side * 104} ${y - 18} ${120 + side * 112} ${y + 34}" fill="none" stroke="${fc1}" stroke-width="4" stroke-linecap="square" opacity="0.72"/>`;
    }).join("")).join("");
    out = legs + `<circle cx="94" cy="96" r="12" fill="${fc2}" opacity="0.72"/><circle cx="140" cy="82" r="9" fill="${fc2}" opacity="0.66"/><circle cx="158" cy="112" r="7" fill="${fc2}" opacity="0.6"/>`;
  } else if (form === "bat") {
    out = membraneWing(-1, fc1) + membraneWing(1, fc1);
  } else if (form === "plant") {
    out = `<path d="M62 196 Q28 176 24 132 Q58 146 72 172 Z M178 196 Q212 176 216 132 Q182 146 168 172 Z" fill="${fc1}" ${S(3.2)}/><circle cx="120" cy="62" r="12" fill="${fc2}" ${S(3)}/>`;
  } else if (form === "golem") {
    out = `<path d="M52 150 l-18 58 M188 150 l18 58" stroke="${dark}" stroke-width="20" stroke-linecap="square" opacity="0.72"/><path d="M84 92 h72 l-10 22 H94 Z" fill="${fc2}" ${S(3)} opacity="0.82"/>`;
  } else if (form === "doll") {
    out = `<path d="M84 62 Q120 34 156 62 L148 84 Q120 66 92 84 Z" fill="${fc2}" ${S(3.2)}/><path d="M64 150 h112" stroke="${gold}" stroke-width="4" stroke-dasharray="10 8" opacity="0.8"/>`;
  }

  const ears = `<path d="M78 82 L28 58 L62 104 Z M162 82 L212 58 L178 104 Z" fill="${fc1}" ${S(3.4)}/>`;
  if (form === "goblin") out += ears + `<path d="M104 112 L120 132 L136 112 L128 104 H112 Z" fill="${fc1}" ${S(3)}/>`;
  if (form === "skeleton") out += `<path d="M88 140 Q120 154 152 140 M86 160 Q120 174 154 160 M90 180 Q120 192 150 180" fill="none" stroke="${bone}" stroke-width="7" stroke-linecap="round"/><path d="M120 128 V206" stroke="${bone}" stroke-width="7"/>`;
  if (form === "knight") out += `<path d="M120 34 Q150 52 146 84 Q132 58 120 58 Q108 58 94 84 Q90 52 120 34 Z" fill="${fc2}" ${S(3.2)}/>`;
  if (form === "cultist") out += `<path d="M78 92 Q120 30 162 92 L148 112 Q120 84 92 112 Z" fill="${fc2}" ${S(3.4)} opacity="0.92"/>`;
  if (form === "dragon") out += membraneWing(-1, fc2) + membraneWing(1, fc2) + hornPair(120, 72, 34, 42, bone) +
    `<path d="M62 214 l-18 16 M84 220 l-8 18 M178 214 l18 16 M156 220 l8 18" stroke="${bone}" stroke-width="8" stroke-linecap="square"/>`;
  if (form === "serpent") out += `<path d="M52 196 Q120 226 188 196 Q196 220 168 232 H72 Q44 220 52 196 Z" fill="${fc1}" ${S(3.4)} opacity="0.9"/><path d="M66 210 Q120 228 174 210" fill="none" stroke="${bone}" stroke-width="5" opacity="0.8"/><path d="M92 118 q-28 8 -42 -8 M50 110 l-16 -10 M50 110 l-18 4" fill="none" stroke="#b03a3a" stroke-width="5" stroke-linecap="round"/>`;
  if (form === "beast") out += ears + `<path d="M54 214 l-16 14 M82 222 l-6 16 M186 214 l16 14 M158 222 l6 16" stroke="${bone}" stroke-width="8" stroke-linecap="square"/>`;
  if (form === "bat") out += ears + `<path d="M104 126 l7 24 l8 -22 M136 126 l-7 24 l-8 -22" fill="${bone}" ${S(2.6)}/>`;
  if (form === "insect" || form === "crab") out += `<path d="M74 92 Q44 58 22 54 M166 92 Q196 58 218 54" fill="none" stroke="${dark}" stroke-width="8" stroke-linecap="round"/><circle cx="20" cy="54" r="9" fill="${fc2}" ${S(3)}/><circle cx="220" cy="54" r="9" fill="${fc2}" ${S(3)}/>`;
  if (form === "plant") out += `<path d="M120 196 Q104 150 120 108 Q136 150 120 196" fill="none" stroke="${fc1}" stroke-width="9" stroke-linecap="round"/><path d="M120 62 m-24 0 a24 24 0 1 0 48 0 a24 24 0 1 0 -48 0" fill="none" stroke="${fc2}" stroke-width="8" stroke-dasharray="12 8"/>`;
  if (form === "golem") out += `<path d="M58 104 l34 -18 l18 24 l-30 16 Z M182 104 l-34 -18 l-18 24 l30 16 Z" fill="${fc1}" ${S(3.4)} opacity="0.9"/>`;
  if (form === "slime") out += `<path d="M58 196 q8 24 24 30 M182 196 q-8 24 -24 30" fill="none" stroke="#e8f6f2" stroke-width="7" stroke-linecap="round" opacity="0.5"/>`;
  if (form === "ghost") out += `<path d="M62 140 Q28 154 24 190 Q52 178 68 188 Z M178 140 Q212 154 216 190 Q188 178 172 188 Z" fill="#dfe8e2" ${S(3)} opacity="0.62"/>`;
  if (form === "doll") out += `<circle cx="58" cy="150" r="13" fill="${fc1}" ${S(3)}/><circle cx="182" cy="150" r="13" fill="${fc1}" ${S(3)}/><circle cx="82" cy="214" r="11" fill="${fc1}" ${S(3)}/><circle cx="158" cy="214" r="11" fill="${fc1}" ${S(3)}/>`;
  if (form === "grimoire") out += `<path d="M120 196 l-16 34 l16 -10 l16 10 Z" fill="#b03a3a" ${S(3)}/><path d="M52 72 h136" stroke="${gold}" stroke-width="6" opacity="0.82"/>`;
  if (form === "drone" || form === "turret") out += `<path d="M120 58 V22 M96 34 h48" stroke="${dark}" stroke-width="8" stroke-linecap="square"/><circle cx="120" cy="18" r="10" fill="${fc2}" ${S(3)}/><path d="M178 118 h48 M178 140 h40" stroke="${dark}" stroke-width="13" stroke-linecap="square"/>`;
  if (form === "elemental") out += `<path d="M120 18 L146 66 L120 96 L94 66 Z" fill="${fc1}" ${S(3.4)}/><path d="M120 18 V96" stroke="#e8f2ee" stroke-width="3" opacity="0.7"/>`;
  if (form === "eye") out += `<path d="M62 84 Q120 42 178 84 M58 164 Q120 204 182 164" fill="none" stroke="${fc2}" stroke-width="7" stroke-linecap="round" opacity="0.82"/>`;
  return `<g class="mon-archetype" transform="translate(120 140) scale(1.03) translate(-120 -140)">${out}</g>`;
}

function fantasyFront(p, seed, form = "") {
  const flip = seed % 2 ? 1 : -1;
  const variant = ((seed >> 5) ^ seed) % 4;
  const [fc1, fc2] = FANTASY_COLORS[variant];
  const core = variant === 0
    ? `<path d="M120 158 L138 180 L120 206 L102 180 Z" fill="${fc1}" ${S(3.2)}/><path d="M120 158 V206 M102 180 H138" stroke="#e8f2ee" stroke-width="2" opacity="0.6"/>`
    : `<circle cx="120" cy="182" r="17" fill="none" stroke="${fc1}" stroke-width="3.4" opacity="0.96"/><circle cx="120" cy="182" r="8" fill="${fc2}" stroke="#e0b46a" stroke-width="2.2"/><path d="M120 160 v-10 M103 168 l-8 -8 M137 168 l8 -8" stroke="#e0b46a" stroke-width="2.4" stroke-linecap="round"/>`;
  const collar = `<path d="M84 148 Q120 168 156 148 L148 164 Q120 180 92 164 Z" fill="${p.gA}" ${S(3.2)} opacity="0.96"/>
    <path d="M92 154 Q120 168 148 154" fill="none" stroke="#e0b46a" stroke-width="2.4" opacity="0.85"/>`;
  const runes = `<g class="mon-fantasy-runes" stroke="${fc1}" stroke-width="3" stroke-linecap="round" opacity="0.78">
    <path d="M${120 - flip * 58} 126 v24 M${120 - flip * 58} 132 l${flip * 12} 8 l${-flip * 12} 8"/>
    <path d="M${120 + flip * 58} 118 l${flip * 14} 14 l${-flip * 14} 14 l${-flip * 14} -14 Z"/>
    <path d="M${120 - flip * 44} 196 h28 M${120 - flip * 30} 188 v16"/>
  </g>`;
  const sparkles = `<g fill="#e0b46a" opacity="0.95">
    <path d="M${120 - flip * 82} 104 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3 Z"/>
    <path d="M${120 + flip * 86} 150 l2.4 7 l7 2.4 l-7 2.4 l-2.4 7 l-2.4 -7 l-7 -2.4 l7 -2.4 Z"/>
  </g>`;
  const belly = ["slime", "beast", "dragon", "serpent", "ghost", "golem", "elemental"].includes(form)
    ? `<ellipse cx="120" cy="188" rx="42" ry="30" fill="#e8ddc4" opacity="0.45"/>`
    : "";
  const humanoid = ["goblin", "skeleton", "knight", "cultist", "doll"].includes(form);
  return `<g class="mon-fantasy-front mon-ff-front">${belly}${speciesTexture(p, seed, form)}${archetypeOverlay(p, seed, form, fc1, fc2)}${humanoid ? `<g opacity="0.7">${collar}</g><g opacity="0.75">${core}</g>` : ""}<g opacity="0.35">${runes}</g></g>`;
}

// ボス用：巨大翼・大角・棘光背・尾でシルエットそのものを悪魔化する。
function demonIntensity(key) {
  if (key === "boss_nameless_king") return 1.02;
  if (key === "boss_bael" || key === "boss_belial") return 1;
  if (key === "enemy_leon") return 0.84;
  if (key === "midboss") return 0.72;
  return 0.95;
}
function demonBackplate(key) {
  const k = demonIntensity(key);
  const wing = (side) => {
    const m = (x) => 120 + side * (x - 120);
    return `<path d="M${m(92)} 116 Q${m(42)} 92 ${m(6)} 12 Q${m(38)} 38 ${m(58)} 42 Q${m(48)} 18 ${m(76)} 34 Q${m(70)} 62 ${m(90)} 78 Q${m(78)} 104 ${m(94)} 132 Q${m(78)} 126 ${m(66)} 146 Q${m(76)} 128 ${m(92)} 116 Z" fill="#12060b" ${S(4.4)} opacity="0.98"/>
      <path d="M${m(90)} 112 Q${m(48)} 82 ${m(14)} 24 M${m(90)} 112 Q${m(62)} 76 ${m(58)} 44 M${m(92)} 118 Q${m(78)} 92 ${m(76)} 38" fill="none" stroke="#64101d" stroke-width="4" opacity="0.82" stroke-linecap="square"/>
      <path d="M${m(42)} 78 l16 6 l-10 16 l-14 -8 Z M${m(66)} 112 l13 5 l-8 14 l-12 -7 Z" fill="#050608" opacity="0.9"/>`;
  };
  const horn = (side) => {
    const m = (x) => 120 + side * (x - 120);
    return `<path d="M${m(88)} 76 Q${m(48)} 58 ${m(24)} 6 Q${m(58)} 34 ${m(82)} 42 Q${m(66)} 30 ${m(72)} 8 Q${m(92)} 38 ${m(104)} 62 Q${m(94)} 78 ${m(88)} 76 Z" fill="#241d1a" ${S(4.2)}/>
      <path d="M${m(82)} 58 Q${m(58)} 44 ${m(42)} 24 M${m(90)} 66 Q${m(70)} 54 ${m(58)} 38" fill="none" stroke="#8f846c" stroke-width="3" opacity="0.58"/>`;
  };
  const haloSpikes = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (1.04 + i * 0.076);
    const x1 = 120 + Math.cos(a) * 58, y1 = 76 + Math.sin(a) * 48;
    const x2 = 120 + Math.cos(a) * 78, y2 = 76 + Math.sin(a) * 64;
    return `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)} L${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="#64101d" stroke-width="${i % 2 ? 4 : 6}" stroke-linecap="square"/>`;
  }).join("");
  return `<g class="mon-demon-back" transform="translate(120 124) scale(${k}) translate(-120 -124)">
    <g class="mon-demon-wings" opacity="0.66" transform="translate(120 124) scale(0.88 1) translate(-120 -124)">${wing(-1)}${wing(1)}</g>
    <g opacity="0.34">${haloSpikes}</g>
    <g class="mon-demon-horns">${horn(-1)}${horn(1)}</g>
    <path d="M88 204 Q34 224 18 184 Q48 188 66 172 Q54 204 88 204 Z" fill="#12060b" ${S(4)}/>
    <path d="M20 184 L2 164 L28 166 L18 146 L42 172 Z" fill="#64101d" ${S(3.4)}/>
    <path d="M152 204 Q206 224 222 184 Q192 188 174 172 Q186 204 152 204 Z" fill="#12060b" ${S(4)} opacity="0.92"/>
    <path d="M220 184 L238 164 L212 166 L222 146 L198 172 Z" fill="#64101d" ${S(3.4)}/>
  </g>`;
}
// 悪魔由来の章ボスは、獣型ではなく「人型の魔将」として読める輪郭を優先する。
// 既存の頭部・武器・章モチーフの背後に、肩・腕・腰・脚を持つ大きな人型影を置く。
function humanoidDemonFrame(key) {
  const k = demonIntensity(key);
  const bladeKeys = new Set(["boss_asmodeus", "boss_bael", "boss_nameless_king", "enemy_leon"]);
  const blade = bladeKeys.has(key) ? `<g class="mon-demon-greatblade">
      <path d="M48 18 L66 28 L224 206 L206 224 L58 58 Z" fill="#11131a" ${S(4.2)}/>
      <path d="M62 42 L206 202" stroke="#8e2434" stroke-width="9" stroke-linecap="square"/>
      <path d="M78 62 l14 14 M104 88 l14 14 M130 114 l14 14 M156 140 l14 14 M182 166 l13 13" stroke="#c13a2e" stroke-width="4" stroke-linecap="square"/>
      <path d="M42 12 L62 30 M34 28 L58 22" stroke="#241d1a" stroke-width="9" stroke-linecap="square"/>
      <circle cx="48" cy="20" r="8" fill="#64101d" ${S(3.2)}/>
    </g>` : "";
  return `<g class="mon-demon-humanoid" transform="translate(120 124) scale(${k * 0.78} ${k}) translate(-120 -124)">
    <g class="mon-demon-ribbons">
      <path d="M96 92 Q42 70 8 34 Q44 84 62 96 Q34 96 12 82 Q48 122 88 116 Z" fill="#64101d" ${S(3.4)} opacity="0.92"/>
      <path d="M144 92 Q198 66 232 30 Q196 82 178 96 Q206 94 228 78 Q192 122 152 116 Z" fill="#7d1626" ${S(3.4)} opacity="0.92"/>
      <path d="M92 108 Q48 118 18 154 Q58 132 84 132 Q52 146 34 176 Q76 146 98 128 Z" fill="#2a1118" ${S(3.2)} opacity="0.9"/>
      <path d="M148 108 Q192 116 222 150 Q182 130 156 132 Q188 144 206 172 Q164 144 142 128 Z" fill="#3a0d18" ${S(3.2)} opacity="0.9"/>
    </g>
    <path d="M76 92 Q28 104 12 168 L42 158 L30 214 L66 188 L72 232 L96 190 L104 116 Z" fill="#101827" ${S(4)} opacity="0.98"/>
    <path d="M164 92 Q216 100 232 154 L202 150 L224 204 L186 184 L178 232 L150 190 L140 116 Z" fill="#0d1420" ${S(4)} opacity="0.98"/>
    <path d="M164 104 Q204 116 218 150 L192 146 L206 184 L176 166 L168 202 L150 158 Z" fill="#64101d" opacity="0.78"/>
    <path d="M76 104 Q42 118 28 158 L52 150 L42 190 L68 168 L74 202 L92 156 Z" fill="#2a1118" opacity="0.72"/>
    ${blade}
    <path d="M74 102 Q120 84 166 102 L180 148 L162 190 L174 234 L136 234 L123 198 L117 198 L104 234 L66 234 L78 190 L60 148 Z" fill="#0d0509" ${S(4.2)} opacity="0.96"/>
    <path d="M58 104 L86 92 L94 124 L64 140 Z M182 104 L154 92 L146 124 L176 140 Z" fill="#171a22" ${S(4)}/>
    <path d="M62 108 l-18 -18 l30 4 M178 108 l18 -18 l-30 4" fill="#241d1a" ${S(3.4)}/>
    <path d="M70 126 Q40 146 34 192 M170 126 Q200 146 206 192" fill="none" stroke="#0d0509" stroke-width="24" stroke-linecap="square"/>
    <path d="M70 126 Q44 146 38 186 M170 126 Q196 146 202 186" fill="none" stroke="#232936" stroke-width="12" stroke-linecap="square"/>
    <path d="M34 192 l-14 24 M42 196 l-3 27 M52 192 l12 22 M206 192 l14 24 M198 196 l3 27 M188 192 l-12 22" stroke="#cfc3a4" stroke-width="7" stroke-linecap="square"/>
    <path d="M82 188 L96 232 M158 188 L144 232 M120 196 V230" stroke="#64101d" stroke-width="4" opacity="0.86"/>
    <path d="M78 204 l18 8 M162 204 l-18 8 M84 220 l16 6 M156 220 l-16 6" stroke="#8d96a3" stroke-width="3.4" opacity="0.72"/>
    <path d="M66 234 l-18 6 M80 234 l-8 8 M174 234 l18 6 M160 234 l8 8" stroke="#cfc3a4" stroke-width="6" stroke-linecap="square"/>
    <path d="M62 116 Q120 94 178 116" fill="none" stroke="#8e2434" stroke-width="4" opacity="0.72"/>
  </g>`;
}

function demonFront(p, seed, key) {
  const flip = seed % 2 ? 1 : -1;
  const k = demonIntensity(key);
  const clawArm = (side) => {
    const m = (x) => 120 + side * (x - 120);
    return `<path d="M${m(72)} 124 Q${m(30)} 140 ${m(16)} 196" fill="none" stroke="#090a0e" stroke-width="14" stroke-linecap="square"/>
      <path d="M${m(72)} 124 Q${m(36)} 140 ${m(22)} 190" fill="none" stroke="#2a1118" stroke-width="7" stroke-linecap="square"/>
      <path d="M${m(16)} 196 l${-side * 12} 24 M${m(22)} 198 l${side * 2} 27 M${m(30)} 194 l${side * 15} 21" stroke="#cfc3a4" stroke-width="5" stroke-linecap="square"/>`;
  };
  return `<g class="mon-demon-front">
    ${key === "midboss" ? "" : `<g class="mon-demon-eyes">
      <path d="M98 80 L116 86 L112 92 L96 88 Z M142 80 L124 86 L128 92 L144 88 Z" fill="#050608" opacity="0.82"/>
      <path d="M101 84 L113 87 L110 90 L99 87 Z M139 84 L127 87 L130 90 L141 87 Z" fill="#c13a2e"/>
      <path d="M103 86 L111 88 M137 86 L129 88" stroke="#f0c46a" stroke-width="1.6" stroke-linecap="square"/>
    </g>`}
    <g transform="translate(120 150) scale(${k * 0.82} ${k}) translate(-120 -150)">
    ${clawArm(-1)}${clawArm(1)}
    <g class="mon-demon-humanoid-front">
      <path d="M86 196 L154 196 L166 234 L136 234 L122 206 L118 206 L104 234 L74 234 Z" fill="#12060b" ${S(3.8)} opacity="0.96"/>
      <path d="M84 202 h72 M96 202 L88 230 M144 202 L152 230 M120 206 V232" stroke="#64101d" stroke-width="3.6" opacity="0.86"/>
      <path d="M104 196 L120 218 L136 196 L128 190 H112 Z" fill="#241017" ${S(3.2)}/>
      <circle cx="120" cy="201" r="6" fill="#8e2434" stroke="#e0b46a" stroke-width="2"/>
    </g>
    <g class="mon-demon-armor-detail" opacity="0.92">
      <path d="M92 118 Q120 108 148 118 L154 150 Q120 162 86 150 Z" fill="none" stroke="#8d96a3" stroke-width="2.2" opacity="0.5"/>
      <path d="M96 132 Q120 124 144 132 M98 146 Q120 138 142 146" fill="none" stroke="#5d6b7a" stroke-width="2" opacity="0.55"/>
      <path d="M88 164 h64 l-6 14 h-52 Z" fill="#64101d" opacity="0.88"/>
      <path d="M92 171 h56" stroke="#c13a2e" stroke-width="2.4" opacity="0.8"/>
      <path d="M96 196 L90 230 M144 196 L150 230 M104 204 l-4 22 M136 204 l4 22" stroke="#8d96a3" stroke-width="2.2" opacity="0.55"/>
      <path d="M62 128 Q52 160 50 190 M178 128 Q188 160 190 190" fill="none" stroke="#9fb4c8" stroke-width="2.2" opacity="0.42"/>
      <path d="M84 112 L70 138 M156 112 L170 138" stroke="#cfc3a4" stroke-width="2.4" opacity="0.5"/>
    </g>
    <path d="M48 126 L82 112 L92 142 L58 158 Z M192 126 L158 112 L148 142 L182 158 Z" fill="#171017" ${S(4)}/>
    <path d="M58 122 l-16 -24 l28 10 M182 122 l16 -24 l-28 10 M72 116 l-8 -28 l22 16 M168 116 l8 -28 l-22 16" fill="#241d1a" ${S(3.4)}/>
    ${["boss_bael", "enemy_leon"].includes(key) ? `<g class="mon-demon-greatblade-front mon-demon-greatblade-vertical">
      <path d="M28 92 L54 92 L57 232 L42 238 L25 232 Z" fill="#11131a" ${S(4.4)}/>
      <path d="M41 104 V224" stroke="#8e2434" stroke-width="8" stroke-linecap="square"/>
      <path d="M32 126 l18 10 M32 154 l18 10 M32 182 l18 10" stroke="#c13a2e" stroke-width="4" stroke-linecap="square"/>
      <path d="M14 92 h54 M41 92 V38" stroke="#241d1a" stroke-width="11" stroke-linecap="square"/>
      <path d="M41 38 l-9 -22 l9 -12 l9 12 Z" fill="#171a22" ${S(3.4)}/>
      <circle cx="41" cy="104" r="8" fill="#64101d" stroke="#e0b46a" stroke-width="2.2"/>
    </g>` : ["boss_asmodeus", "boss_nameless_king"].includes(key) ? `<g class="mon-demon-greatblade-front">
      <path d="M82 50 L106 62 L238 202 L218 226 L92 86 Z" fill="#11131a" ${S(4.4)}/>
      <path d="M94 78 L214 202" stroke="#8e2434" stroke-width="11" stroke-linecap="square"/>
      <path d="M112 96 l15 15 M138 122 l15 15 M164 148 l15 15 M188 172 l13 13" stroke="#c13a2e" stroke-width="4.4" stroke-linecap="square"/>
      <path d="M94 78 L214 202" stroke="#f0c46a" stroke-width="1.8" opacity="0.55"/>
      <path d="M62 38 L88 62 M56 58 L86 46" stroke="#241d1a" stroke-width="10" stroke-linecap="square"/>
      <circle cx="68" cy="44" r="9" fill="#64101d" ${S(3.4)}/>
    </g>` : ""}
    <g class="mon-demon-core">
      <circle cx="120" cy="154" r="14" fill="none" stroke="#8e2434" stroke-width="4" opacity="0.92"/>
      <polygon points="120,168 106,142 134,142" fill="none" stroke="#c13a2e" stroke-width="4" opacity="0.92"/>
      <circle cx="120" cy="154" r="5.5" fill="#64101d" stroke="#e0b46a" stroke-width="2.4"/>
      <path d="M120 136 V118 M100 148 L80 134 M140 148 L160 134 M106 176 L90 194 M134 176 L150 194" stroke="#8e2434" stroke-width="4" opacity="0.86"/>
    </g>
    <path d="M28 226 Q18 190 38 164 Q42 192 58 202 Q38 210 44 230 Z M212 226 Q222 190 202 164 Q198 192 182 202 Q202 210 196 230 Z" fill="#64101d" opacity="0.55"/>
    <path d="M42 218 Q38 196 50 182 Q52 202 62 210 Q48 214 50 228 Z M198 218 Q202 196 190 182 Q188 202 178 210 Q192 214 190 228 Z" fill="#9e4a24" opacity="0.5"/>
    <g opacity="0.55">${bloodDrips([[120 - flip * 38, 132, 52], [120 + flip * 42, 128, 44]], 1.22)}</g>
    </g>
  </g>`;
}
function demonAura(color) {
  const cx = 120, cy = 118, r = 108;
  const pts = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + i * ((Math.PI * 4) / 5);
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
  const flames = Array.from({ length: 18 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 18;
    const x1 = cx + Math.cos(a) * 104, y1 = cy + Math.sin(a) * 104;
    const x2 = cx + Math.cos(a + 0.08) * (i % 2 ? 118 : 126), y2 = cy + Math.sin(a + 0.08) * (i % 2 ? 118 : 126);
    const x3 = cx + Math.cos(a + 0.17) * 104, y3 = cy + Math.sin(a + 0.17) * 104;
    return `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)} L${x2.toFixed(0)} ${y2.toFixed(0)} L${x3.toFixed(0)} ${y3.toFixed(0)} Z" fill="#64101d" opacity="${i % 2 ? 0.3 : 0.5}"/>`;
  }).join("");
  return `<g class="mon-demon-aura" opacity="0.34">${flames}
    <circle cx="${cx}" cy="${cy}" r="109" fill="none" stroke="#64101d" stroke-width="5" opacity="0.58"/>
    <polygon points="${pts}" fill="none" stroke="${color}" stroke-width="3.4" opacity="0.58"/>
    <polygon points="${pts}" fill="none" stroke="#c13a2e" stroke-width="1.6" opacity="0.66"/>
  </g>`;
}

function bossSpecificHorror(key) {
  const details = {
    boss_halphas: `${stitches(88, 176, 62, 18)}${chain(48, 150, 24, 216, "#6f6250")}<path d="M166 104 l34 18 M170 132 l30 8" stroke="#64101d" stroke-width="7"/>`,
    boss_forneus: `${extraEye(74, 142, 12, "#71803a", -16)}${extraEye(166, 166, 10, "#8e2434", 18)}${stitches(120, 196, 66, -8)}`,
    boss_buer: `${bloodDrips([[86, 126, 54], [154, 120, 44]], 1.2)}${stitches(120, 176, 70, 11, "#9aa578")}`,
    boss_gaap: `${exposedRibs(76, 148, 1, 1)}${bloodDrips([[96, 126, 48], [142, 122, 58]], 1.25)}`,
    boss_gremory: `${cracks(["M76 132 l28 24 l-18 28 l24 24", "M164 128 l-24 30 l20 26"], "#8e2434", 0.9)}${chain(54, 142, 30, 214, "#6f6250")}`,
    boss_andras: `${extraEye(72, 158, 11, "#71803a", -14)}${bloodDrips([[102, 126, 52], [140, 122, 40]], 1.15)}${stitches(124, 198, 62, -10)}`,
    boss_asmodeus: `${stitches(92, 178, 72, 16)}${chain(58, 140, 28, 218, "#6f6250")}${bloodDrips([[104, 104, 46], [138, 102, 38]], 1.1)}`,
    boss_belial: `${extraEye(76, 158, 12, "#8e2434", -18)}${extraEye(164, 146, 10, "#71803a", 14)}${stitches(120, 202, 76, -7)}`,
    boss_bael: `${exposedRibs(76, 142, 1, 1.02)}${bloodDrips([[92, 124, 62], [148, 120, 54]], 1.3)}`,
    boss_nameless_king: `
      <path d="M120 54 L104 96 L130 122 L106 164 L128 214" fill="none" stroke="#050608" stroke-width="8"/>
      <path d="M120 54 L104 96 L130 122 L106 164 L128 214" fill="none" stroke="#8e2434" stroke-width="2.6"/>
      ${extraEye(66, 132, 13, "#8e2434", -20)}${extraEye(174, 118, 11, "#d8d2c2", 18)}${extraEye(120, 206, 12, "#8e2434", 4)}
      <path d="M104 116 q16 30 32 0 q-4 38 -16 52 q-12 -14 -16 -52 Z" fill="#1c050b" ${S(3.6)}/>
      <path d="M110 124 l5 24 l7 -20 l6 26 l6 -22" fill="none" stroke="#cfc3a4" stroke-width="4"/>
      ${stitches(82, 184, 64, 22)}${stitches(158, 178, 58, -18)}
      ${bloodDrips([[88, 96, 70], [152, 92, 58], [120, 164, 44]], 1.3)}`,
    enemy_leon: `
      ${stitches(120, 92, 76, 24)}${stitches(88, 176, 66, -18)}${stitches(154, 190, 58, 14)}
      ${exposedRibs(76, 140, 1, 0.96)}
      <circle cx="62" cy="148" r="13" fill="#c9bb98" ${S(3.6)}/><circle cx="178" cy="148" r="13" fill="#c9bb98" ${S(3.6)}/>
      <path d="M62 148 L34 196 M178 148 L206 196" stroke="#c9bb98" stroke-width="8" stroke-linecap="square"/>
      ${bloodDrips([[102, 104, 58], [140, 102, 42]], 1.15)}`,
  };
  return `<g class="mon-boss-specific">${details[key] || ""}</g>`;
}
function dummyHorror(key) {
  if (key === "dummy_armored") return `<g class="mon-dummy-horror">${stitches(120, 188, 72, -8, "#8d96a3")}${bloodDrips([[86, 148, 38], [154, 142, 30]], 0.9)}<path d="M58 128 l28 18 M182 116 l-28 20" stroke="#050608" stroke-width="6" opacity="0.65"/></g>`;
  if (key === "dummy_parry_bot") return `<g class="mon-dummy-horror">${stitches(88, 178, 58, 16, "#8d96a3")}${bloodDrips([[104, 108, 42]], 0.95)}<path d="M150 58 l18 24 l-14 18" fill="none" stroke="#050608" stroke-width="5" opacity="0.7"/></g>`;
  return `<g class="mon-dummy-horror">${stitches(120, 168, 64, -10, "#b8ab8d")}${bloodDrips([[92, 108, 44], [148, 102, 34]], 0.95)}<path d="M64 64 l24 18 M176 58 l-22 20" stroke="#3a2817" stroke-width="6" opacity="0.75"/></g>`;
}

// ---- 雑魚素体20種 -----------------------------------------------------------
// 各素体は { body, weapon, eyes } を返す。頭身を上げた鋭角シルエット＋質感描き込み。
const FORMS = {
  // 粘液の魔物: 半透明の膜・浮かぶ骨と核・垂れる粘液
  slime: (p, v) => ({
    body: `
      <path d="M46 210 Q36 146 62 108 Q76 66 108 52 Q124 30 142 50 Q176 62 186 106 Q208 148 196 210 Q158 224 120 224 Q80 224 46 210 Z" fill="${p.gB}" ${S(4.2)} opacity="0.96"/>
      <path d="M62 108 Q76 66 108 52 Q92 96 94 140 Q74 132 62 108 Z" fill="${p.light}" opacity="0.5"/>
      ${shadePath("M46 210 Q36 146 62 108 Q58 170 78 216 Q58 218 46 210 Z", p, 0.42)}
      <path d="M84 150 q14 -10 26 2 M84 150 l-8 12 M110 152 l8 10" fill="none" stroke="#e8e0c8" stroke-width="6" stroke-linecap="round" opacity="0.85"/>
      <circle cx="150" cy="176" r="13" fill="none" stroke="#e8e0c8" stroke-width="5" opacity="0.8"/>
      <circle cx="120" cy="182" r="19" fill="${p.gA}" ${S(3.4)}/>
      <circle cx="120" cy="182" r="8" fill="${p.accent2}"/><circle cx="114" cy="175" r="3" fill="#d8d2c2"/>
      <path d="M58 196 q-4 18 6 24 q8 -8 4 -24 Z M176 190 q12 12 6 26 q-12 -6 -12 -22 Z" fill="${p.base}" ${S(3)} opacity="0.9"/>
      <circle cx="70" cy="140" r="6" fill="${p.light}" opacity="0.55"/><circle cx="172" cy="128" r="5" fill="${p.light}" opacity="0.45"/>
      <circle cx="92" cy="120" r="4" fill="${p.light}" opacity="0.5"/>
      ${rim("M66 100 Q84 62 112 52", "#d8d2c2", 3.4, 0.6)}
      ${maw(120, 140, 27, 12)}`,
    weapon: v % 2 ? `<path d="M192 118 q26 -12 24 10 q-2 18 -24 14 q-10 -12 0 -24 Z" fill="${p.gA}" ${S(3.2)}/>` : "",
    eyes: eyesReal(120, 112, 27, 11, p.accent),
  }),
  // 小鬼: 猫背・長い耳・筋張った腕・粗末な革鎧
  goblin: (p, v) => ({
    body: `
      <path d="M86 74 L34 38 L52 96 Q68 90 86 92 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M154 74 L206 38 L188 96 Q172 90 154 92 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M78 78 L50 56 L60 90 Z" fill="${p.accent}" opacity="0.75"/>
      <path d="M162 78 L190 56 L180 90 Z" fill="${p.accent}" opacity="0.75"/>
      <path d="M64 150 Q44 176 52 208 L70 212 Q72 182 84 164 Z" fill="${p.gB}" ${S(3.8)}/>
      <path d="M176 150 Q196 176 188 208 L170 212 Q168 182 156 164 Z" fill="${p.gB}" ${S(3.8)}/>
      <path d="M52 206 l-8 14 M62 210 l-4 14 M188 206 l8 14 M178 210 l4 14" stroke="#e8e0c8" stroke-width="5" stroke-linecap="round"/>
      <path d="M84 140 L156 140 L166 220 L74 220 Z" fill="${p.gD}" ${S(4.2)}/>
      <path d="M84 140 L156 140 L160 176 L80 176 Z" fill="#5a3d24" ${S(3.4)}/>
      <path d="M92 146 l56 24 M148 146 l-56 24" stroke="#3a2817" stroke-width="5"/>
      <circle cx="120" cy="158" r="9" fill="${p.gA}" ${S(3)}/>
      ${rivets([[90, 146], [150, 146], [88, 170], [152, 170]], "#2c1e10")}
      <path d="M86 84 Q88 44 120 40 Q152 44 154 84 Q156 118 140 136 Q120 148 100 136 Q84 118 86 84 Z" fill="${p.gB}" ${S(4.2)}/>
      ${shadePath("M86 84 Q88 44 108 41 Q96 84 102 134 Q86 116 86 84 Z", p, 0.4)}
      <path d="M96 48 l8 -20 l8 18 l8 -22 l8 20 l8 -16 l6 20 Q120 40 96 48 Z" fill="${p.dark}" ${S(3)}/>
      <path d="M120 104 q-6 14 2 20 q8 2 10 -6" fill="none" stroke="${p.dark}" stroke-width="4" stroke-linecap="round"/>
      ${scratches(132, 62, "#a7abb0", 0.4)}
      ${rim("M92 62 Q104 44 122 42", "#d8d2c2", 3, 0.5)}
      ${maw(120, 124, 24, 11)}`,
    weapon: `<g class="mon-weapon"><path d="M186 218 L202 122" stroke="#5a3d24" stroke-width="10" stroke-linecap="round"/>
      <path d="M186 218 L202 122" stroke="#7a5636" stroke-width="4" stroke-linecap="round"/>
      <path d="M202 122 Q196 84 218 72 Q238 92 228 122 Q216 140 202 122 Z" fill="${p.gD}" ${S(4)}/>
      ${rivets([[210, 92], [222, 108], [206, 116]], "#8d96a3")}</g>`,
    eyes: eyesReal(120, 92, 21, 10, p.accent2),
  }),
  // 骸骨騎士: 細長い頭蓋骨・肋骨・朽ちた鎧とボロマント
  skeleton: (p, v) => ({
    body: `${cape(p, p.gD, 116)}
      <path d="M92 150 L148 150 L154 220 L86 220 Z" fill="#2c3040" ${S(4)}/>
      <path d="M94 162 q26 -12 52 0 M94 180 q26 -12 52 0 M96 198 q24 -11 48 0" fill="none" stroke="#e6dcc2" stroke-width="7" stroke-linecap="round"/>
      <path d="M120 150 v64" stroke="#cbbd97" stroke-width="6"/>
      <path d="M86 60 Q88 26 120 24 Q152 26 154 60 L150 104 Q146 128 132 136 L108 136 Q94 128 90 104 Z" fill="#ece2c8" ${S(4.2)}/>
      <path d="M90 104 Q94 128 108 136 L104 92 Q92 92 90 104 Z" fill="#c9b992" opacity="0.8"/>
      <path d="M98 132 h44 l-4 22 h-36 Z" fill="#ddd0ac" ${S(3.6)}/>
      <path d="M106 134 v16 M116 134 v18 M126 134 v18 M136 134 v16" stroke="${O}" stroke-width="3.2"/>
      <path d="M120 96 l-7 16 h14 Z" fill="${O}"/>
      ${cracks(["M96 44 l12 14 l-8 12", "M142 38 l-8 16 l10 10"], "#8a7a54", 0.7)}
      <path d="M84 150 L58 196 M156 150 L182 196" stroke="#e6dcc2" stroke-width="11" stroke-linecap="round"/>
      ${rim("M92 52 Q100 30 122 27", "#d8d2c2", 3, 0.65)}`,
    weapon: `<g class="mon-weapon"><path d="M196 220 L208 96 L222 80 L220 136 L208 220 Z" fill="${p.gM}" ${S(3.4)}/>
      <path d="M212 104 q4 50 0 96" fill="none" stroke="${p.dark}" stroke-width="3" opacity="0.6"/>
      ${scratches(204, 130, "#d8d2c2", 0.45)}
      <rect x="190" y="152" width="34" height="9" rx="4" fill="${p.gA}" ${S(3)}/></g>
      <path d="M24 140 h52 v50 q-26 30 -52 0 Z" fill="${p.gM}" ${S(4)}/>
      <path d="M24 140 h52 v50 q-26 30 -52 0 Z" fill="${p.dark}" opacity="0.25"/>
      <path d="M50 148 v58 M32 164 h36" stroke="${p.accent}" stroke-width="7"/>
      ${rivets([[32, 148], [68, 148], [50, 196]], "#39415a")}${scratches(34, 158, "#d8d2c2", 0.4)}`,
    eyes: `<g class="mon-eyes"><ellipse cx="102" cy="82" rx="13" ry="16" fill="${O}"/><ellipse cx="138" cy="82" rx="13" ry="16" fill="${O}"/>
      <circle cx="102" cy="84" r="5" fill="${p.accent}"/><circle cx="138" cy="84" r="5" fill="${p.accent}"/>
      <circle cx="100" cy="81" r="1.8" fill="#fff"/><circle cx="136" cy="81" r="1.8" fill="#fff"/></g>`,
  }),
  // 魔獣: 筋肉質の四足・鬣・剥き出しの牙
  beast: (p, v) => ({
    body: `
      <path d="M188 138 Q232 118 228 76 Q248 128 212 170 Q198 158 188 138 Z" fill="${p.gD}" ${S(4)}/>
      ${furTufts(222, 92, 12, 5, p.dark, 18, Math.PI * 1.1, Math.PI * 1.9)}
      <path d="M70 206 L62 152 M104 210 L102 162 M158 210 L164 160 M186 204 L196 150" stroke="${p.dark}" stroke-width="16" stroke-linecap="round"/>
      <path d="M70 206 L62 152 M158 210 L164 160" stroke="${p.base}" stroke-width="9" stroke-linecap="round"/>
      <path d="M44 140 Q52 104 104 98 L168 104 Q202 112 200 146 Q198 182 158 190 L84 190 Q46 182 44 140 Z" fill="${p.gB}" ${S(4.4)}/>
      ${shadePath("M48 162 Q84 188 150 188 Q84 196 52 178 Z", p, 0.42)}
      ${furTufts(122, 112, 58, 9, p.dark, 15, Math.PI * 1.12, Math.PI * 1.88)}
      ${scales(140, 128, 4, 3, 22, p.dark, 0.28)}
      <path d="M64 108 L46 58 L88 88 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M102 96 L104 44 L132 84 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M66 96 L56 68 L80 88 Z" fill="${p.accent}" opacity="0.8"/>
      <path d="M110 84 L112 58 L124 80 Z" fill="${p.accent}" opacity="0.8"/>
      <path d="M38 116 Q44 84 82 80 Q116 84 118 114 Q116 144 88 154 L58 152 Q38 142 38 116 Z" fill="${p.gB}" ${S(4.4)}/>
      <path d="M34 130 Q26 156 50 164 Q80 168 88 146 Q60 128 34 130 Z" fill="${p.light}" ${S(3.8)}/>
      <ellipse cx="42" cy="138" rx="9" ry="7" fill="${O}"/>
      <path d="M46 154 l6 18 l8 -15 M70 158 l5 15 l8 -13" fill="#cfc3a4" ${S(2.4)}/>
      ${furTufts(84, 96, 34, 6, p.dark, 18, Math.PI * 1.15, Math.PI * 1.85)}
      ${rim("M56 132 Q50 106 78 92", "#d8d2c2", 3, 0.45)}`,
    weapon: `<path d="M56 216 l-14 10 M72 218 l-10 10 M188 214 l14 10 M172 216 l10 10" stroke="#e8e0c8" stroke-width="6" stroke-linecap="round"/>`,
    eyes: eyesReal(80, 108, 20, 9.5, p.accent),
  }),
  // 翼魔: 大きな膜翼・細い体躯・鉤爪
  bat: (p, v) => ({
    body: `
      ${membraneWing(p, -1, p.gD)}${membraneWing(p, 1, p.gD)}
      <path d="M96 176 Q88 204 76 220 M144 176 Q152 204 164 220" stroke="${p.dark}" stroke-width="11" stroke-linecap="round"/>
      <path d="M76 220 l-12 8 M76 220 l-2 12 M164 220 l12 8 M164 220 l2 12" stroke="#e8e0c8" stroke-width="5" stroke-linecap="round"/>
      <path d="M120 224 Q104 196 108 168 L132 168 Q136 196 120 224 Z" fill="${p.gD}" ${S(3.6)}/>
      <path d="M92 108 Q92 78 120 76 Q148 78 148 108 L144 172 Q120 184 96 172 Z" fill="${p.gB}" ${S(4.2)}/>
      ${shadePath("M92 108 Q92 78 108 77 Q100 124 104 176 Q94 150 92 108 Z", p, 0.42)}
      <path d="M104 128 q16 -8 32 0 M106 146 q14 -7 28 0" fill="none" stroke="${p.dark}" stroke-width="4" opacity="0.55" stroke-linecap="round"/>
      <path d="M96 84 L82 30 L114 66 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M144 84 L158 30 L126 66 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M98 72 L90 44 L108 64 Z" fill="${p.accent}" opacity="0.85"/>
      <path d="M142 72 L150 44 L132 64 Z" fill="${p.accent}" opacity="0.85"/>
      <path d="M94 88 Q96 58 120 56 Q144 58 146 88 Q144 112 128 120 L112 120 Q96 112 94 88 Z" fill="${p.gB}" ${S(4.2)}/>
      <path d="M108 108 q12 8 24 0 l-4 12 h-16 Z" fill="${p.light}" opacity="0.85"/>
      ${rim("M98 76 Q106 58 122 57", "#d8d2c2", 3, 0.5)}
      ${maw(120, 116, 18, 9)}`,
    weapon: `<path d="M84 132 Q58 140 48 164 M156 132 Q182 140 192 164" fill="none" stroke="${p.dark}" stroke-width="9" stroke-linecap="round"/>
      <path d="M48 164 l-10 12 M54 168 l-4 14 M192 164 l10 12 M186 168 l4 14" stroke="#e8e0c8" stroke-width="5" stroke-linecap="round"/>`,
    eyes: eyesReal(120, 92, 17, 9.5, "#8e2434"),
  }),
  // 魔導書: 革装丁・黄ばんだ頁・鎖と鬼火
  grimoire: (p, v) => ({
    body: `
      <path d="M48 84 Q84 62 120 82 L120 208 Q84 190 48 208 Z" fill="${p.gD}" ${S(4.4)}/>
      <path d="M192 84 Q156 62 120 82 L120 208 Q156 190 192 208 Z" fill="${p.gB}" ${S(4.4)}/>
      <path d="M58 92 Q88 74 112 88 L112 196 Q88 182 58 196 Z" fill="#e9dcbc"/>
      <path d="M182 92 Q152 74 128 88 L128 196 Q152 182 182 196 Z" fill="#dfd0a8"/>
      <path d="M64 104 Q88 90 108 100 M64 122 Q88 108 108 118 M64 140 Q84 128 104 136 M132 100 Q152 90 176 104 M132 118 Q152 108 176 122 M136 136 Q156 128 176 140" fill="none" stroke="#8a7a54" stroke-width="3.4" opacity="0.75"/>
      <path d="M48 84 Q84 62 120 82 Q156 62 192 84 L192 64 Q156 42 120 60 Q84 42 48 64 Z" fill="${p.gA}" ${S(4)}/>
      <path d="M120 60 V82" stroke="${O}" stroke-width="4"/>
      ${rivets([[58, 70], [182, 70]], "#39415a")}
      <circle cx="120" cy="148" r="25" fill="#f4ecd8" ${S(4)}/>
      <circle cx="120" cy="148" r="14" fill="${p.gA}"/><circle cx="120" cy="148" r="6" fill="${O}"/>
      <circle cx="114" cy="141" r="3.4" fill="#d8d2c2"/>
      <path d="M96 128 Q120 116 144 128 M98 170 Q120 182 142 170" fill="none" stroke="#8a7a54" stroke-width="3.4"/>
      ${chain(52, 200, 30, 228)}${chain(188, 200, 210, 228)}
      ${cracks(["M66 160 l14 10 l-8 12", "M168 158 l-12 12 l10 10"], "#8a7a54", 0.6)}
      ${maw(120, 186, 19, 9)}`,
    weapon: `<g class="mon-weapon"><path d="M34 92 Q22 66 40 52 Q54 70 44 92 Q38 104 34 92 Z" fill="${p.gA}" ${S(3)}/>
      <path d="M206 80 Q196 56 212 44 Q224 60 216 80 Q210 90 206 80 Z" fill="${p.gA}" ${S(3)}/>
      <circle cx="39" cy="76" r="4" fill="#d8d2c2" opacity="0.85"/><circle cx="211" cy="64" r="3.4" fill="#d8d2c2" opacity="0.85"/></g>`,
    eyes: `<g class="mon-eyes"><path d="M90 116 L112 128 M150 116 L128 128" stroke="${O}" stroke-width="5.5" stroke-linecap="round"/></g>`,
  }),
  // 毒蟲: 甲殻の節・鋏・毒斑点・複眼
  insect: (p, v) => ({
    body: `
      <path d="M74 146 L28 184 M80 172 L42 216 M166 146 L212 184 M160 172 L198 216" stroke="${p.dark}" stroke-width="11" stroke-linecap="round"/>
      <path d="M74 146 L28 184 M166 146 L212 184" stroke="${p.base}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="120" cy="156" rx="62" ry="60" fill="${p.gB}" ${S(4.4)}/>
      <path d="M120 98 Q104 156 120 214 Q136 156 120 98 Z" fill="${p.dark}" opacity="0.5"/>
      <path d="M64 128 Q120 108 176 128 M60 158 Q120 138 180 158 M68 188 Q120 170 172 188" fill="none" stroke="${p.dark}" stroke-width="4.4" opacity="0.55"/>
      ${scales(120, 122, 5, 4, 24, p.light, 0.22)}
      <circle cx="88" cy="140" r="10" fill="${p.gA}"/><circle cx="154" cy="134" r="8" fill="${p.accent2}"/>
      <circle cx="148" cy="178" r="11" fill="${p.gA}"/><circle cx="90" cy="188" r="7" fill="${p.accent2}"/>
      <path d="M98 92 Q80 48 46 38 M142 92 Q160 48 194 38" fill="none" stroke="${p.dark}" stroke-width="7" stroke-linecap="round"/>
      <path d="M46 38 l-12 -8 M194 38 l12 -8" stroke="${p.accent2}" stroke-width="6" stroke-linecap="round"/>
      <path d="M88 108 Q88 76 120 74 Q152 76 152 108 Q150 132 132 140 L108 140 Q90 132 88 108 Z" fill="${p.gB}" ${S(4.2)}/>
      <path d="M96 84 Q120 72 144 84" fill="none" stroke="${p.light}" stroke-width="5" opacity="0.6" stroke-linecap="round"/>
      ${rim("M70 122 Q84 104 108 100", "#d8d2c2", 3, 0.45)}
      ${maw(120, 128, 19, 10)}`,
    weapon: `<path d="M62 122 Q20 116 12 76 Q44 72 60 98 Q74 74 90 92 Q68 106 74 134 Z" fill="${p.gD}" ${S(4)}/>
      <path d="M178 122 Q220 116 228 76 Q196 72 180 98 Q166 74 150 92 Q172 106 166 134 Z" fill="${p.gD}" ${S(4)}/>
      <path d="M30 92 q14 2 24 12 M210 92 q-14 2 -24 12" fill="none" stroke="${p.light}" stroke-width="3.4" opacity="0.6"/>`,
    eyes: eyesReal(120, 104, 18, 10, p.accent),
  }),
  // ゴーレム: 岩塊の巨躯・ひびから漏れる魔力・苔と汚れ
  golem: (p, v) => ({
    body: `
      <path d="M52 104 L14 178 L44 198 L68 130 Z" fill="${p.gD}" ${S(4.4)}/>
      <path d="M188 104 L226 178 L196 198 L172 130 Z" fill="${p.gD}" ${S(4.4)}/>
      <path d="M20 186 q14 -12 30 -2 q6 16 -8 26 q-18 4 -24 -10 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M220 186 q-14 -12 -30 -2 q-6 16 8 26 q18 4 24 -10 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M62 86 L178 86 L194 220 L46 220 Z" fill="${p.gB}" ${S(4.6)}/>
      ${shadePath("M62 86 L98 86 L90 220 L46 220 Z", p, 0.42)}
      <path d="M62 86 L178 86 L184 124 L56 124 Z" fill="${p.light}" opacity="0.5"/>
      <path d="M56 124 h128 M52 168 h136" stroke="${p.dark}" stroke-width="4.4" opacity="0.6"/>
      ${cracks(["M84 138 l20 16 l-12 20 l16 14", "M162 130 l-18 22 l16 18", "M120 196 l-10 16 l14 8"], p.accent, 0.85)}
      <circle cx="120" cy="162" r="20" fill="${p.gA}" ${S(4)}/>
      <circle cx="120" cy="162" r="9" fill="#d8d2c2"/><circle cx="113" cy="155" r="3.4" fill="#d8d2c2"/>
      <path d="M76 86 L64 46 L100 64 L118 32 L138 64 L174 44 L166 86 Z" fill="${p.gD}" ${S(4)}/>
      <path d="M88 58 q10 -8 20 -2 M132 54 q12 -6 22 2" fill="none" stroke="#5a7a3d" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
      <rect x="84" y="202" width="72" height="18" fill="${p.gD}" ${S(3.4)}/>
      ${rivets([[94, 211], [120, 211], [146, 211]], "#8d96a3")}
      ${rim("M66 92 L172 92", "#d8d2c2", 3, 0.45)}`,
    weapon: `<path d="M40 82 L66 66 L78 92 L52 108 Z" fill="${p.gM}" ${S(3.6)}/>
      <path d="M200 82 L174 66 L162 92 L188 108 Z" fill="${p.gM}" ${S(3.6)}/>
      ${rivets([[56, 86], [184, 86]], "#39415a")}`,
    eyes: eyesGlow(120, 104, 23, p.accent2, 16),
  }),
  // 精霊: 炎の舌・核・仮面のような顔
  elemental: (p, v) => ({
    body: `
      <path d="M120 18 Q138 58 168 82 Q196 118 186 162 Q176 206 140 220 Q120 228 100 220 Q64 206 54 162 Q44 118 72 82 Q102 58 120 18 Z" fill="${p.gB}" ${S(4.4)}/>
      <path d="M120 52 Q134 84 156 104 Q174 136 164 170 Q154 200 128 208 Q112 212 98 202 Q72 186 72 148 Q72 116 92 96 Q110 78 120 52 Z" fill="${p.gA}" opacity="0.88"/>
      <path d="M120 96 Q132 120 144 136 Q150 164 136 184 Q120 196 104 184 Q90 164 96 136 Q108 120 120 96 Z" fill="${p.accent2}"/>
      <path d="M64 128 Q28 118 18 84 Q44 90 62 106 Q54 88 66 76 Q72 102 76 118 Z" fill="${p.gB}" ${S(3.8)}/>
      <path d="M176 128 Q212 118 222 84 Q196 90 178 106 Q186 88 174 76 Q168 102 164 118 Z" fill="${p.gB}" ${S(3.8)}/>
      <path d="M92 108 Q120 94 148 108 L142 134 Q120 124 98 134 Z" fill="#1d212e" opacity="0.88"/>
      ${cracks(["M84 168 l14 12 l-8 14", "M158 162 l-12 14 l10 12"], "#d8d2c2", 0.35)}
      ${rim("M84 84 Q102 56 118 34", "#d8d2c2", 3.2, 0.55)}
      ${maw(120, 156, 19, 10)}`,
    weapon: `<path d="M38 60 Q30 40 44 30 Q52 46 46 62 Z M204 48 Q198 28 212 20 Q218 36 212 50 Z M216 146 Q228 130 222 114 Q208 126 210 144 Z" fill="${p.gA}" ${S(2.8)}/>`,
    eyes: eyesGlow(120, 118, 20, p.accent2, 14),
  }),
  // 小竜→翼竜: 長い首と吻・後方へ反る角・鱗と膜翼
  dragon: (p, v) => ({
    body: `
      ${membraneWing(p, -1, p.gD)}${membraneWing(p, 1, p.gD)}
      <path d="M168 198 Q222 206 228 160 Q244 212 188 224 Q172 214 168 198 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M216 178 l14 -6 l-4 14 M202 196 l14 -2 l-8 12" fill="${p.dark}" ${S(3)}/>
      <path d="M84 220 L92 176 M156 220 L148 176" stroke="${p.dark}" stroke-width="15" stroke-linecap="round"/>
      <path d="M78 222 l-12 8 M88 224 l-4 10 M162 222 l12 8 M152 224 l4 10" stroke="#e8e0c8" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M82 150 Q82 118 120 114 Q158 118 158 150 L152 206 Q120 220 88 206 Z" fill="${p.gB}" ${S(4.4)}/>
      <path d="M100 142 Q120 132 140 142 L136 202 Q120 210 104 202 Z" fill="${p.accent2}" opacity="0.95"/>
      <path d="M102 158 h36 M104 176 h32 M108 192 h24" stroke="${p.dark}" stroke-width="4" opacity="0.55" stroke-linecap="round"/>
      ${scales(120, 122, 4, 2, 20, p.dark, 0.3)}
      <path d="M104 122 Q100 92 112 72 L128 72 Q140 92 136 122 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M92 76 Q94 44 120 40 Q146 44 148 76 Q146 98 132 106 L108 106 Q94 98 92 76 Z" fill="${p.gB}" ${S(4.2)}/>
      ${hornPair(120, 52, 30, 46, "#e8e0c8")}
      <path d="M102 96 Q120 86 138 96 L134 112 Q120 104 106 112 Z" fill="${p.light}" ${S(3.2)}/>
      <circle cx="110" cy="98" r="3.6" fill="${O}"/><circle cx="130" cy="98" r="3.6" fill="${O}"/>
      ${rim("M98 62 Q108 44 124 42", "#d8d2c2", 3, 0.5)}
      ${maw(120, 108, 20, 9)}`,
    weapon: `<path d="M228 156 Q248 136 240 108 Q256 140 238 166 Q228 168 228 156 Z" fill="${p.gA}" ${S(3.4)}/>
      <path d="M238 140 Q246 128 242 116" fill="none" stroke="#d8d2c2" stroke-width="3" opacity="0.7" stroke-linecap="round"/>`,
    eyes: eyesReal(120, 80, 20, 10, p.accent),
  }),
  // 偵察機: 装甲殻・単眼レンズ・ケーブルと警告灯
  drone: (p, v) => ({
    body: `
      <path d="M64 92 L16 58 M176 92 L224 58" stroke="${p.dark}" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="22" cy="52" rx="28" ry="8" fill="${p.gM}" ${S(3.4)}/>
      <ellipse cx="218" cy="52" rx="28" ry="8" fill="${p.gM}" ${S(3.4)}/>
      <path d="M64 92 Q40 130 52 168 M176 92 Q200 130 188 168" fill="none" stroke="${O}" stroke-width="5" opacity="0.7"/>
      <path d="M62 96 Q66 62 120 58 Q174 62 178 96 L172 168 Q120 192 68 168 Z" fill="${p.gM}" ${S(4.4)}/>
      ${shadePath("M62 96 Q66 62 96 59 Q84 116 90 178 Q68 150 62 96 Z", p, 0.4)}
      <path d="M64 104 Q120 82 176 104 L172 128 Q120 108 68 128 Z" fill="${p.gD}"/>
      <path d="M74 160 h92" stroke="${p.dark}" stroke-width="4.4" opacity="0.6"/>
      ${rivets([[78, 86], [162, 86], [76, 152], [164, 152]], "#39415a")}
      ${scratches(140, 132, "#d8d2c2", 0.4)}
      <circle cx="120" cy="134" r="31" fill="#10121a" ${S(4.2)}/>
      <circle cx="120" cy="134" r="21" fill="${p.gA}"/>
      <circle cx="120" cy="134" r="10" fill="#10121a"/>
      <circle cx="111" cy="125" r="4.6" fill="#d8d2c2"/>
      <path d="M120 58 V30" stroke="${p.dark}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="120" cy="24" r="9" fill="${p.gA}" ${S(3.4)}/>
      <path d="M88 182 l-14 34 M152 182 l14 34" stroke="${p.dark}" stroke-width="10" stroke-linecap="round"/>
      <path d="M74 216 h-12 M166 216 h12" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/>
      ${rim("M76 80 Q96 62 124 61", "#d8d2c2", 3.2, 0.6)}`,
    weapon: `<g class="mon-weapon"><path d="M178 154 h40 l8 18 h-48 Z" fill="${p.gD}" ${S(3.6)}/>
      <circle cx="224" cy="163" r="7" fill="${p.accent}"/>${rivets([[190, 162]], "#8d96a3")}</g>`,
    eyes: `<g class="mon-eyes"><path d="M82 94 L106 106 M158 94 L134 106" stroke="${p.accent2}" stroke-width="6" stroke-linecap="round"/></g>`,
  }),
  // 砲台: 装甲ドーム・履帯・排熱と汚れ
  turret: (p, v) => ({
    body: `
      <path d="M46 220 L64 160 H176 L194 220 Z" fill="${p.gD}" ${S(4.4)}/>
      <rect x="52" y="196" width="136" height="24" rx="12" fill="#171a24" ${S(3.6)}/>
      ${[72, 96, 120, 144, 168].map((x) => `<circle cx="${x}" cy="208" r="8" fill="${p.dark}"/><circle cx="${x}" cy="208" r="3.4" fill="${p.light}"/>`).join("")}
      <path d="M56 162 Q54 92 120 86 Q186 92 184 162 Z" fill="${p.gM}" ${S(4.4)}/>
      ${shadePath("M56 162 Q54 108 88 92 Q74 128 82 162 Z", p, 0.42)}
      <path d="M56 134 h128" stroke="${p.accent}" stroke-width="8" opacity="0.9"/>
      <path d="M70 112 h34 M70 122 h26" stroke="${p.dark}" stroke-width="5" opacity="0.65" stroke-linecap="round"/>
      ${rivets([[72, 150], [168, 150], [84, 98], [156, 98]], "#39415a")}
      ${scratches(138, 116, "#d8d2c2", 0.4)}
      <path d="M92 88 L82 48 h40 L112 88 Z" fill="${p.gD}" ${S(4)}/>
      <path d="M90 62 h24" stroke="${p.accent2}" stroke-width="5" stroke-linecap="round"/>
      ${rim("M72 108 Q88 90 116 88", "#d8d2c2", 3.2, 0.55)}
      ${maw(120, 148, 22, 10)}`,
    weapon: `<g class="mon-weapon"><rect x="146" y="60" width="82" height="26" rx="11" fill="${p.gD}" ${S(4)}/>
      <rect x="216" y="53" width="18" height="40" rx="6" fill="#10121a"/>
      <circle cx="225" cy="73" r="7.5" fill="${p.accent}"/>
      <path d="M156 66 h52" stroke="#d8d2c2" stroke-width="3.4" opacity="0.35" stroke-linecap="round"/>
      ${rivets([[162, 73], [196, 73]], "#8d96a3")}</g>`,
    eyes: eyesReal(120, 118, 22, 10.5, p.accent),
  }),
  // 甲殻獣: 厚い甲羅・鋏・節足
  crab: (p, v) => ({
    body: `
      <path d="M68 172 L28 204 M86 188 L56 220 M172 172 L212 204 M154 188 L184 220" stroke="${p.dark}" stroke-width="12" stroke-linecap="round"/>
      <path d="M68 172 L28 204 M172 172 L212 204" stroke="${p.base}" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M48 150 Q52 102 120 96 Q188 102 192 150 Q190 196 142 206 L98 206 Q50 196 48 150 Z" fill="${p.gB}" ${S(4.6)}/>
      ${shadePath("M48 150 Q52 112 86 102 Q70 152 82 202 Q52 188 48 150 Z", p, 0.42)}
      <path d="M58 130 Q120 106 182 130 L176 154 Q120 132 64 154 Z" fill="${p.light}" opacity="0.55"/>
      ${scales(120, 118, 5, 3, 26, p.dark, 0.3)}
      <path d="M70 108 l-14 -20 l26 6 M170 108 l14 -20 l-26 6 M120 98 l-6 -24 l14 16" fill="${p.dark}" ${S(3.2)}/>
      <circle cx="86" cy="164" r="8" fill="${p.gA}"/><circle cx="154" cy="164" r="8" fill="${p.gA}"/>
      <path d="M98 102 V80 M142 102 V80" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/>
      ${cracks(["M76 176 l16 10 l-8 12", "M164 172 l-14 12 l10 10"], "#10121a", 0.45)}
      ${rim("M64 124 Q88 104 120 101", "#d8d2c2", 3.2, 0.5)}
      ${maw(120, 176, 22, 11)}`,
    weapon: `<g class="mon-weapon"><path d="M54 132 Q6 126 10 76 Q42 62 58 94 Q72 66 92 86 Q68 102 76 138 Z" fill="${p.gA}" ${S(4.2)}/>
      <path d="M186 132 Q234 126 230 76 Q198 62 182 94 Q168 66 148 86 Q172 102 164 138 Z" fill="${p.gA}" ${S(4.2)}/>
      <path d="M28 92 q16 0 28 12 M212 92 q-16 0 -28 12" fill="none" stroke="#d8d2c2" stroke-width="3.4" opacity="0.5"/></g>`,
    eyes: eyesReal(120, 74, 22, 11, p.accent2),
  }),
  // 大蛇: とぐろ・鱗・鎌首・二又の舌
  serpent: (p, v) => ({
    body: `
      <path d="M44 218 Q30 172 84 164 Q146 156 140 124 Q136 96 172 88" fill="none" stroke="${p.dark}" stroke-width="46" stroke-linecap="round"/>
      <path d="M44 218 Q30 172 84 164 Q146 156 140 124 Q136 96 172 88" fill="none" stroke="${p.base}" stroke-width="38" stroke-linecap="round"/>
      <path d="M44 218 Q30 172 84 164 Q146 156 140 124" fill="none" stroke="${p.light}" stroke-width="38" stroke-linecap="round" opacity="0.35" stroke-dasharray="3 30"/>
      <path d="M58 202 q34 -14 70 -10 M88 164 q36 -4 50 -24" fill="none" stroke="${p.light}" stroke-width="8" stroke-linecap="round" opacity="0.75"/>
      ${scales(96, 176, 4, 2, 24, p.dark, 0.35)}
      <path d="M128 128 Q150 66 176 52 L204 66 Q186 104 168 140 Z" fill="${p.gB}" ${S(4.2)}/>
      <path d="M146 72 Q150 40 182 36 Q212 42 214 70 Q212 94 194 102 L164 100 Q148 92 146 72 Z" fill="${p.gB}" ${S(4.2)}/>
      ${hornPair(172, 48, 24, 36, "#e8e0c8")}
      <path d="M196 88 Q226 92 226 112 Q206 124 190 108 Z" fill="${p.light}" ${S(3.4)}/>
      <path d="M218 106 q20 0 26 -12 M244 94 l-10 -8 M244 94 l-14 0" fill="none" stroke="#7d1f2d" stroke-width="5" stroke-linecap="round"/>
      ${scales(176, 84, 3, 2, 18, p.dark, 0.3)}
      ${rim("M154 58 Q166 42 186 40", "#d8d2c2", 3, 0.5)}
      ${maw(188, 98, 18, 9)}`,
    weapon: `<path d="M34 218 q-26 6 -32 -16 q22 -6 36 4 Z" fill="${p.gA}" ${S(3.4)}/>
      <path d="M120 108 l10 -22 l8 24 M96 140 l6 -20 l12 18" fill="${p.dark}" ${S(3)}/>`,
    eyes: eyesReal(178, 72, 17, 9.5, p.accent),
  }),
  // 毒花: 食人花の顎・蔓・胞子
  plant: (p, v) => ({
    body: `
      <path d="M120 222 Q110 176 118 146" fill="none" stroke="${p.dark}" stroke-width="18" stroke-linecap="round"/>
      <path d="M120 222 Q110 176 118 146" fill="none" stroke="${p.base}" stroke-width="9" stroke-linecap="round"/>
      <path d="M114 198 Q58 206 38 164 Q88 150 114 180 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M126 198 Q182 206 202 164 Q152 150 126 180 Z" fill="${p.gB}" ${S(4)}/>
      <path d="M52 176 Q84 178 108 190 M188 176 Q156 178 132 190" fill="none" stroke="${p.dark}" stroke-width="3.6" opacity="0.6"/>
      <path d="M66 210 Q40 196 36 170 M174 210 Q200 196 204 170" fill="none" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/>
      ${Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (0.02 + i * 0.12);
        const x = 120 + Math.cos(a) * 56, y = 92 - Math.sin(a) * 56;
        return `<path d="M120 92 Q${((120 + x) / 2).toFixed(0)} ${(y - 14).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)} Q${((120 + x) / 2 + (x > 120 ? 12 : -12)).toFixed(0)} ${(y + 16).toFixed(0)} 120 92 Z" fill="${i % 2 ? p.gA : p.light}" ${S(3.2)}/>`;
      }).join("")}
      <path d="M82 92 Q84 56 120 54 Q156 56 158 92 Q156 124 136 134 L104 134 Q84 124 82 92 Z" fill="${p.gB}" ${S(4.4)}/>
      ${shadePath("M82 92 Q84 56 104 55 Q94 94 100 132 Q84 118 82 92 Z", p, 0.42)}
      <circle cx="98" cy="76" r="5.4" fill="${p.accent2}"/><circle cx="144" cy="74" r="4.6" fill="${p.accent2}"/>
      <path d="M92 140 q-16 22 -34 24 M148 140 q16 22 34 24" fill="none" stroke="${p.dark}" stroke-width="7" stroke-linecap="round"/>
      ${rim("M90 74 Q102 56 122 55", "#d8d2c2", 3, 0.5)}
      ${maw(120, 112, 24, 12)}`,
    weapon: `<circle cx="46" cy="66" r="9" fill="${p.gA}" opacity="0.92"/><circle cx="196" cy="54" r="7.5" fill="${p.gA}" opacity="0.92"/>
      <circle cx="62" cy="40" r="5.4" fill="${p.accent2}" opacity="0.85"/><circle cx="182" cy="32" r="4.6" fill="${p.accent2}" opacity="0.85"/>`,
    eyes: eyesReal(120, 88, 19, 10, p.accent),
  }),
  // 亡霊: 裂けた衣・虚ろな眼窩・鬼火
  ghost: (p, v) => ({
    body: `
      <path d="M62 222 L58 118 Q58 52 120 48 Q182 52 182 118 L178 222 L154 198 L136 226 L116 200 L94 226 L78 200 Z" fill="${p.gB}" ${S(4.4)} opacity="0.96"/>
      <path d="M62 222 L58 118 Q58 70 92 54 Q76 136 88 206 L78 200 Z" fill="${p.base}" opacity="0.55"/>
      <path d="M150 60 Q176 84 178 140 L176 210 L160 196 Q166 120 150 60 Z" fill="${p.dark}" opacity="0.35"/>
      <path d="M66 142 Q30 140 16 112 Q48 104 70 120 Z" fill="${p.gB}" ${S(3.8)} opacity="0.95"/>
      <path d="M174 142 Q210 140 224 112 Q192 104 170 120 Z" fill="${p.gB}" ${S(3.8)} opacity="0.95"/>
      <path d="M28 122 l-12 18 M212 122 l12 18" stroke="${p.base}" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="120" cy="102" rx="36" ry="34" fill="${p.dark}" opacity="0.5"/>
      <path d="M88 156 q32 18 64 0 M96 182 q24 12 48 0" fill="none" stroke="${p.accent}" stroke-width="5.4" stroke-linecap="round" opacity="0.85"/>
      ${cracks(["M84 176 l12 14 l-8 14", "M156 170 l-10 16 l12 12"], p.dark, 0.4)}
      ${rim("M70 96 Q78 58 112 51", "#d8d2c2", 3.2, 0.7)}`,
    weapon: `<g class="mon-weapon"><path d="M36 80 Q24 52 42 38 Q56 58 46 80 Q40 92 36 80 Z" fill="${p.gA}" ${S(3)}/>
      <path d="M204 68 Q194 42 210 30 Q222 48 214 68 Q208 78 204 68 Z" fill="${p.gA}" ${S(3)}/>
      <circle cx="41" cy="62" r="4" fill="#d8d2c2" opacity="0.9"/><circle cx="209" cy="52" r="3.4" fill="#d8d2c2" opacity="0.9"/></g>`,
    eyes: `<g class="mon-eyes"><path d="M88 92 Q98 82 110 90 Q104 108 96 110 Q86 106 88 92 Z" fill="${O}"/>
      <path d="M152 92 Q142 82 130 90 Q136 108 144 110 Q154 106 152 92 Z" fill="${O}"/>
      <circle cx="99" cy="97" r="4.2" fill="${p.accent}"/><circle cx="141" cy="97" r="4.2" fill="${p.accent}"/>
      <path d="M108 128 Q120 120 132 128 Q130 146 120 150 Q110 146 108 128 Z" fill="${O}"/></g>`,
  }),
  // 騎士: 板金鎧・兜の羽飾り・盾と剣
  knight: (p, v) => ({
    body: `${cape(p, p.gD, 104)}
      <path d="M82 142 L158 142 L166 220 L74 220 Z" fill="${p.gM}" ${S(4.4)}/>
      ${shadePath("M82 142 L108 142 L102 220 L74 220 Z", p, 0.4)}
      <path d="M120 142 v78 M84 172 h72" stroke="${p.dark}" stroke-width="4" opacity="0.55"/>
      <polygon points="120,156 138,176 120,198 102,176" fill="${p.gA}" ${S(3.4)}/>
      <circle cx="120" cy="176" r="6" fill="#d8d2c2" opacity="0.85"/>
      ${rivets([[90, 150], [150, 150], [88, 210], [152, 210]], "#39415a")}
      <path d="M58 132 L84 118 L92 146 L66 162 Z" fill="${p.gM}" ${S(4)}/>
      <path d="M182 132 L156 118 L148 146 L174 162 Z" fill="${p.gM}" ${S(4)}/>
      <path d="M80 100 Q80 48 120 46 Q160 48 160 100 L152 144 L88 144 Z" fill="${p.gM}" ${S(4.4)}/>
      <path d="M120 46 Q108 12 142 4 Q132 28 150 40 Q128 52 120 46 Z" fill="${p.gA}" ${S(3.4)}/>
      <path d="M120 46 V144" stroke="${p.dark}" stroke-width="3.6" opacity="0.55"/>
      <rect x="86" y="96" width="68" height="16" rx="8" fill="#10121a"/>
      <path d="M96 124 h48 M104 124 v13 M120 124 v15 M136 124 v13" stroke="${p.dark}" stroke-width="4.2" stroke-linecap="round"/>
      ${scratches(132, 66, "#d8d2c2", 0.45)}
      ${rim("M86 78 Q94 52 118 48", "#d8d2c2", 3.2, 0.65)}`,
    weapon: `<g class="mon-weapon"><path d="M196 220 L208 88 L224 70 L222 134 L210 220 Z" fill="${p.gM}" ${S(3.4)}/>
      <path d="M214 98 q4 54 0 104" fill="none" stroke="${p.dark}" stroke-width="3" opacity="0.6"/>
      <rect x="190" y="150" width="36" height="10" rx="5" fill="${p.gA}" ${S(3)}/></g>
      <path d="M22 138 h54 v54 q-27 32 -54 0 Z" fill="${p.gM}" ${S(4.2)}/>
      <path d="M22 138 h54 v54 q-27 32 -54 0 Z" fill="${p.dark}" opacity="0.22"/>
      <path d="M49 146 v62 M30 164 h38" stroke="${p.accent}" stroke-width="7.4"/>
      ${rivets([[30, 146], [68, 146], [49, 202]], "#39415a")}${scratches(32, 156, "#d8d2c2", 0.4)}`,
    eyes: `<g class="mon-eyes"><circle cx="102" cy="104" r="5.4" fill="${p.accent2}"/><circle cx="138" cy="104" r="5.4" fill="${p.accent2}"/></g>`,
  }),
  // 傀儡人形: 陶器の顔のひび・球体関節・操り糸
  doll: (p, v) => ({
    body: `
      <path d="M120 8 V34 M72 14 L96 40 M168 14 L144 40" stroke="${p.light}" stroke-width="3" opacity="0.65"/>
      <path d="M86 148 L58 206 M154 148 L182 206" stroke="${p.dark}" stroke-width="12" stroke-linecap="round"/>
      <circle cx="72" cy="178" r="10" fill="#e6dcc8" ${S(3.4)}/><circle cx="168" cy="178" r="10" fill="#e6dcc8" ${S(3.4)}/>
      <path d="M86 138 L154 138 L166 220 L74 220 Z" fill="${p.gB}" ${S(4.4)}/>
      ${shadePath("M86 138 L112 138 L104 220 L74 220 Z", p, 0.42)}
      <path d="M86 138 L154 138 L158 166 L82 166 Z" fill="${p.gD}"/>
      <circle cx="120" cy="188" r="17" fill="${p.gA}" ${S(3.6)}/><circle cx="120" cy="188" r="7" fill="#d8d2c2"/>
      <path d="M88 96 Q90 52 120 50 Q150 52 152 96 Q150 124 134 134 L106 134 Q90 124 88 96 Z" fill="#ece0cc" ${S(4.2)}/>
      <path d="M86 88 Q84 42 120 38 Q156 42 154 88 Q138 62 120 74 Q102 62 86 88 Z" fill="${p.gD}" ${S(3.6)}/>
      <path d="M94 52 Q88 96 92 128 M146 52 Q152 96 148 128" fill="none" stroke="${p.dark}" stroke-width="7" stroke-linecap="round"/>
      ${cracks(["M132 66 l-8 16 l10 12 l-6 14", "M100 118 l12 8 l-6 10"], "#8a7a5c", 0.75)}
      <circle cx="94" cy="114" r="8" fill="${p.accent}" opacity="0.4"/><circle cx="146" cy="114" r="8" fill="${p.accent}" opacity="0.4"/>
      <path d="M104 128 q16 9 32 0 M110 124 v8 M120 128 v8 M130 124 v8" fill="none" stroke="${O}" stroke-width="3.4" stroke-linecap="round"/>
      ${rim("M94 70 Q104 52 122 50", "#d8d2c2", 3, 0.6)}`,
    weapon: `<g class="mon-weapon"><path d="M190 214 L216 108" stroke="${p.dark}" stroke-width="9" stroke-linecap="round"/>
      <path d="M216 108 L234 72 L238 116 Z" fill="${p.gM}" ${S(3.4)}/>
      <path d="M222 96 q6 8 8 16" fill="none" stroke="${p.accent}" stroke-width="3.4"/></g>`,
    eyes: `<g class="mon-eyes"><ellipse cx="104" cy="98" rx="10" ry="12" fill="#d8d2c2" ${S(3.2)}/>
      <ellipse cx="136" cy="98" rx="10" ry="12" fill="#d8d2c2" ${S(3.2)}/>
      <circle cx="104" cy="100" r="5.4" fill="${p.accent}"/><circle cx="136" cy="100" r="5.4" fill="${p.accent}"/>
      <circle cx="104" cy="100" r="2.4" fill="${O}"/><circle cx="136" cy="100" r="2.4" fill="${O}"/>
      <path d="M90 82 L112 92 M150 82 L128 92" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/></g>`,
  }),
  // 祭司: 深いフード・儀式のローブ・環の杖
  cultist: (p, v) => ({
    body: `
      <path d="M58 222 Q52 132 82 102 L158 102 Q188 132 182 222 L150 208 L124 224 L96 208 Z" fill="${p.gD}" ${S(4.4)}/>
      <path d="M76 120 Q68 172 76 214 M164 120 Q172 172 164 214" fill="none" stroke="#000000" stroke-width="6" opacity="0.35" stroke-linecap="round"/>
      <path d="M94 126 L120 204 L146 126 L132 114 L120 154 L108 114 Z" fill="${p.gA}" opacity="0.92"/>
      <circle cx="120" cy="184" r="12" fill="${p.gA}" ${S(3.4)}/><circle cx="120" cy="184" r="5" fill="#d8d2c2"/>
      <path d="M84 142 h72" stroke="${p.accent2}" stroke-width="4.4" opacity="0.8"/>
      <path d="M70 112 Q60 36 120 30 Q180 36 170 112 Q146 82 120 86 Q94 82 70 112 Z" fill="${p.gB}" ${S(4.4)}/>
      <path d="M82 66 Q96 42 120 40 Q104 58 100 88 Q86 84 82 66 Z" fill="${p.light}" opacity="0.45"/>
      <ellipse cx="120" cy="102" rx="37" ry="36" fill="#14101e"/>
      <path d="M96 128 q24 14 48 0" fill="none" stroke="${p.accent}" stroke-width="4" opacity="0.7" stroke-linecap="round"/>
      ${rim("M78 78 Q90 44 118 36", "#d8d2c2", 3, 0.5)}`,
    weapon: `<g class="mon-weapon"><path d="M200 222 L190 88" stroke="#4a3220" stroke-width="9" stroke-linecap="round"/>
      <path d="M200 222 L190 88" stroke="#6e4c2e" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="189" cy="66" r="21" fill="none" stroke="${p.accent2}" stroke-width="7"/>
      <circle cx="189" cy="66" r="9" fill="${p.gA}"/>
      <path d="M189 45 v-12 M172 54 l-9 -9 M206 54 l9 -9" stroke="${p.accent2}" stroke-width="5" stroke-linecap="round"/></g>`,
    eyes: eyesGlow(120, 100, 17, p.accent2, 14),
  }),
  // 監視眼: 血管の走る大眼球・触手の小眼
  eye: (p, v) => ({
    body: `
      ${Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI * (0.06 + i * 0.147);
        const x = 120 + Math.cos(a) * 92, y = 122 - Math.sin(a) * 84;
        return `<path d="M120 122 Q${((120 + x) / 2).toFixed(0)} ${(y - 22).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}" fill="none" stroke="${p.dark}" stroke-width="10" stroke-linecap="round"/>
          <path d="M120 122 Q${((120 + x) / 2).toFixed(0)} ${(y - 22).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}" fill="none" stroke="${p.base}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="14" fill="#f0e8d8" ${S(3.4)}/>
          <circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6.6" fill="${p.accent}"/>
          <path d="M${x.toFixed(0)} ${(y - 6).toFixed(0)} q3 6 0 12 q-3 -6 0 -12 Z" fill="${O}"/>`;
      }).join("")}
      <path d="M64 196 Q52 222 34 226 M176 196 Q188 222 206 226" fill="none" stroke="${p.dark}" stroke-width="11" stroke-linecap="round"/>
      <circle cx="120" cy="144" r="64" fill="${p.gB}" ${S(4.6)}/>
      ${shadePath("M64 176 Q86 206 122 208 Q80 210 60 188 Z", p, 0.42)}
      <path d="M66 116 Q52 144 62 174 M174 116 Q188 144 178 174" fill="none" stroke="${p.dark}" stroke-width="5" opacity="0.5"/>
      <circle cx="120" cy="144" r="42" fill="#f4ecd8" ${S(4)}/>
      <path d="M86 122 q14 8 22 20 M154 120 q-14 10 -20 22 M92 172 q14 -8 26 -8 M150 170 q-14 -6 -24 -4" fill="none" stroke="#7d1f2d" stroke-width="2.8" opacity="0.65"/>
      <circle cx="120" cy="144" r="23" fill="${p.gA}"/>
      <path d="M120 124 q7 20 0 40 q-7 -20 0 -40 Z" fill="${O}"/>
      <circle cx="110" cy="132" r="5.4" fill="#d8d2c2"/>
      ${rim("M76 108 Q92 88 118 84", "#d8d2c2", 3.2, 0.5)}
      ${maw(120, 198, 24, 10)}`,
    weapon: "",
    eyes: `<g class="mon-eyes"><path d="M74 106 L106 122 M166 106 L134 122" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/></g>`,
  }),
};
export const MONSTER_FORM_IDS = Object.keys(FORMS);

// ---- 装飾オーバーレイ（属性・状態異常・装甲モチーフ） -----------------------
// ---- 王道JRPG通常モンスター20素体（DQ×FF、3/4構え・汎用装飾なし） ----
const J = (w = 3) => `stroke="#14111a" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const cuteEyes = (cx, cy, dx, r = 11) => `<g class="mon-eyes"><ellipse cx="${cx - dx}" cy="${cy}" rx="${r * 0.82}" ry="${r}" fill="#fff" ${J(2.6)}/><ellipse cx="${cx + dx}" cy="${cy + 2}" rx="${r * 0.72}" ry="${r * 0.9}" fill="#fff" ${J(2.6)}/><circle cx="${cx - dx + 2}" cy="${cy + 2}" r="${r * 0.42}" fill="#14111a"/><circle cx="${cx + dx + 2}" cy="${cy + 4}" r="${r * 0.38}" fill="#14111a"/><circle cx="${cx - dx - 2}" cy="${cy - 3}" r="${r * 0.18}" fill="#fff"/><circle cx="${cx + dx - 2}" cy="${cy - 1}" r="${r * 0.16}" fill="#fff"/></g>`;
const sharpEyes = (cx, cy, dx, color, r = 10) => `<g class="mon-eyes"><path d="M${cx - dx - r} ${cy + 3} Q${cx - dx} ${cy - r} ${cx - dx + r} ${cy - 2} Q${cx - dx} ${cy + r * 0.7} ${cx - dx - r} ${cy + 3} Z" fill="#14111a"/><path d="M${cx + dx - r * 0.85} ${cy} Q${cx + dx} ${cy - r * 0.85} ${cx + dx + r * 0.85} ${cy + 4} Q${cx + dx} ${cy + r * 0.75} ${cx + dx - r * 0.85} ${cy} Z" fill="#14111a"/><ellipse cx="${cx - dx + 2}" cy="${cy}" rx="${r * 0.34}" ry="${r * 0.52}" fill="${color}"/><ellipse cx="${cx + dx + 2}" cy="${cy + 2}" rx="${r * 0.3}" ry="${r * 0.46}" fill="${color}"/><circle cx="${cx - dx}" cy="${cy - 3}" r="1.8" fill="#fff"/><circle cx="${cx + dx}" cy="${cy - 1}" r="1.6" fill="#fff"/></g>`;
const grin = (cx, cy, w = 24) => `<path d="M${cx - w} ${cy} Q${cx} ${cy + w * 0.72} ${cx + w} ${cy - 3} Q${cx} ${cy + w * 0.28} ${cx - w} ${cy} Z" fill="#4a1420" ${J(2.4)}/><path d="M${cx - w * 0.62} ${cy + 3} l5 10 l6 -8 M${cx + w * 0.58} ${cy + 1} l-4 9 l-6 -7" fill="#fff" ${J(1.8)}/>`;
const JRPG_FORMS = {
  slime: (p) => ({ body: `<path d="M42 202 C34 150 58 112 84 88 C96 58 116 38 132 52 C162 66 188 104 196 150 C202 182 196 204 178 210 C140 220 78 218 42 202 Z" fill="${p.gB}" ${J(3.2)}/><path d="M132 52 C162 66 188 104 196 150 C200 180 194 202 178 210 C190 150 172 88 132 52 Z" fill="${p.dark}" opacity="0.35"/><ellipse cx="86" cy="92" rx="20" ry="11" fill="#fff" opacity="0.75" transform="rotate(-28 86 92)"/><circle cx="126" cy="176" r="17" fill="${p.accent}" opacity="0.55"/><path d="M126 162 l5 9 l10 1 l-7 7 l2 10 l-10 -5 l-9 5 l2 -10 l-7 -7 l10 -1 Z" fill="#fff" opacity="0.65"/>${cuteEyes(118, 128, 30, 13)}${grin(120, 152, 25)}<circle cx="76" cy="150" r="7" fill="#ff9db0" opacity="0.65"/><circle cx="168" cy="148" r="6" fill="#ff9db0" opacity="0.55"/>` }),
  goblin: (p) => ({ body: `<path d="M82 82 C54 66 34 48 28 30 C52 36 76 50 90 66 Z" fill="${p.gB}" ${J(3)}/><path d="M150 78 C176 58 196 44 210 42 C202 64 184 82 162 92 Z" fill="${p.dark}" ${J(3)}/><path d="M92 150 C78 176 72 196 76 214 L104 214 C104 194 108 176 116 162 Z" fill="#6b4a2e" ${J(3)}/><path d="M142 154 C154 178 166 196 182 206 L196 192 C178 176 166 158 160 142 Z" fill="#54381f" ${J(3)}/><path d="M84 104 C104 92 142 94 158 112 C166 142 160 170 142 184 C116 194 88 186 78 164 C70 138 72 116 84 104 Z" fill="#8a5a34" ${J(3.2)}/><path d="M84 104 C104 92 142 94 158 112 L150 132 C124 120 98 122 78 136 C74 120 76 110 84 104 Z" fill="#a86f3d"/><path d="M96 108 L138 168 M146 106 L104 170" stroke="#54381f" stroke-width="7"/><path d="M78 164 C104 178 134 178 158 162 L162 184 C132 198 98 196 74 182 Z" fill="#c93a3a" ${J(2.6)}/><path d="M82 88 C84 54 108 38 132 44 C156 50 166 74 158 100 C148 122 124 132 104 122 C86 112 80 104 82 88 Z" fill="${p.gB}" ${J(3.2)}/><path d="M132 44 C156 50 166 74 158 100 C152 114 140 124 126 126 C146 104 146 68 132 44 Z" fill="${p.dark}" opacity="0.32"/><path d="M104 48 l8 -18 l9 15 l10 -20 l8 17 l12 -12 l4 20 C136 42 118 42 104 48 Z" fill="#2e4420" ${J(2.4)}/>${cuteEyes(118, 84, 22, 10)}<path d="M122 92 C116 102 118 110 128 112" fill="none" stroke="${p.dark}" stroke-width="4" stroke-linecap="round"/>${grin(122, 114, 22)}<path d="M154 126 C178 112 194 92 200 66" fill="none" stroke="${p.base}" stroke-width="17" stroke-linecap="round"/><path d="M154 126 C178 112 194 92 200 66" fill="none" stroke="#14111a" stroke-width="21" stroke-linecap="round" opacity="0.18"/><path d="M198 72 L218 34" stroke="#7a4a26" stroke-width="13" stroke-linecap="round"/><path d="M218 34 C232 44 234 62 222 76 C208 72 202 52 218 34 Z" fill="#9a6a3d" ${J(3)}/>` }),
  skeleton: (p) => ({ body: `<path d="M96 92 C66 110 48 150 44 208 C72 196 92 168 100 132 Z" fill="#8e2434" ${J(3)}/><path d="M104 158 C96 182 94 198 98 214 L122 214 C122 194 126 176 132 162 Z" fill="#e8dcc0" ${J(2.8)}/><path d="M140 160 C152 180 164 196 180 204 L190 188 C172 174 160 156 154 142 Z" fill="#cbbd97" ${J(2.8)}/><path d="M92 108 C112 98 142 100 156 114 C160 140 152 164 134 174 C112 180 92 168 86 146 C82 128 84 116 92 108 Z" fill="#3a3f52" ${J(3)}/><path d="M94 122 C112 112 138 112 154 124 M92 140 C112 130 140 130 156 142 M98 158 C116 150 138 150 150 158" fill="none" stroke="#f2ead8" stroke-width="8" stroke-linecap="round"/><path d="M124 108 L126 172" stroke="#f2ead8" stroke-width="7"/><path d="M88 78 C88 46 108 30 130 34 C152 38 162 58 156 86 L146 112 C132 124 108 122 96 108 Z" fill="#f2ead8" ${J(3.2)}/><path d="M130 34 C152 38 162 58 156 86 L146 112 C140 118 132 121 124 121 C142 96 142 60 130 34 Z" fill="#cbbd97" opacity="0.65"/><ellipse cx="108" cy="76" rx="11" ry="14" fill="#14111a"/><ellipse cx="140" cy="78" rx="9" ry="12" fill="#14111a"/><circle cx="110" cy="78" r="4" fill="#7ad0e8"/><circle cx="141" cy="80" r="3.4" fill="#ff5a4a"/><path d="M124 88 l-6 14 h13 Z" fill="#14111a"/><path d="M102 112 h42 l-4 18 h-34 Z" fill="#e8dcc0" ${J(2.6)}/><path d="M112 113 v15 M124 113 v16 M136 113 v15" stroke="#14111a" stroke-width="2.6"/><path d="M150 122 C174 108 190 88 196 62" fill="none" stroke="#e8dcc0" stroke-width="13" stroke-linecap="round"/><path d="M196 62 C210 38 226 24 238 20 C232 46 218 66 200 76 Z" fill="#eaf4f8" ${J(2.8)}/><path d="M84 128 C64 140 52 158 50 180" fill="none" stroke="#f2ead8" stroke-width="12" stroke-linecap="round"/><path d="M28 142 C48 132 68 134 80 146 L74 196 C56 206 38 202 28 188 Z" fill="#7a4a26" ${J(3)}/><path d="M36 150 L70 188 M70 148 L38 186" stroke="#a86f3d" stroke-width="6"/>` }),
  beast: (p) => ({ body: `<path d="M176 118 C204 104 222 82 226 54 C208 66 192 88 184 112 Z" fill="${p.dark}" ${J(3)}/><path d="M58 150 C44 172 40 194 46 212 L76 212 C78 190 86 172 98 160 Z" fill="${p.dark}" ${J(3)}/><path d="M150 154 C164 176 180 194 198 202 L208 184 C190 168 178 150 172 134 Z" fill="${p.dark}" ${J(3)}/><path d="M52 118 C86 92 150 88 188 112 C204 136 198 166 168 180 C124 196 66 188 44 162 C32 142 36 128 52 118 Z" fill="${p.gB}" ${J(3.2)}/><path d="M188 112 C204 136 198 166 168 180 C196 150 196 128 188 112 Z" fill="${p.dark}" opacity="0.4"/><path d="M70 104 l10 -24 l12 18 l12 -26 l12 20 l14 -24 l12 22 l16 -18 l8 24 C132 88 98 92 70 104 Z" fill="${p.dark}" ${J(2.6)}/><path d="M44 162 C66 188 124 196 168 180 C140 202 76 200 52 178 Z" fill="#e8ddc4" opacity="0.8"/><path d="M36 128 C22 104 30 76 58 64 C88 52 116 68 122 94 C126 120 108 142 80 146 C58 148 44 142 36 128 Z" fill="${p.gB}" ${J(3.2)}/><path d="M58 64 C44 44 46 28 58 16 C70 30 74 48 70 64 Z" fill="${p.dark}" ${J(2.8)}/><path d="M92 58 C94 38 104 24 118 18 C122 36 118 52 108 62 Z" fill="${p.dark}" ${J(2.8)}/><path d="M36 128 C22 116 18 100 26 86 C44 96 58 112 64 130 C52 136 42 136 36 128 Z" fill="#e8ddc4" ${J(2.6)}/><circle cx="34" cy="104" r="7" fill="#14111a"/>${sharpEyes(82, 92, 20, "#ffb02e", 10)}<path d="M30 124 C48 136 74 138 96 128 L90 146 C64 152 40 144 30 124 Z" fill="#4a1420" ${J(2.4)}/><path d="M44 132 l6 14 l7 -12 M78 134 l5 12 l7 -11" fill="#fff" ${J(1.8)}/><path d="M96 158 h34 v18 h-34 Z" fill="#b8c8d4" ${J(2.6)}/><circle cx="106" cy="167" r="3" fill="#39415a"/><circle cx="120" cy="167" r="3" fill="#39415a"/>` }),
  bat: (p) => ({ float: true, body: `<path d="M104 104 C70 70 38 52 10 54 C24 72 28 88 24 104 C38 100 48 106 54 118 C66 108 84 106 104 116 Z" fill="${p.dark}" ${J(3)}/><path d="M140 100 C168 62 198 40 228 36 C218 58 216 76 222 92 C206 86 194 92 186 106 C172 94 156 92 140 102 Z" fill="#7a3a6b" ${J(3)}/><path d="M104 104 C84 84 60 68 34 60 M140 100 C162 76 188 56 214 46" stroke="#14111a" stroke-width="3" fill="none" opacity="0.5"/><path d="M88 96 C96 66 118 52 138 60 C158 68 166 94 156 124 C146 152 124 168 106 158 C88 148 80 124 88 96 Z" fill="${p.gB}" ${J(3.2)}/><path d="M138 60 C158 68 166 94 156 124 C148 146 132 160 116 160 C140 132 146 92 138 60 Z" fill="${p.dark}" opacity="0.38"/><path d="M96 70 C86 46 88 28 100 14 C112 30 114 52 108 70 Z" fill="${p.base}" ${J(2.8)}/><path d="M134 64 C138 40 150 24 164 18 C166 40 158 58 146 68 Z" fill="${p.dark}" ${J(2.8)}/><path d="M100 58 C96 44 98 34 103 26 C108 38 108 50 105 60 Z" fill="#ff9db0"/><ellipse cx="120" cy="140" rx="24" ry="20" fill="#e8c9d8" opacity="0.85"/>${cuteEyes(120, 98, 20, 11)}${grin(122, 120, 20)}<path d="M104 160 l-6 16 M136 160 l8 15" stroke="#14111a" stroke-width="5" stroke-linecap="round"/>` }),
  grimoire: (p) => ({ float: true, body: `<path d="M52 66 C82 50 108 52 120 68 L118 178 C100 162 74 158 48 168 Z" fill="#f6ead0" ${J(3)}/><path d="M188 58 C160 46 134 50 120 68 L118 178 C138 160 164 154 192 160 Z" fill="#e8d8b4" ${J(3)}/><path d="M52 66 C82 50 108 52 120 68 L118 178 C100 162 74 158 48 168 L42 76 Z" fill="none" stroke="${p.dark}" stroke-width="10"/><path d="M188 58 C160 46 134 50 120 68 L118 178 C138 160 164 154 192 160 L198 68 Z" fill="none" stroke="${p.base}" stroke-width="10"/><path d="M62 84 C82 74 100 74 112 84 M60 108 C80 98 100 98 112 108 M60 132 C80 122 100 122 112 132 M132 82 C148 72 168 70 184 78 M130 106 C148 96 168 94 184 102 M130 130 C148 120 168 118 184 126" stroke="#b09a72" stroke-width="3" fill="none"/><circle cx="120" cy="116" r="30" fill="none" stroke="${p.accent}" stroke-width="4"/><circle cx="120" cy="116" r="19" fill="#fff" ${J(2.8)}/><circle cx="122" cy="116" r="10" fill="#1e9ab8"/><circle cx="124" cy="116" r="5" fill="#14111a"/><circle cx="117" cy="110" r="3" fill="#fff"/><path d="M42 76 l-14 -18 l24 4 M198 68 l16 -16 l-4 24" fill="${p.accent2}" ${J(2.6)}/><circle cx="54" cy="168" r="7" fill="#c8a24a" ${J(2.4)}/><circle cx="188" cy="160" r="7" fill="#c8a24a" ${J(2.4)}/><path d="M118 178 C112 196 116 210 128 218 C136 204 132 188 124 176 Z" fill="#c93a3a" ${J(2.6)}/>` }),
  insect: (p) => ({ body: `<path d="M70 150 C44 162 28 184 24 210 M88 164 C68 182 58 198 56 216 M164 150 C190 160 206 182 212 208 M148 166 C166 184 176 200 178 216" stroke="#14111a" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M70 150 C44 162 28 184 24 210 M88 164 C68 182 58 198 56 216 M164 150 C190 160 206 182 212 208 M148 166 C166 184 176 200 178 216" stroke="${p.dark}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M52 138 C52 92 84 60 122 58 C162 60 190 94 188 140 C186 176 158 196 120 196 C82 196 52 176 52 138 Z" fill="${p.gB}" ${J(3.2)}/><path d="M122 58 C162 60 190 94 188 140 C186 176 158 196 120 196 C156 160 164 104 122 58 Z" fill="${p.dark}" opacity="0.38"/><path d="M120 60 C116 104 116 150 120 194" stroke="#14111a" stroke-width="4" opacity="0.55"/><ellipse cx="88" cy="92" rx="24" ry="12" fill="#fff" opacity="0.55" transform="rotate(-24 88 92)"/><circle cx="82" cy="142" r="10" fill="${p.accent}"/><circle cx="160" cy="136" r="8" fill="${p.accent}"/><circle cx="138" cy="168" r="7" fill="#ffb02e"/><path d="M78 70 C62 44 44 30 24 26 M162 68 C180 42 198 28 218 24" stroke="#14111a" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="22" cy="25" r="7" fill="${p.accent}" ${J(2.4)}/><circle cx="220" cy="23" r="7" fill="${p.accent}" ${J(2.4)}/><path d="M58 118 C34 112 18 96 14 72 C36 78 52 94 60 112 Z" fill="${p.dark}" ${J(3)}/><path d="M182 116 C206 108 222 92 226 68 C204 76 188 92 180 110 Z" fill="${p.dark}" ${J(3)}/>${sharpEyes(120, 112, 26, "#c8ff4a", 11)}${grin(120, 140, 24)}` }),
  golem: (p) => ({ body: `<path d="M76 150 C62 176 56 196 60 214 L96 214 C96 192 102 172 112 158 Z" fill="${p.dark}" ${J(3)}/><path d="M142 154 C156 178 172 196 190 204 L202 186 C182 170 168 150 162 134 Z" fill="${p.dark}" ${J(3)}/><path d="M62 92 C84 68 150 62 178 88 C194 122 188 164 158 184 C120 200 76 190 58 158 C46 130 48 108 62 92 Z" fill="${p.gB}" ${J(3.4)}/><path d="M178 88 C194 122 188 164 158 184 C182 146 184 112 178 88 Z" fill="${p.dark}" opacity="0.42"/><path d="M70 112 h52 M126 104 h48 M76 142 h44 M132 138 h42 M96 82 v34 M150 78 v30" stroke="#14111a" stroke-width="3" opacity="0.45"/><path d="M92 126 l14 16 l-8 18 M148 116 l-12 18 l10 16" stroke="#ffb02e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M58 108 C34 118 20 140 24 166 C44 172 62 158 68 134 Z" fill="${p.base}" ${J(3.2)}/><path d="M180 104 C206 108 224 128 224 154 C202 164 182 148 174 124 Z" fill="${p.dark}" ${J(3.2)}/><circle cx="34" cy="168" r="22" fill="${p.base}" ${J(3.2)}/><circle cx="214" cy="156" r="24" fill="${p.dark}" ${J(3.2)}/><path d="M88 76 C92 48 112 34 134 40 C154 46 162 66 154 88 C140 102 108 102 94 90 Z" fill="${p.gB}" ${J(3.2)}/>${sharpEyes(122, 70, 19, "#ffb02e", 9)}<path d="M104 90 h38" stroke="#14111a" stroke-width="6" stroke-linecap="round"/><path d="M112 90 v10 M126 90 v11 M140 90 v10" stroke="#14111a" stroke-width="3"/>` }),
  elemental: (p) => ({ float: true, body: `<path d="M120 28 L146 84 L128 92 L158 128 L132 140 L146 188 L118 164 L96 196 L92 146 L58 164 L78 124 L46 104 L84 88 L70 44 L104 76 Z" fill="${p.gB}" ${J(3.2)}/><path d="M120 28 L146 84 L128 92 L158 128 L132 140 L146 188 L118 164 C136 120 134 70 120 28 Z" fill="${p.dark}" opacity="0.35"/><path d="M104 76 L120 28 L128 92 L92 146 L96 196 L78 124 L46 104 L84 88 Z" fill="#fff" opacity="0.28"/><circle cx="120" cy="116" r="27" fill="#eaf8ff" opacity="0.9" ${J(2.6)}/>${sharpEyes(120, 112, 15, "#1e9ab8", 9)}<path d="M108 136 Q120 144 134 134" fill="none" stroke="#14111a" stroke-width="4" stroke-linecap="round"/><path d="M38 150 l12 -22 l10 20 l-12 12 Z M196 142 l14 -20 l8 22 l-14 10 Z M178 52 l16 -14 l4 22 l-16 6 Z" fill="${p.light}" ${J(2.6)}/><circle cx="52" cy="196" r="5" fill="${p.accent}"/><circle cx="192" cy="196" r="4" fill="${p.accent}"/>` }),
  dragon: (p) => ({ body: `<path d="M132 104 C166 66 200 44 232 42 C220 70 218 94 226 116 C202 104 182 108 166 124 C152 112 142 106 132 104 Z" fill="${p.dark}" ${J(3)}/><path d="M96 116 C66 88 38 72 10 74 C24 94 28 112 24 128 C42 118 58 122 70 134 C80 124 88 118 96 116 Z" fill="#7ab8a8" ${J(3)}/><path d="M150 158 C180 172 204 192 214 214 C188 214 162 200 146 178 Z" fill="${p.dark}" ${J(3)}/><path d="M84 138 C72 164 68 188 76 210 L106 208 C104 184 110 162 122 148 Z" fill="${p.base}" ${J(3)}/><path d="M78 104 C104 84 146 86 166 110 C180 140 170 174 140 190 C106 202 72 186 62 154 C54 130 60 114 78 104 Z" fill="${p.gB}" ${J(3.2)}/><path d="M166 110 C180 140 170 174 140 190 C164 158 168 130 166 110 Z" fill="${p.dark}" opacity="0.38"/><path d="M92 128 C112 118 140 120 156 134 M88 150 C110 140 140 142 158 154 M96 172 C116 164 140 164 152 172" fill="none" stroke="#f6ead0" stroke-width="9" stroke-linecap="round"/><path d="M96 104 C84 74 92 46 118 34 C146 24 172 42 176 70 C178 96 160 116 134 118 C114 118 102 114 96 104 Z" fill="${p.gB}" ${J(3.2)}/><path d="M104 48 C92 28 92 12 102 2 C114 16 118 34 114 50 Z M150 40 C152 18 162 4 176 0 C178 20 170 38 158 48 Z" fill="#f6ead0" ${J(2.8)}/><path d="M96 104 C78 96 64 82 60 64 C78 70 92 84 98 98 Z" fill="${p.dark}" ${J(2.8)}/>${sharpEyes(132, 72, 20, "#ffb02e", 10)}<path d="M104 96 C124 108 152 106 170 92 L162 116 C140 126 114 120 104 96 Z" fill="#4a1420" ${J(2.6)}/><path d="M118 104 l6 14 l7 -12 M148 102 l5 13 l7 -11" fill="#fff" ${J(1.8)}/><path d="M154 124 C178 116 194 100 200 80" fill="none" stroke="${p.base}" stroke-width="16" stroke-linecap="round"/><path d="M196 72 l14 -8 M200 84 l16 -2" stroke="#f6ead0" stroke-width="6" stroke-linecap="round"/>` }),
  drone: (p) => ({ float: true, body: `<path d="M58 112 C34 100 18 82 14 58 C38 64 56 80 64 100 Z" fill="${p.dark}" ${J(3)}/><path d="M182 108 C206 94 222 74 226 50 C202 58 184 76 176 96 Z" fill="${p.dark}" ${J(3)}/><path d="M54 150 C38 168 32 188 38 206 L66 198 C64 180 70 164 80 152 Z" fill="#c8a24a" ${J(2.8)}/><path d="M186 146 C202 162 210 182 206 200 L178 194 C182 176 178 160 168 148 Z" fill="#a8823a" ${J(2.8)}/><path d="M58 116 C58 76 86 50 122 50 C158 50 186 78 184 118 C182 154 156 178 120 178 C84 178 58 154 58 116 Z" fill="${p.gM}" ${J(3.2)}/><path d="M122 50 C158 50 186 78 184 118 C182 154 156 178 120 178 C156 146 164 92 122 50 Z" fill="${p.dark}" opacity="0.35"/><ellipse cx="92" cy="78" rx="24" ry="12" fill="#fff" opacity="0.55" transform="rotate(-24 92 78)"/><circle cx="122" cy="116" r="38" fill="#2a2f3a" ${J(3)}/><circle cx="122" cy="116" r="27" fill="${p.accent}"/><circle cx="124" cy="116" r="15" fill="#14111a"/><circle cx="112" cy="104" r="7" fill="#fff"/><path d="M78 158 h88" stroke="#c8a24a" stroke-width="8"/><circle cx="88" cy="158" r="4" fill="#39415a"/><circle cx="120" cy="158" r="4" fill="#39415a"/><circle cx="152" cy="158" r="4" fill="#39415a"/><path d="M122 50 L122 24" stroke="#14111a" stroke-width="6"/><circle cx="122" cy="18" r="8" fill="#ff5a4a" ${J(2.4)}/>` }),
  turret: (p) => ({ body: `<path d="M70 178 L46 216 M120 184 L112 218 M170 178 L196 214" stroke="#14111a" stroke-width="13" stroke-linecap="round"/><path d="M70 178 L46 216 M120 184 L112 218 M170 178 L196 214" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/><path d="M52 150 C60 118 92 100 126 104 C162 108 188 130 190 158 C188 184 162 198 120 198 C78 198 48 182 52 150 Z" fill="${p.gM}" ${J(3.2)}/><path d="M126 104 C162 108 188 130 190 158 C188 184 162 198 120 198 C158 170 166 132 126 104 Z" fill="${p.dark}" opacity="0.38"/><path d="M58 168 h128" stroke="#ffb02e" stroke-width="14"/><path d="M66 160 l14 16 M96 160 l14 16 M126 160 l14 16 M156 160 l14 16" stroke="#14111a" stroke-width="7"/><path d="M104 112 C96 82 110 56 138 50 C166 46 188 66 190 94 C188 118 168 132 142 130 C122 128 108 124 104 112 Z" fill="${p.gB}" ${J(3.2)}/><path d="M150 78 L226 42" stroke="#14111a" stroke-width="24" stroke-linecap="round"/><path d="M150 78 L226 42" stroke="#b8c8d4" stroke-width="16" stroke-linecap="round"/><path d="M160 66 L232 34 M166 88 L234 54" stroke="#7a8894" stroke-width="8" stroke-linecap="round"/><circle cx="232" cy="42" r="13" fill="#2a2f3a" ${J(2.8)}/><circle cx="232" cy="42" r="6" fill="#14111a"/><circle cx="128" cy="88" r="15" fill="#2a2f3a" ${J(2.6)}/><circle cx="128" cy="88" r="8" fill="#ff5a4a"/><circle cx="124" cy="84" r="3" fill="#fff"/><path d="M76 132 C96 122 120 122 138 132" stroke="#c8a24a" stroke-width="6" fill="none"/><circle cx="84" cy="146" r="4" fill="#39415a"/><circle cx="112" cy="142" r="4" fill="#39415a"/><circle cx="140" cy="146" r="4" fill="#39415a"/>` }),
  crab: (p) => ({ mid: true, body: `<path d="M62 158 C38 168 24 188 22 212 M84 172 C64 188 54 202 52 218 M178 158 C202 168 216 188 218 212 M156 172 C176 188 186 202 188 218" stroke="#14111a" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M62 158 C38 168 24 188 22 212 M84 172 C64 188 54 202 52 218 M178 158 C202 168 216 188 218 212 M156 172 C176 188 186 202 188 218" stroke="${p.dark}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M44 140 C48 96 82 68 122 68 C164 68 196 98 198 142 C196 178 166 198 120 198 C76 198 42 178 44 140 Z" fill="${p.gB}" ${J(3.4)}/><path d="M122 68 C164 68 196 98 198 142 C196 178 166 198 120 198 C162 164 170 108 122 68 Z" fill="${p.dark}" opacity="0.36"/><path d="M62 116 C92 96 150 96 182 118 M70 150 C100 134 144 134 174 150" fill="none" stroke="#14111a" stroke-width="3.4" opacity="0.4"/><ellipse cx="88" cy="94" rx="26" ry="12" fill="#fff" opacity="0.55" transform="rotate(-22 88 94)"/><path d="M58 118 C32 104 18 82 22 54 C48 62 64 84 66 108 Z" fill="${p.base}" ${J(3.2)}/><path d="M22 54 C12 34 18 14 36 6 C48 24 46 44 34 58 Z" fill="${p.light}" ${J(3)}/><path d="M182 114 C208 98 222 74 216 46 C192 56 178 80 178 106 Z" fill="${p.dark}" ${J(3.2)}/><path d="M216 46 C228 28 224 8 208 0 C194 16 196 38 206 52 Z" fill="${p.base}" ${J(3)}/><path d="M96 76 L92 46 M144 76 L150 44" stroke="#14111a" stroke-width="7" stroke-linecap="round"/>${cuteEyes(120, 40, 27, 13)}${grin(120, 146, 24)}<ellipse cx="120" cy="182" rx="42" ry="16" fill="#f6ead0" opacity="0.85"/>` }),
  serpent: (p) => ({ body: `<path d="M36 196 C58 168 112 160 158 176 C196 188 208 208 188 218 C140 230 62 224 36 196 Z" fill="${p.dark}" ${J(3.2)}/><path d="M58 178 C88 154 146 150 182 168 C160 190 92 196 58 178 Z" fill="${p.gB}" ${J(3)}/><path d="M120 168 C104 128 108 88 134 58 L164 76 C142 104 140 136 150 166 Z" fill="${p.gB}" ${J(3.2)}/><path d="M134 58 L164 76 C142 104 140 136 150 166 C138 128 136 90 134 58 Z" fill="${p.dark}" opacity="0.36"/><path d="M112 146 C126 138 142 138 152 146 M110 120 C124 112 140 112 150 120 M116 94 C128 87 142 87 150 94" fill="none" stroke="#f6d86b" stroke-width="8" stroke-linecap="round"/>${scales(96, 164, 5, 2, 24, p.dark, 0.45)}<path d="M112 66 C112 38 134 20 158 26 C182 32 192 54 182 78 C170 98 142 104 126 90 C116 82 112 76 112 66 Z" fill="${p.gB}" ${J(3.2)}/><path d="M158 26 C182 32 192 54 182 78 C174 92 158 100 144 98 C166 78 168 48 158 26 Z" fill="${p.dark}" opacity="0.36"/><path d="M118 52 C104 36 92 28 76 28 C86 44 100 54 114 58 Z M168 38 C178 22 192 12 208 12 C200 28 186 40 172 44 Z" fill="#7ab86b" ${J(2.6)}/>${sharpEyes(148, 58, 18, "#ff5a4a", 10)}<path d="M126 84 C144 94 168 92 182 80 L174 100 C154 108 134 100 126 84 Z" fill="#4a1420" ${J(2.4)}/><path d="M140 90 l5 12 l6 -10 M164 88 l4 11 l6 -9" fill="#fff" ${J(1.8)}/><path d="M182 88 C198 92 210 90 220 82 M220 82 l12 -8 M220 82 l14 2" stroke="#e84a6b" stroke-width="5" fill="none" stroke-linecap="round"/>` }),
  plant: (p) => ({ body: `<path d="M104 150 C84 176 70 196 72 216 L104 216 C104 192 110 170 120 156 Z" fill="#3a7a3a" ${J(3)}/><path d="M140 154 C156 178 172 196 190 204 L200 186 C180 170 166 150 160 134 Z" fill="#2e662e" ${J(3)}/><path d="M70 168 C42 160 24 140 22 112 C50 118 70 138 76 160 Z" fill="#57a84a" ${J(3)}/><path d="M170 162 C198 152 214 132 214 104 C188 112 170 132 164 154 Z" fill="#3f8a3a" ${J(3)}/><path d="M120 34 C138 58 140 82 128 102 C112 86 108 58 120 34 Z M72 56 C98 64 114 82 116 106 C92 100 76 82 72 56 Z M168 52 C146 64 132 84 132 108 C156 100 168 80 168 52 Z M52 104 C78 100 100 110 112 128 C88 134 64 124 52 104 Z M190 100 C164 98 144 110 134 128 C158 132 180 120 190 100 Z" fill="${p.gB}" ${J(3)}/><circle cx="92" cy="76" r="7" fill="#ffd23d"/><circle cx="152" cy="72" r="6" fill="#ffd23d"/><circle cx="70" cy="112" r="5" fill="#fff"/><circle cx="176" cy="110" r="5" fill="#fff"/><path d="M76 112 C96 92 146 92 166 114 C172 144 156 170 128 176 C98 180 74 156 72 128 Z" fill="#7a2a4a" ${J(3.2)}/><path d="M84 120 C104 108 140 108 158 122 L150 148 C128 158 102 152 88 138 Z" fill="#4a1420"/><path d="M92 118 l7 18 l8 -15 M118 112 l6 18 l8 -16 M144 118 l5 16 l8 -13 M102 150 l6 -14 l7 12 M132 152 l5 -14 l8 11" fill="#fff" ${J(1.8)}/>${sharpEyes(120, 104, 24, "#ffd23d", 9)}<path d="M84 176 C70 192 58 200 44 202 M160 178 C176 192 190 198 204 196" stroke="#3a7a3a" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="42" cy="204" r="6" fill="#a8e86b"/><circle cx="206" cy="198" r="5" fill="#a8e86b"/>` }),
  ghost: (p) => ({ float: true, body: `<path d="M66 176 C54 120 66 70 98 48 C126 30 160 44 174 76 C186 108 182 148 190 184 L164 168 L146 190 L126 170 L104 192 L86 168 L64 188 Z" fill="${p.gB}" ${J(3.2)} opacity="0.96"/><path d="M98 48 C126 30 160 44 174 76 C186 108 182 148 190 184 L164 168 C176 116 154 66 98 48 Z" fill="${p.dark}" opacity="0.28"/><ellipse cx="96" cy="76" rx="20" ry="11" fill="#fff" opacity="0.8" transform="rotate(-26 96 76)"/><path d="M66 128 C44 122 30 106 28 86 C50 92 64 106 70 122 Z M176 122 C198 114 212 98 214 78 C192 86 178 100 172 116 Z" fill="${p.light}" ${J(2.8)} opacity="0.95"/>${cuteEyes(120, 102, 24, 12)}<ellipse cx="122" cy="134" rx="13" ry="17" fill="#2a2438" ${J(2.4)}/><circle cx="82" cy="128" r="8" fill="#ff9db0" opacity="0.55"/><circle cx="162" cy="126" r="7" fill="#ff9db0" opacity="0.45"/><path d="M38 168 C30 152 34 138 46 132 C54 146 52 162 42 172 Z M202 162 C196 146 202 132 214 128 C220 142 216 158 206 166 Z" fill="#8ad8e8" opacity="0.9"/><circle cx="45" cy="150" r="4" fill="#fff"/><circle cx="208" cy="146" r="3.4" fill="#fff"/>` }),
  knight: (p) => ({ body: `<path d="M92 104 C62 122 46 158 44 210 C72 196 92 166 100 130 Z" fill="#8e2434" ${J(3)}/><path d="M96 158 C88 182 86 198 90 214 L118 214 C118 192 122 174 130 160 Z" fill="#7a8894" ${J(3)}/><path d="M142 160 C154 180 166 196 182 204 L192 188 C174 172 162 154 156 140 Z" fill="#454f58" ${J(3)}/><path d="M82 104 C104 90 144 92 160 110 C168 140 160 168 140 182 C112 192 84 180 76 154 C70 130 70 114 82 104 Z" fill="${p.gM}" ${J(3.2)}/><path d="M160 110 C168 140 160 168 140 182 C158 152 162 128 160 110 Z" fill="${p.dark}" opacity="0.4"/><path d="M86 126 C110 114 140 114 158 128 M88 152 C112 142 140 142 154 152" fill="none" stroke="#c8a24a" stroke-width="5"/><circle cx="122" cy="140" r="13" fill="#3d5a8a" ${J(2.6)}/><path d="M122 130 l4 7 l8 1 l-6 5 l2 8 l-8 -4 l-7 4 l2 -8 l-6 -5 l8 -1 Z" fill="#ffd23d"/><path d="M88 84 C88 50 108 32 132 36 C156 40 168 62 162 92 L150 112 C132 122 106 118 94 104 Z" fill="${p.gM}" ${J(3.2)}/><path d="M132 36 C156 40 168 62 162 92 L150 112 C142 117 134 119 126 118 C146 94 148 60 132 36 Z" fill="${p.dark}" opacity="0.38"/><path d="M104 42 C96 20 98 6 110 -2 C120 14 120 32 114 44 Z M146 40 C152 18 164 6 178 4 C176 24 166 40 154 46 Z" fill="#c93a3a" ${J(2.6)}/><path d="M94 78 h62" stroke="#14111a" stroke-width="13" stroke-linecap="round"/>${sharpEyes(124, 78, 19, "#7ad0e8", 9)}<path d="M104 100 h42 M112 100 v12 M126 100 v13 M140 100 v12" stroke="#14111a" stroke-width="3.4"/><path d="M156 122 C180 108 196 88 202 62" fill="none" stroke="#b8c8d4" stroke-width="16" stroke-linecap="round"/><path d="M202 62 L228 18 L238 28 L216 76 Z" fill="#f0f6fa" ${J(2.8)}/><path d="M78 128 C58 140 46 160 46 184" fill="none" stroke="#b8c8d4" stroke-width="15" stroke-linecap="round"/><path d="M24 126 C46 114 68 116 80 130 L74 198 C54 210 34 202 24 184 Z" fill="#3d5a8a" ${J(3.2)}/><path d="M52 132 v58 M34 150 h38" stroke="#c8a24a" stroke-width="7"/>` }),
  doll: (p) => ({ body: `<path d="M92 152 C80 176 74 196 78 214 L106 214 C106 192 112 172 120 158 Z" fill="#3d4a7a" ${J(3)}/><path d="M140 154 C152 176 166 194 182 202 L192 186 C174 170 162 152 156 138 Z" fill="#2e3860" ${J(3)}/><path d="M82 106 C104 92 142 94 158 112 C166 142 158 168 138 182 C110 192 84 180 76 154 C70 130 70 116 82 106 Z" fill="#8e2434" ${J(3.2)}/><path d="M82 106 C104 92 142 94 158 112 L150 134 C124 122 98 124 76 138 C72 122 74 112 82 106 Z" fill="#b03a4a"/><circle cx="104" cy="146" r="6" fill="#ffd23d" ${J(2)}/><circle cx="132" cy="146" r="6" fill="#ffd23d" ${J(2)}/><path d="M88 168 C110 178 136 178 154 166" fill="none" stroke="#ffd23d" stroke-width="5"/><path d="M84 88 C82 54 104 36 128 40 C152 44 164 66 158 94 C150 118 128 130 108 122 C90 114 84 104 84 88 Z" fill="#f6e2c9" ${J(3.2)}/><path d="M128 40 C152 44 164 66 158 94 C152 112 140 124 124 126 C144 100 146 66 128 40 Z" fill="#d8b48a" opacity="0.55"/><path d="M88 62 C104 42 140 40 158 60 L150 74 C130 60 106 60 92 76 Z" fill="#3d4a7a" ${J(2.8)}/><circle cx="104" cy="92" r="11" fill="#14111a"/><circle cx="140" cy="94" r="9" fill="#14111a"/><circle cx="101" cy="88" r="3.4" fill="#fff"/><circle cx="137" cy="90" r="3" fill="#fff"/><path d="M104 92 h.1 M140 94 h.1" stroke="#fff" stroke-width="2"/><path d="M106 114 Q122 124 140 112" fill="none" stroke="#8e2434" stroke-width="4" stroke-linecap="round"/><path d="M112 118 v8 M126 120 v8" stroke="#14111a" stroke-width="2.4"/><circle cx="88" cy="108" r="7" fill="#ff9db0" opacity="0.65"/><circle cx="154" cy="106" r="6" fill="#ff9db0" opacity="0.55"/><path d="M78 126 C56 136 44 156 44 180" fill="none" stroke="#e8c9a8" stroke-width="14" stroke-linecap="round"/><circle cx="44" cy="184" r="11" fill="#f6e2c9" ${J(2.6)}/><path d="M156 124 C180 112 194 94 198 70" fill="none" stroke="#d8b48a" stroke-width="14" stroke-linecap="round"/><circle cx="200" cy="66" r="11" fill="#f6e2c9" ${J(2.6)}/><path d="M200 66 L226 38" stroke="#eaf4f8" stroke-width="7" stroke-linecap="round"/><path d="M226 38 l10 -12 l4 16 Z" fill="#f0f6fa" ${J(2.4)}/><path d="M122 40 C122 24 132 12 146 8" fill="none" stroke="#c8a24a" stroke-width="3"/><circle cx="148" cy="8" r="5" fill="#ffd23d"/>` }),
  cultist: (p) => ({ body: `<path d="M76 120 C62 156 56 188 62 216 L178 216 C182 184 174 148 156 118 C132 100 98 100 76 120 Z" fill="${p.gB}" ${J(3.2)}/><path d="M156 118 C174 148 182 184 178 216 L146 216 C158 178 160 142 156 118 Z" fill="${p.dark}" opacity="0.45"/><path d="M76 120 C98 100 132 100 156 118 L148 140 C124 126 100 126 82 140 Z" fill="${p.accent2}" opacity="0.85"/><path d="M92 150 C110 160 134 160 150 148 M88 184 C112 196 140 196 160 182" fill="none" stroke="#c8a24a" stroke-width="5"/><path d="M84 96 C80 56 102 32 128 34 C154 36 170 60 164 98 C156 124 136 138 116 132 C96 126 86 116 84 96 Z" fill="${p.dark}" ${J(3.2)}/><path d="M96 92 C98 62 114 48 130 52 C148 56 156 76 150 100 C142 118 124 126 110 116 C100 108 96 102 96 92 Z" fill="#14111a"/><circle cx="112" cy="86" r="6" fill="#ffd23d"/><circle cx="140" cy="88" r="5.4" fill="#ffd23d"/><circle cx="110" cy="84" r="2" fill="#fff"/><circle cx="138" cy="86" r="1.8" fill="#fff"/><path d="M84 96 C104 78 142 76 164 98 L154 112 C132 96 104 96 90 110 Z" fill="${p.base}"/><path d="M152 132 C176 122 190 104 196 82" fill="none" stroke="${p.base}" stroke-width="16" stroke-linecap="round"/><path d="M196 82 L210 22" stroke="#7a4a26" stroke-width="9" stroke-linecap="round"/><circle cx="212" cy="16" r="15" fill="${p.accent}" ${J(2.8)}/><circle cx="206" cy="10" r="5" fill="#fff" opacity="0.85"/><path d="M80 136 C60 148 48 168 48 192" fill="none" stroke="${p.dark}" stroke-width="15" stroke-linecap="round"/><circle cx="48" cy="196" r="10" fill="#e8c9a8" ${J(2.6)}/>` }),
  eye: (p) => ({ float: true, body: `<path d="M72 104 C44 82 20 72 2 76 C16 94 20 110 16 126 C34 116 52 118 66 128 Z" fill="#3a2a52" ${J(3)}/><path d="M170 100 C196 74 218 60 238 60 C228 80 226 98 232 114 C214 102 196 104 182 116 Z" fill="#4a3566" ${J(3)}/><path d="M84 158 C66 178 54 196 54 214 M158 158 C176 178 188 196 188 214" stroke="#4a3566" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M52 118 C52 74 84 44 122 44 C162 44 192 76 190 120 C188 160 158 186 120 186 C82 186 52 160 52 118 Z" fill="#f6f2e8" ${J(3.4)}/><path d="M122 44 C162 44 192 76 190 120 C188 160 158 186 120 186 C160 150 168 88 122 44 Z" fill="#f6f2e8" opacity="0.65"/><path d="M66 82 C84 96 96 104 108 108 M70 154 C88 140 100 132 110 128 M176 80 C160 94 148 102 138 106 M172 152 C156 138 144 130 134 126" stroke="#e84a6b" stroke-width="3.4" fill="none" opacity="0.75"/><circle cx="122" cy="116" r="42" fill="${p.accent}" ${J(3)}/><circle cx="122" cy="116" r="27" fill="#7a1e2e"/><ellipse cx="124" cy="116" rx="11" ry="22" fill="#14111a"/><circle cx="108" cy="98" r="9" fill="#fff"/><circle cx="140" cy="136" r="5" fill="#fff" opacity="0.8"/><path d="M72 66 C96 48 148 48 172 68" fill="none" stroke="#3a2a52" stroke-width="9" stroke-linecap="round"/>` }),
};

function overlaysFor(enemy, p) {
  const text = `${enemy?.name || ""} ${enemy?.tag || ""} ${enemy?.id || enemy?.defId || ""}`;
  let out = "";
  if (/毒|腐食|薬液|瘴気|寄生|poison|spore|parasite|leech/.test(text)) {
    out += `<g class="mon-overlay"><circle cx="50" cy="88" r="11" fill="#71803a" opacity="0.88" ${S(3)}/>
      <circle cx="192" cy="72" r="8" fill="#642b52" opacity="0.88" ${S(3)}/>
      <path d="M64 48 q12 18 0 28 q-12 -10 0 -28 Z" fill="#7d8a48" ${S(3)}/>
      <path d="M182 108 q10 14 0 22 q-10 -8 0 -22 Z" fill="#71803a" ${S(2.8)}/>
      <circle cx="46" cy="84" r="3.4" fill="#d8d2c2"/></g>`;
  }
  if (/灼熱|炎|炉|熱|紅蓮|lava|heat|flame/.test(text)) {
    out += `<g class="mon-overlay">${hornPair(120, 56, 44, 42, "#9e4a24")}
      <path d="M34 154 Q16 128 32 100 Q38 122 50 128 Q36 140 42 160 Z" fill="#8a3d1d" ${S(3)}/>
      <path d="M206 154 Q224 128 208 100 Q202 122 190 128 Q204 140 198 160 Z" fill="#9e4a24" ${S(3)}/>
      <circle cx="44" cy="84" r="4" fill="#9a7434"/><circle cx="198" cy="76" r="3.4" fill="#9a7434"/></g>`;
  }
  if (/凍|氷|吹雪|frost|ice|frozen/.test(text)) {
    out += `<g class="mon-overlay"><path d="M52 100 L34 48 L64 76 L60 34 L86 86 Z" fill="#91aeb5" ${S(3.4)}/>
      <path d="M188 100 L206 48 L176 76 L180 34 L154 86 Z" fill="#5f8794" ${S(3.4)}/>
      <path d="M120 28 l10 22 l-10 16 l-10 -16 Z" fill="#b7c2c2" ${S(3)}/>
      <path d="M46 70 l14 10 M194 70 l-14 10" stroke="#d8d2c2" stroke-width="2.6" opacity="0.7"/></g>`;
  }
  if (/封印|刻印|忘却|剥離|混乱|律法|幾何学|seal|sigil|law/.test(text)) {
    const talisman = (x, y, rot) => `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - 13}" y="${y - 26}" width="26" height="52" fill="#cfc3a4" ${S(3)}/>
      <path d="M${x - 7} ${y - 16} h14 M${x} ${y - 16} v24 M${x - 7} ${y + 14} h14 M${x - 5} ${y - 4} l10 10 M${x + 5} ${y - 4} l-10 10" stroke="#7d1f2d" stroke-width="3.2"/></g>`;
    out += `<g class="mon-overlay">${talisman(38, 120, -12)}${talisman(204, 110, 14)}</g>`;
  }
  if ((enemy?.maxArmor || 0) >= 2 || /装甲2|重装甲|鉄壁/.test(text)) {
    out += `<g class="mon-overlay"><path d="M80 62 Q120 42 160 62 L152 86 Q120 72 88 86 Z" fill="${p.gM}" ${S(4)}/>
      ${rivets([[98, 64], [120, 58], [142, 64]], "#39415a")}
      <path d="M30 158 h36 v34 h-36 Z M174 158 h36 v34 h-36 Z" fill="${p.gM}" ${S(3.6)}/>
      ${rivets([[38, 166], [58, 166], [182, 166], [202, 166]], "#39415a")}
      ${scratches(36, 172, "#d8d2c2", 0.4)}</g>`;
  }
  return out;
}

// ---- 素体割り当て（名称・タグ・IDのキーワード判定） -------------------------
const FORM_RULES = [
  ["drone", /ドローン|偵察機|監視機|追尾機|drone/],
  ["turret", /砲台|自動銃|ガトリング|輸送車|大砲|turret|gatling|cannon|auto_gun/],
  ["crab", /甲殻兵|蟹|crab/],
  ["dragon", /翼竜|竜|wyvern|dragon/],
  ["serpent", /大蛇|触手|這い寄り|蛭|serpent|tentacle|leech/],
  ["plant", /薬液花|花の|根守|菌|女王|flower|root|queen|mycelium/],
  ["insect", /甲殻|蠍|蟲|beetle|scorpion|parasite/],
  ["beast", /猟犬|群狼|魔獣|獣|トカゲ|亀|hound|wolf|beast|lizard|turtle/],
  ["bat", /蝙蝠|翼魔|名無しの群れ|bat/],
  ["elemental", /氷精|精霊|吹雪|sprite|elemental|cyclone/],
  ["ghost", /亡霊|亡者|幽霊|徘徊者|影|写し身|残影|幻影|wraith|shade|phantom|shadow|mirror_blank/],
  ["eye", /監視者|幸福喰らい|watcher|dream_eater/],
  ["slime", /残滓|粘|remnant|slime/],
  ["grimoire", /記録|書庫|法典|archive|registry/],
  ["skeleton", /英霊兵|亡霊兵|骸|sailor|miner|soldier/],
  ["doll", /人形|傀儡|doll|puppet/],
  ["golem", /巨像|巨躯|石像|鋳像|守護者|ゴーレム|機械|golem|statue|guardian|machine/],
  ["cultist", /魔術兵/],
  ["goblin", /斥候|投石|従兵|scout|slinger|slave/],
  ["knight", /騎士|守衛|執行兵|番人|警備兵|兵|knight|warden|guard|enforcer|keeper/],
  ["cultist", /魔術兵|魔術|祭司|管理者|主任|劇場|支配人|渡し守|結界工|審判|長|priest|keeper|director|mayor|chief|judge|ferryman|worker|elder|inquisitor/],
];
export function monsterFormOf(enemy) {
  const text = `${enemy?.id || enemy?.defId || ""} ${enemy?.name || ""} ${enemy?.tag || ""}`;
  for (const [form, re] of FORM_RULES) if (re.test(text)) return form;
  return MONSTER_FORM_IDS[hashOf(text) % MONSTER_FORM_IDS.length];
}

// ---- 章ボス専用造形 ---------------------------------------------------------
function bossWrap(auraColor, inner, accent2) {
  return {
    aura: `<circle cx="120" cy="120" r="114" fill="url(#gR${curUid})"/>${demonAura(auraColor)}${magicCircle(120, 118, 84, auraColor, accent2)}`,
    body: inner.body, weapon: inner.weapon || "", eyes: inner.eyes || "",
  };
}
const BOSSES = {
  boss_halphas: () => { // ハルファス: 工兵長・砲腕の重騎士
    const p = enrich(CHAPTER_PALETTES[1]);
    return bossWrap("#9e4a24", {
      body: `${cape(p, "#2e2119", 98)}
        <path d="M72 130 L168 130 L182 222 L58 222 Z" fill="${p.gM}" ${S(4.6)}/>
        ${shadePath("M72 130 L104 130 L96 222 L58 222 Z", p, 0.42)}
        <path d="M72 130 h96 l5 28 h-106 Z" fill="${p.gD}"/>
        <path d="M120 158 v64 M78 186 h84" stroke="${p.dark}" stroke-width="4.4" opacity="0.6"/>
        <circle cx="120" cy="184" r="18" fill="${p.gA}" ${S(4)}/><circle cx="120" cy="184" r="8" fill="#cfc3a4"/>
        ${rivets([[84, 142], [156, 142], [82, 212], [158, 212]], "#39415a")}
        ${scratches(138, 164, "#d8d2c2", 0.4)}
        <path d="M44 116 L74 104 L84 136 L54 152 Z" fill="${p.gM}" ${S(4.2)}/>
        <circle cx="62" cy="128" r="13" fill="${p.gA}" ${S(3.4)}/>
        <path d="M80 94 Q82 42 120 40 Q158 42 160 94 L151 132 L89 132 Z" fill="${p.gM}" ${S(4.6)}/>
        <path d="M80 72 L34 44 L58 98 Z M160 72 L206 44 L182 98 Z" fill="${p.gD}" ${S(4)}/>
        <path d="M120 40 V132" stroke="${p.dark}" stroke-width="3.6" opacity="0.55"/>
        <rect x="86" y="90" width="68" height="16" rx="8" fill="#10121a"/>
        <path d="M94 118 h52 M104 118 v13 M120 118 v15 M136 118 v13" stroke="${p.dark}" stroke-width="4.4" stroke-linecap="round"/>
        ${rim("M86 74 Q94 46 118 42", "#d8d2c2", 3.2, 0.65)}`,
      weapon: `<g class="mon-weapon"><rect x="166" y="100" width="70" height="38" rx="13" fill="${p.gD}" ${S(4.6)}/>
        <rect x="222" y="92" width="16" height="54" rx="6" fill="#10121a"/>
        <circle cx="230" cy="119" r="9.5" fill="#8a3d1d"/>
        <path d="M176 104 h48" stroke="#d8d2c2" stroke-width="3.6" opacity="0.35" stroke-linecap="round"/>
        ${rivets([[182, 128], [214, 128]], "#8d96a3")}
        <path d="M178 138 l-8 84 h38 l-4 -84 Z" fill="${p.gM}" ${S(4)}/></g>`,
      eyes: `<g class="mon-eyes"><circle cx="102" cy="98" r="6" fill="#8a3d1d"/><circle cx="138" cy="98" r="6" fill="#8a3d1d"/></g>`,
    }, "#e8b93d");
  },
  boss_forneus: () => { // エリゴス: 予見の軍師・霧のフードと幾何学の駒
    const p = enrich(CHAPTER_PALETTES[2]);
    return bossWrap("#276b5d", {
      body: `<path d="M50 222 Q42 126 78 98 L162 98 Q198 126 190 222 L158 204 L132 224 L110 204 L82 222 Z" fill="${p.gD}" ${S(4.6)}/>
        <path d="M74 118 Q66 170 74 214 M166 118 Q174 170 166 214" fill="none" stroke="#000000" stroke-width="6" opacity="0.35" stroke-linecap="round"/>
        <path d="M92 126 L120 206 L148 126 L134 114 L120 154 L106 114 Z" fill="${p.gA}" opacity="0.92"/>
        <polygon points="120,168 134,188 120,208 106,188" fill="none" stroke="#7d8a48" stroke-width="4.4"/>
        <path d="M64 108 Q54 32 120 28 Q186 32 176 108 Q148 78 120 82 Q92 78 64 108 Z" fill="${p.gB}" ${S(4.6)}/>
        <path d="M80 62 Q94 38 120 36 Q102 56 98 86 Q84 82 80 62 Z" fill="${p.light}" opacity="0.45"/>
        <ellipse cx="120" cy="100" rx="39" ry="38" fill="#0e1e28"/>
        <path d="M84 50 Q120 32 156 50" fill="none" stroke="#7d8a48" stroke-width="5" stroke-linecap="round"/>
        <path d="M96 126 q24 14 48 0" fill="none" stroke="#276b5d" stroke-width="4" opacity="0.7" stroke-linecap="round"/>
        ${rim("M72 76 Q84 40 116 32", "#d8d2c2", 3, 0.5)}`,
      weapon: `<g class="mon-weapon"><polygon points="32,70 54,106 10,106" fill="${p.gA}" ${S(3.6)}/>
        <rect x="188" y="54" width="32" height="32" fill="none" stroke="#7d8a48" stroke-width="6.4" transform="rotate(18 204 70)"/>
        <circle cx="40" cy="152" r="14" fill="none" stroke="#276b5d" stroke-width="6.4"/>
        <polygon points="206,138 224,170 188,170" fill="#7d8a48" ${S(3.6)}/>
        <circle cx="32" cy="88" r="4" fill="#d8d2c2" opacity="0.85"/></g>`,
      eyes: eyesGlow(120, 98, 18, "#276b5d", 16),
    }, "#7d8a48");
  },
  boss_buer: () => { // バティン: 剪定官・巨大鋏と毒花の冠
    const p = enrich(CHAPTER_PALETTES[3]);
    return bossWrap("#71803a", {
      body: `<path d="M56 222 Q48 138 84 110 L156 110 Q192 138 184 222 L150 206 L124 224 L98 206 Z" fill="${p.gD}" ${S(4.6)}/>
        <path d="M74 128 Q66 176 74 214 M166 128 Q174 176 166 214" fill="none" stroke="#000000" stroke-width="6" opacity="0.35" stroke-linecap="round"/>
        <path d="M88 134 Q120 116 152 134 L146 202 Q120 188 94 202 Z" fill="${p.gB}" ${S(4.2)}/>
        ${scales(120, 146, 4, 3, 22, p.dark, 0.3)}
        <circle cx="120" cy="166" r="16" fill="${p.gA}" ${S(4)}/><circle cx="120" cy="166" r="6.4" fill="#d8d2c2"/>
        <path d="M88 96 Q90 56 120 54 Q150 56 152 96 Q150 122 134 130 L106 130 Q90 122 88 96 Z" fill="#e2efc8" ${S(4.4)}/>
        ${Array.from({ length: 8 }, (_, i) => {
          const a = Math.PI * (0.04 + i * 0.13);
          const x = 120 + Math.cos(a) * 58, y = 76 - Math.sin(a) * 46;
          return `<path d="M120 70 Q${((120 + x) / 2).toFixed(0)} ${(y - 12).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)} Q${((120 + x) / 2 + (x > 120 ? 12 : -12)).toFixed(0)} ${(y + 15).toFixed(0)} 120 70 Z" fill="${i % 2 ? "#642b52" : "#71803a"}" ${S(3.2)}/>`;
        }).join("")}
        ${cracks(["M100 70 l10 12 l-7 10"], "#7a9a54", 0.6)}
        ${maw(120, 118, 23, 11)}`,
      weapon: `<g class="mon-weapon"><path d="M180 202 L232 58 L244 50 L208 176 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M198 210 L148 88 L138 80 L180 192 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M224 76 q-16 52 -26 96 M158 104 q12 44 22 80" fill="none" stroke="${p.dark}" stroke-width="3.2" opacity="0.55"/>
        <circle cx="194" cy="192" r="11.5" fill="#642b52" ${S(3.6)}/>
        <circle cx="34" cy="98" r="12" fill="#71803a" opacity="0.9"/><circle cx="50" cy="66" r="8" fill="#642b52" opacity="0.9"/>
        <circle cx="30" cy="94" r="3.4" fill="#d8d2c2"/></g>`,
      eyes: eyesReal(120, 94, 19, 10, "#642b52"),
    }, "#642b52");
  },
  boss_gaap: () => { // アンドラス: 狂乱の獣人・炎の鬣と双爪
    const p = enrich(CHAPTER_PALETTES[4]);
    return bossWrap("#e85a24", {
      body: `<path d="M120 14 Q146 52 188 66 Q166 88 196 108 Q166 114 178 146 Q148 130 140 160 L100 160 Q92 130 62 146 Q74 114 44 108 Q74 88 52 66 Q94 52 120 14 Z" fill="#9e4a24" ${S(4.6)}/>
        <path d="M120 44 Q140 76 166 90 Q148 104 162 128 Q140 116 132 140 L108 140 Q100 116 78 128 Q92 104 74 90 Q100 76 120 44 Z" fill="#8a3d1d"/>
        <path d="M120 74 Q134 96 148 106 Q136 116 142 132 L98 132 Q104 116 92 106 Q106 96 120 74 Z" fill="#9a7434" opacity="0.9"/>
        <path d="M90 104 Q92 70 120 68 Q148 70 150 104 Q148 130 132 138 L108 138 Q92 130 90 104 Z" fill="${p.gB}" ${S(4.4)}/>
        ${hornPair(120, 78, 34, 48, "#b8ab8d")}
        <path d="M74 152 L166 152 L180 222 L60 222 Z" fill="${p.gD}" ${S(4.6)}/>
        <path d="M90 170 q30 -15 60 0 M94 194 q26 -13 52 0" fill="none" stroke="#7d1f2d" stroke-width="6.4" stroke-linecap="round"/>
        ${furTufts(120, 158, 44, 7, p.dark, 18, Math.PI * 0.15, Math.PI * 0.85)}
        ${maw(120, 122, 24, 12)}`,
      weapon: `<g class="mon-weapon"><path d="M56 168 Q12 176 6 218 Q36 204 50 218 Q50 190 72 182 Z" fill="#b8ab8d" ${S(4)}/>
        <path d="M184 168 Q228 176 234 218 Q204 204 190 218 Q190 190 168 182 Z" fill="#b8ab8d" ${S(4)}/>
        <path d="M24 200 q14 -8 26 -4 M216 200 q-14 -8 -26 -4" fill="none" stroke="#b09a6e" stroke-width="3.4"/></g>`,
      eyes: eyesGlow(120, 102, 19, "#9a7434", 15),
    }, "#8a3d1d");
  },
  boss_gremory: () => { // マルファス: 鋳造官・溶融るつぼ鎧と大槌
    const p = enrich(CHAPTER_PALETTES[5]);
    return bossWrap("#9e4a24", {
      body: `${cape(p, "#2c303c", 102)}
        <path d="M68 126 L172 126 L188 222 L52 222 Z" fill="${p.gM}" ${S(4.6)}/>
        ${shadePath("M68 126 L102 126 L94 222 L52 222 Z", p, 0.42)}
        <path d="M90 148 h60 l-9 54 h-42 Z" fill="#1d212e" ${S(4.2)}/>
        <path d="M97 157 h46 l-6 34 h-34 Z" fill="#9e4a24"/>
        <path d="M103 168 q17 -11 34 0 M106 184 q14 -8 28 0" fill="none" stroke="#9a7434" stroke-width="6" stroke-linecap="round"/>
        <path d="M84 196 q6 12 2 22 M156 196 q-6 12 -2 22" fill="none" stroke="#9e4a24" stroke-width="6" stroke-linecap="round"/>
        ${rivets([[80, 138], [160, 138], [78, 212], [162, 212]], "#39415a")}
        <path d="M42 114 L72 102 L82 134 L52 150 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M198 114 L168 102 L158 134 L188 150 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M80 94 Q82 44 120 42 Q158 44 160 94 L151 128 L89 128 Z" fill="${p.gM}" ${S(4.6)}/>
        <path d="M120 42 V14 M94 24 h52" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/>
        <path d="M120 42 V128" stroke="${p.dark}" stroke-width="3.6" opacity="0.55"/>
        <rect x="87" y="90" width="66" height="15" rx="7" fill="#10121a"/>
        <path d="M95 116 h50" stroke="${p.dark}" stroke-width="4.4" stroke-linecap="round"/>
        ${scratches(132, 64, "#d8d2c2", 0.45)}
        ${rim("M86 72 Q94 46 118 43", "#d8d2c2", 3.2, 0.65)}`,
      weapon: `<g class="mon-weapon"><path d="M198 222 L208 116" stroke="#4a3220" stroke-width="11" stroke-linecap="round"/>
        <path d="M198 222 L208 116" stroke="#6e4c2e" stroke-width="4" stroke-linecap="round"/>
        <rect x="172" y="60" width="66" height="48" rx="8" fill="${p.gD}" ${S(4.6)}/>
        <rect x="183" y="71" width="44" height="26" fill="#9e4a24"/>
        <path d="M189 84 h32" stroke="#9a7434" stroke-width="6" stroke-linecap="round"/>
        ${rivets([[180, 68], [230, 68], [180, 100], [230, 100]], "#8d96a3")}</g>`,
      eyes: `<g class="mon-eyes"><circle cx="103" cy="97" r="6" fill="#9a7434"/><circle cx="137" cy="97" r="6" fill="#9a7434"/></g>`,
    }, "#9a7434");
  },
  boss_andras: () => { // フォルネウス: 深海の侯爵・鰭と三叉槍と魔氷
    const p = enrich(CHAPTER_PALETTES[6]);
    return bossWrap("#38636b", {
      body: `<path d="M68 108 Q16 82 6 26 Q52 46 78 80 Q92 52 98 88 Q90 104 96 124 Z" fill="${p.gD}" ${S(4.2)}/>
        <path d="M172 108 Q224 82 234 26 Q188 46 162 80 Q148 52 142 88 Q150 104 144 124 Z" fill="${p.gD}" ${S(4.2)}/>
        <path d="M70 104 Q38 86 24 52 Q56 70 76 92 Z" fill="#38636b" opacity="0.5"/>
        <path d="M170 104 Q202 86 216 52 Q184 70 164 92 Z" fill="#38636b" opacity="0.5"/>
        <path d="M74 136 L166 136 L182 222 L58 222 Z" fill="${p.gB}" ${S(4.6)}/>
        ${shadePath("M74 136 L106 136 L98 222 L58 222 Z", p, 0.42)}
        ${scales(120, 150, 5, 4, 24, p.dark, 0.32)}
        <path d="M88 196 q32 -16 64 0" fill="none" stroke="#38636b" stroke-width="6" stroke-linecap="round"/>
        <path d="M90 98 Q92 58 120 56 Q148 58 150 98 Q148 124 132 132 L108 132 Q92 124 90 98 Z" fill="${p.light}" ${S(4.4)}/>
        <path d="M88 76 L56 36 L100 58 Z M152 76 L184 36 L140 58 Z" fill="#38636b" ${S(4)}/>
        <path d="M120 56 L134 22 L148 56 Q120 44 92 56 L106 22 Z" fill="${p.gD}" ${S(3.6)}/>
        <path d="M98 112 q22 10 44 0" fill="none" stroke="${p.dark}" stroke-width="4" opacity="0.6"/>
        ${rim("M96 74 Q106 58 122 57", "#d8d2c2", 3, 0.6)}
        ${maw(120, 118, 21, 11)}`,
      weapon: `<g class="mon-weapon"><path d="M208 222 L202 94" stroke="#a8c8dc" stroke-width="9" stroke-linecap="round"/>
        <path d="M202 94 V40 M178 94 V54 M226 94 V54 M178 94 h48" fill="none" stroke="#b7c2c2" stroke-width="8" stroke-linecap="round"/>
        <path d="M202 40 l-9 -20 l9 -13 l9 13 Z" fill="#38636b" ${S(3)}/>
        <path d="M178 54 l-7 -14 l7 -9 l7 9 Z M226 54 l-7 -14 l7 -9 l7 9 Z" fill="#5f8794" ${S(2.8)}/></g>`,
      eyes: eyesGlow(120, 96, 18, "#38636b", 15),
    }, "#9a7de0");
  },
  boss_asmodeus: () => { // キマリス: 黒鉄の重騎士将・戦馬の影と大槍
    const p = enrich(CHAPTER_PALETTES[7]);
    return bossWrap("#8a6a2f", {
      body: `<path d="M26 200 Q16 140 58 122 L84 92 L104 120 Q152 104 182 136 L212 124 L200 160 Q220 196 200 218 L170 218 L162 184 L82 184 L74 218 L44 218 Q30 212 26 200 Z" fill="#1a1f2c" opacity="0.94" ${S(4)}/>
        <path d="M84 92 Q96 76 116 78 L104 104 Z" fill="#1a1f2c"/>
        <circle cx="200" cy="138" r="5" fill="#8e2434"/>
        <path d="M58 196 q10 -8 22 -4 M162 196 q12 -6 24 0" fill="none" stroke="#39415a" stroke-width="5" stroke-linecap="round"/>
        ${cape(p, "#5e1220", 94)}
        <path d="M78 128 L162 128 L176 222 L64 222 Z" fill="#2e3648" ${S(4.6)}/>
        ${shadePath("M78 128 L108 128 L100 222 L64 222 Z", p, 0.5)}
        <path d="M120 128 v94 M82 164 h76" stroke="#171c28" stroke-width="4.4" opacity="0.7"/>
        <polygon points="120,144 140,166 120,190 100,166" fill="${p.gA}" ${S(3.6)}/>
        <circle cx="120" cy="166" r="6" fill="#d8d2c2" opacity="0.85"/>
        ${rivets([[88, 138], [152, 138], [86, 212], [154, 212]], "#8a97a8")}
        <path d="M80 92 Q82 42 120 40 Q158 42 160 92 L152 130 L88 130 Z" fill="#39415a" ${S(4.6)}/>
        ${hornPair(120, 56, 33, 56, "#8d96a3")}
        <path d="M120 40 V130" stroke="#171c28" stroke-width="3.6" opacity="0.7"/>
        <rect x="87" y="88" width="66" height="15" rx="7" fill="#0a0c12"/>
        <path d="M95 114 h50 M105 114 v13 M120 114 v15 M135 114 v13" stroke="#171c28" stroke-width="4.4" stroke-linecap="round"/>
        ${scratches(134, 62, "#a7abb0", 0.4)}
        ${rim("M86 70 Q94 44 118 41", "#a7abb0", 3.2, 0.55)}`,
      weapon: `<g class="mon-weapon"><path d="M198 222 L190 68" stroke="#6e5226" stroke-width="10" stroke-linecap="round"/>
        <path d="M190 68 L176 16 L198 2 L202 56 Z" fill="${p.gM}" ${S(4)}/>
        <path d="M190 82 q34 4 40 32 q-22 -8 -40 -2 Z" fill="#8e2434" ${S(3.6)}/>
        <path d="M196 92 q16 4 24 14" fill="none" stroke="#8e1626" stroke-width="3.6"/></g>`,
      eyes: `<g class="mon-eyes"><circle cx="103" cy="95" r="6" fill="#8e2434"/><circle cx="137" cy="95" r="6" fill="#8e2434"/></g>`,
    }, "#8e2434");
  },
  boss_belial: () => { // パイモン: 冠の魔王・浮遊双刃と秤
    const p = enrich(CHAPTER_PALETTES[8]);
    return bossWrap("#4d3566", {
      body: `${cape(p, "#381e56", 96)}
        <path d="M76 132 L164 132 L178 222 L62 222 Z" fill="${p.gM}" ${S(4.6)}/>
        ${shadePath("M76 132 L106 132 L98 222 L62 222 Z", p, 0.42)}
        <path d="M94 150 h52 M120 150 v46" stroke="#5e471c" stroke-width="7" stroke-linecap="round"/>
        <path d="M82 196 h38 l-19 20 Z M120 196 h38 l-19 20 Z" fill="#4d3566" ${S(3.6)}/>
        <path d="M90 188 l11 8 l11 -8 M128 188 l11 8 l11 -8" fill="none" stroke="#5e471c" stroke-width="3.4"/>
        ${rivets([[86, 142], [154, 142]], "#39415a")}
        <path d="M90 98 Q92 60 120 58 Q148 60 150 98 Q148 124 132 132 L108 132 Q92 124 90 98 Z" fill="#b8ab8d" ${S(4.4)}/>
        <path d="M80 76 L72 28 L100 54 L120 18 L140 54 L168 28 L160 76 Q120 60 80 76 Z" fill="${p.gA}" ${S(4.6)}/>
        <circle cx="94" cy="58" r="6.4" fill="#7d1f2d"/><circle cx="120" cy="46" r="7.4" fill="#4d3566"/><circle cx="146" cy="58" r="6.4" fill="#38636b"/>
        <path d="M92 84 Q84 116 90 140 M148 84 Q156 116 150 140" fill="none" stroke="#2c2438" stroke-width="9" stroke-linecap="round"/>
        ${maw(120, 118, 20, 10)}`,
      weapon: `<g class="mon-weapon">
        <path d="M38 154 L20 68 L36 54 L52 140 Z" fill="#9aa3a8" ${S(3.6)}/><rect x="27" y="150" width="28" height="9" rx="4" fill="${p.gA}" ${S(3)}/>
        <path d="M202 154 L220 68 L204 54 L188 140 Z" fill="#9aa3a8" ${S(3.6)}/><rect x="185" y="150" width="28" height="9" rx="4" fill="${p.gA}" ${S(3)}/>
        <path d="M58 202 L42 140 L54 130 L68 192 Z" fill="#6b5a78" ${S(3.6)}/>
        <path d="M182 202 L198 140 L186 130 L172 192 Z" fill="#6b5a78" ${S(3.6)}/></g>`,
      eyes: eyesGlow(120, 98, 17, "#4d3566", 14),
    }, "#8a6a2f");
  },
  boss_bael: () => { // ベリアル: 堕天将・黒翼と業火の亀裂
    const p = enrich(CHAPTER_PALETTES[9]);
    return bossWrap("#8e2434", {
      body: `${featherWing(-1, "#232838", "#141824")}${featherWing(1, "#232838", "#141824")}
        <path d="M74 134 L166 134 L182 222 L58 222 Z" fill="#2e3648" ${S(4.6)}/>
        ${shadePath("M74 134 L104 134 L96 222 L58 222 Z", p, 0.5)}
        <path d="M92 150 l18 22 l-14 24 M148 148 l-16 24 l14 22 M120 166 v38" fill="none" stroke="#9e4a24" stroke-width="6.4" stroke-linecap="round"/>
        <path d="M92 150 l18 22 l-14 24 M148 148 l-16 24 l14 22" fill="none" stroke="#9a7434" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>
        <circle cx="120" cy="158" r="14" fill="#8e2434" ${S(3.6)}/><circle cx="120" cy="158" r="5.4" fill="#9a7434"/>
        <path d="M44 122 L74 108 L84 140 L54 156 Z" fill="#2e3648" ${S(4.2)}/>
        <path d="M90 98 Q92 58 120 56 Q148 58 150 98 Q148 124 132 132 L108 132 Q92 124 90 98 Z" fill="#e2d4ba" ${S(4.4)}/>
        ${hornPair(120, 68, 33, 52, "#141824")}
        <path d="M86 82 Q120 62 154 82 L147 104 Q120 88 93 104 Z" fill="#2e3648" ${S(3.6)}/>
        ${cracks(["M100 76 l10 12 l-7 10"], "#8a7a5c", 0.6)}
        ${maw(120, 118, 22, 12)}`,
      weapon: `<g class="mon-weapon"><path d="M200 222 L212 92 L230 74 L226 140 L214 222 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M214 106 q10 46 2 94" fill="none" stroke="#9e4a24" stroke-width="6.4" stroke-linecap="round"/>
        <path d="M214 106 q10 46 2 94" fill="none" stroke="#9a7434" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="194" y="152" width="36" height="10" rx="5" fill="#8e2434" ${S(3)}/></g>`,
      eyes: eyesGlow(120, 100, 18, "#8e2434", 15),
    }, "#9e4a24");
  },
  boss_nameless_king: () => { // アスモダイ: 白紙の刻印を背負う魔神王
    const p = enrich(CHAPTER_PALETTES[10]);
    return bossWrap("#8a6a2f", {
      body: `${featherWing(-1, "#b8b0a0", "#c9c2ae")}${featherWing(1, "#b8b0a0", "#c9c2ae")}
        <path d="M84 146 Q32 146 12 106 Q54 114 84 128 Z" fill="#1c1a26" ${S(4)}/>
        <path d="M156 146 Q208 146 228 106 Q186 114 156 128 Z" fill="#1c1a26" ${S(4)}/>
        ${cape(p, "#1c1a26", 102)}
        <path d="M76 132 L164 132 L180 222 L60 222 Z" fill="#e6e0d0" ${S(4.6)}/>
        ${shadePath("M76 132 L106 132 L98 222 L60 222 Z", p, 0.45)}
        <path d="M120 132 v90 M80 166 h80" stroke="#a39a86" stroke-width="4" opacity="0.7"/>
        <polygon points="120,146 142,176 120,208 98,176" fill="none" stroke="#8e2434" stroke-width="6.4"/>
        <path d="M102 196 L138 158" stroke="#1c1a26" stroke-width="7.4" stroke-linecap="round"/>
        <circle cx="120" cy="176" r="7" fill="#8a6a2f"/>
        <path d="M90 96 Q92 56 120 54 Q148 56 150 96 Q148 122 132 130 L108 130 Q92 122 90 96 Z" fill="#cfc3a4" ${S(4.4)}/>
        <path d="M82 76 Q120 52 158 76 L150 98 Q120 80 90 98 Z" fill="#1c1a26"/>
        <polygon points="120,14 138,38 120,64 102,38" fill="#d8d2c2" stroke="#8a6a2f" stroke-width="4.4"/>
        <polygon points="120,26 130,38 120,52 110,38" fill="#8e2434"/>
        ${maw(120, 116, 18, 9)}`,
      weapon: `<g class="mon-weapon"><polygon points="30,172 52,200 28,212 14,188" fill="#d8d2c2" ${S(3.6)}/>
        <polygon points="210,172 226,188 212,212 188,200" fill="#d8d2c2" ${S(3.6)}/>
        <polygon points="48,48 64,68 44,78 34,58" fill="#8a6a2f" ${S(3.2)}/>
        <polygon points="192,48 206,58 196,78 176,68" fill="#8e2434" ${S(3.2)}/></g>`,
      eyes: eyesGlow(120, 98, 17, "#8e2434", 14),
    }, "#8e2434");
  },
  enemy_leon: () => { // レオン: 刻印兵・割れた仮面の騎士（格上専用）
    const p = enrich(CHAPTER_PALETTES[7]);
    return bossWrap("#8e2434", {
      body: `${cape(p, "#2c3244", 98)}
        <path d="M78 130 L162 130 L176 222 L64 222 Z" fill="#39415a" ${S(4.6)}/>
        ${shadePath("M78 130 L108 130 L100 222 L64 222 Z", p, 0.5)}
        <path d="M120 130 v92 M82 164 h76" stroke="#222839" stroke-width="4.4" opacity="0.7"/>
        <polygon points="120,146 138,168 120,192 102,168" fill="none" stroke="#8e2434" stroke-width="5.4"/>
        <circle cx="120" cy="168" r="5.4" fill="#8e2434"/>
        ${rivets([[88, 140], [152, 140], [86, 212], [154, 212]], "#8a97a8")}
        <path d="M80 94 Q82 42 120 40 Q158 42 160 94 L152 132 L88 132 Z" fill="${p.gM}" ${S(4.6)}/>
        <path d="M122 42 Q158 46 160 94 L152 132 L122 132 Z" fill="#2e3648"/>
        <path d="M120 40 L110 74 L128 90 L114 122" fill="none" stroke="${O}" stroke-width="4.2"/>
        <path d="M110 74 l-14 8 M128 90 l14 6" stroke="${O}" stroke-width="3.2"/>
        <rect x="87" y="88" width="66" height="15" rx="7" fill="#0a0c12"/>
        <path d="M95 116 h50" stroke="#222839" stroke-width="4.4" stroke-linecap="round"/>
        ${chain(54, 148, 40, 206, "#8a6a2f")}${chain(186, 148, 200, 206, "#8a6a2f")}
        ${rim("M86 68 Q94 44 116 41", "#d8d2c2", 3.2, 0.6)}`,
      weapon: `<g class="mon-weapon"><path d="M198 222 L208 88 L224 72 L222 140 L212 222 Z" fill="${p.gM}" ${S(4)}/>
        <path d="M214 100 q4 54 0 104" fill="none" stroke="#39415a" stroke-width="3" opacity="0.6"/>
        <rect x="192" y="150" width="36" height="10" rx="5" fill="#8e2434" ${S(3)}/></g>`,
      eyes: `<g class="mon-eyes"><circle cx="103" cy="95" r="6" fill="#5f8794"/><circle cx="137" cy="95" r="6.4" fill="#8e2434"/></g>`,
    }, "#5f8794");
  },
};
export const BOSS_VISUAL_IDS = Object.keys(BOSSES);

// ---- 訓練木馬3種 ------------------------------------------------------------
function woodGrain(x, y, len, color = "#6e4520") {
  return `<path d="M${x} ${y} q4 ${len / 2} 0 ${len} M${x + 9} ${y + 6} q-4 ${len / 2} 0 ${len - 12}" fill="none" stroke="${color}" stroke-width="2.8" opacity="0.65"/>`;
}
const DUMMIES = {
  dummy_normal: () => {
    const p = enrich(CHAPTER_PALETTES[8]);
    return {
      aura: `<circle cx="120" cy="124" r="104" fill="url(#gR${curUid})"/>`,
      body: `
        <path d="M106 222 h28 l5 -104 h-38 Z" fill="#8a5c30" ${S(4.4)}/>
        ${woodGrain(112, 132, 78)}${woodGrain(124, 140, 66)}
        <circle cx="120" cy="168" r="5" fill="none" stroke="#6e4520" stroke-width="2.8"/>
        <path d="M48 122 L192 106 L197 130 L53 146 Z" fill="#a9743f" ${S(4.4)}/>
        <path d="M56 128 L188 113" stroke="#6e4520" stroke-width="3" opacity="0.6"/>
        <path d="M66 120 l5 22 M174 110 l5 22" stroke="#5a3d24" stroke-width="6"/>
        ${rivets([[60, 128], [184, 114]], "#39415a")}
        <circle cx="120" cy="82" r="42" fill="#d9bc82" ${S(4.6)}/>
        <circle cx="120" cy="82" r="31" fill="#cfc3a4"/><circle cx="120" cy="82" r="20" fill="#7d1f2d"/>
        <circle cx="120" cy="82" r="10" fill="#cfc3a4"/><circle cx="120" cy="82" r="4" fill="${O}"/>
        ${cracks(["M92 56 l14 12 l-8 12", "M148 52 l-10 14 l12 10"], "#8a6a3a", 0.65)}
        <path d="M86 52 q34 -20 68 0" fill="none" stroke="#8a5c30" stroke-width="10" stroke-linecap="round"/>
        <path d="M94 44 q26 -12 52 0" fill="none" stroke="#8a6a2f" stroke-width="4" stroke-linecap="round"/>
        <path d="M92 158 h56 M92 176 h56" stroke="#d9bc82" stroke-width="9" stroke-linecap="round"/>
        <path d="M96 152 l6 12 M112 152 l6 12 M128 152 l6 12 M144 152 l6 12" stroke="#b08d4e" stroke-width="3.4"/>
        <path d="M72 222 h96" stroke="#5a3d24" stroke-width="13" stroke-linecap="round"/>
        <path d="M84 214 l-14 10 M156 214 l14 10" stroke="#5a3d24" stroke-width="9" stroke-linecap="round"/>
        ${scratches(96, 64, "#d8d2c2", 0.35)}`,
      weapon: `<path d="M42 132 q-20 28 -8 50 M198 118 q20 28 8 50" fill="none" stroke="#d9bc82" stroke-width="10" stroke-linecap="round"/>
        <path d="M38 150 q-6 16 0 30 M202 136 q6 16 0 30" fill="none" stroke="#b08d4e" stroke-width="3.6"/>`,
      eyes: "",
    };
  },
  dummy_armored: () => {
    const p = enrich(CHAPTER_PALETTES[6]);
    return {
      aura: `<circle cx="120" cy="124" r="106" fill="url(#gR${curUid})"/>`,
      body: `
        <path d="M104 222 h32 l5 -100 h-42 Z" fill="#6e4520" ${S(4.4)}/>
        ${woodGrain(112, 140, 70, "#4a2e14")}
        <path d="M44 120 L196 104 L201 130 L49 146 Z" fill="#8a5c30" ${S(4.4)}/>
        <path d="M64 118 l5 24 M176 108 l5 24" stroke="#4a2e14" stroke-width="6"/>
        ${chain(56, 138, 44, 186)}${chain(184, 124, 196, 172)}
        <circle cx="120" cy="80" r="44" fill="${p.gM}" ${S(4.6)}/>
        <path d="M82 58 Q120 38 158 58 L150 84 Q120 68 90 84 Z" fill="#b7c2c2" ${S(4)}/>
        <rect x="86" y="84" width="68" height="15" rx="7" fill="#10121a"/>
        <circle cx="102" cy="91" r="5.4" fill="#38636b"/><circle cx="138" cy="91" r="5.4" fill="#38636b"/>
        ${rivets([[92, 58], [120, 50], [148, 58], [88, 108], [152, 108]], "#39415a")}
        ${scratches(132, 100, "#d8d2c2", 0.45)}
        <path d="M68 132 h104 l9 66 q-61 28 -122 0 Z" fill="${p.gM}" ${S(4.6)}/>
        <path d="M68 132 h104 l4 26 h-112 Z" fill="#b7c2c2" opacity="0.85"/>
        <path d="M68 164 h108" stroke="${p.dark}" stroke-width="4.4" opacity="0.6"/>
        ${rivets([[86, 146], [120, 146], [154, 146], [80, 186], [160, 186]], "#39415a")}
        <polygon points="120,162 140,184 120,206 100,184" fill="#38636b" ${S(3.6)}/>
        <circle cx="120" cy="184" r="6" fill="#d8d2c2"/>
        ${cracks(["M84 170 l14 12 l-8 14"], "#39415a", 0.55)}
        <path d="M66 222 h108" stroke="#39415a" stroke-width="13" stroke-linecap="round"/>`,
      weapon: `<path d="M24 140 h42 v56 q-21 27 -42 0 Z" fill="${p.gM}" ${S(4.6)}/>
        <path d="M24 140 h42 v56 q-21 27 -42 0 Z" fill="${p.dark}" opacity="0.22"/>
        <path d="M45 150 v60 M32 168 h26" stroke="#38636b" stroke-width="7.4"/>
        ${rivets([[32, 148], [58, 148], [45, 204]], "#39415a")}${scratches(30, 158, "#d8d2c2", 0.4)}
        <path d="M208 130 q18 32 4 56" fill="none" stroke="#d9bc82" stroke-width="10" stroke-linecap="round"/>`,
      eyes: "",
    };
  },
  dummy_parry_bot: () => {
    const p = enrich(CHAPTER_PALETTES[9]);
    const gear = (cx, cy, r, color) => `<g>${Array.from({ length: 8 }, (_, i) =>
      `<rect x="${cx - 5}" y="${cy - r - 8}" width="10" height="15" fill="${color}" ${S(2.4)} transform="rotate(${i * 45} ${cx} ${cy})"/>`).join("")}
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" ${S(3.6)}/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="none" stroke="#39415a" stroke-width="3.4"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.4}" fill="#1c1a26"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.16}" fill="#38636b"/></g>`;
    return {
      aura: `<circle cx="120" cy="122" r="106" fill="url(#gR${curUid})"/>${magicCircle(120, 118, 98, "#38636b", "#8a6a2f")}`,
      body: `${cape(p, "#22262f", 104)}
        <path d="M80 136 L160 136 L172 220 L68 220 Z" fill="#4a5468" ${S(4.6)}/>
        ${shadePath("M80 136 L106 136 L100 220 L68 220 Z", p, 0.5)}
        <path d="M80 164 h80 M84 196 h72" stroke="#22262f" stroke-width="4.4" opacity="0.7"/>
        ${gear(120, 180, 22, "#8a6a2f")}
        ${rivets([[88, 146], [152, 146], [86, 210], [154, 210]], "#8d96a3")}
        <path d="M46 128 L76 114 L86 144 L56 160 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M194 128 L164 114 L154 144 L184 160 Z" fill="${p.gM}" ${S(4.2)}/>
        ${gear(58, 146, 15, "#8a97a8")}${gear(182, 146, 15, "#8a97a8")}
        <path d="M82 98 Q84 48 120 46 Q156 48 158 98 L150 138 L90 138 Z" fill="${p.gM}" ${S(4.6)}/>
        <path d="M120 46 Q110 14 142 6 Q134 30 150 40 Q128 52 120 46 Z" fill="#38636b" ${S(3.4)}/>
        <path d="M120 46 V138" stroke="#39415a" stroke-width="3.6" opacity="0.6"/>
        <rect x="88" y="92" width="64" height="15" rx="7" fill="#0a0c12"/>
        <path d="M96 120 h48 M106 120 v12 M120 120 v14 M134 120 v12" stroke="#39415a" stroke-width="4.2" stroke-linecap="round"/>
        ${scratches(132, 64, "#d8d2c2", 0.45)}
        ${rim("M88 70 Q96 50 118 47", "#d8d2c2", 3.2, 0.65)}`,
      weapon: `<g class="mon-weapon"><path d="M190 210 L216 80 L232 64 L228 132 L204 210 Z" fill="${p.gM}" ${S(4.2)}/>
        <path d="M217 92 q7 48 -2 96" fill="none" stroke="#38636b" stroke-width="6.4" stroke-linecap="round"/>
        <path d="M217 92 q7 48 -2 96" fill="none" stroke="#d8d2c2" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
        <rect x="184" y="154" width="36" height="10" rx="5" fill="#8a6a2f" ${S(3)}/></g>`,
      eyes: `<g class="mon-eyes"><circle cx="104" cy="99" r="6" fill="#38636b"/><circle cx="136" cy="99" r="6" fill="#38636b"/></g>`,
    };
  },
};
export const DUMMY_VISUAL_IDS = Object.keys(DUMMIES);

// ---- 描画 -------------------------------------------------------------------
function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function wrapPaletteFor(form, chapterPalette) {
  const SPECIES = {
    slime: ["#27b8d8", "#147a9a", "#a8ecf6", "#ffd23d"], goblin: ["#7ac74a", "#3f7a2a", "#c8ec9a", "#c93a3a"],
    skeleton: ["#f2ead8", "#b09a72", "#ffffff", "#7ad0e8"], beast: ["#a8743d", "#5f3d22", "#e8c9a8", "#ffb02e"],
    bat: ["#6b3fa8", "#3a2566", "#b89ae0", "#ff9db0"], grimoire: ["#8e2434", "#5a1420", "#e8c9a8", "#27d8e8"],
    insect: ["#1e9a6b", "#0f5f42", "#8ae8b8", "#ffd23d"], golem: ["#c96b3d", "#7a3a22", "#f0b48a", "#ffb02e"],
    elemental: ["#7ad8f0", "#2a7ab8", "#eaf8ff", "#27d8e8"], dragon: ["#1e9a7a", "#0f5f4a", "#a8e8c8", "#ffb02e"],
    drone: ["#8a99a4", "#454f58", "#e8f0f4", "#ff8f1f"], turret: ["#7a8894", "#333d45", "#d8e2e8", "#ff5a4a"],
    crab: ["#e84a3a", "#9a2a1e", "#ffb09a", "#ffd23d"], serpent: ["#2ab86b", "#147a42", "#a8ecb8", "#ff5a4a"],
    plant: ["#b84a8a", "#6b2a52", "#f0a8d0", "#ffd23d"], ghost: ["#eaf4f8", "#a8c8d8", "#ffffff", "#8ad8e8"],
    knight: ["#b8c8d4", "#5f7484", "#f0f6fa", "#3d5a8a"], doll: ["#f6e2c9", "#b88a5a", "#ffffff", "#c93a3a"],
    cultist: ["#5a3a8a", "#2e1e52", "#a888d8", "#ffd23d"], eye: ["#f6f2e8", "#b8b0a0", "#ffffff", "#e84a3a"],
  };
  const sp = SPECIES[form] || SPECIES.slime;
  return {
    base: mixHex(sp[0], chapterPalette.base, 0.18),
    dark: mixHex(sp[1], chapterPalette.dark, 0.15),
    light: sp[2],
    accent: sp[3],
    accent2: chapterPalette.accent2,
  };
}
function wrapSvg(kind, parts, p) {
  const isMidBoss = kind === "pop" && parts.midBoss;
  // 通常・中ボスは無骨さを保ちつつ、素体の黒沈みを避けて生成り寄りに持ち上げる。
  if (kind === "pop") p = { ...p, ...wrapPaletteFor(parts.form, p) };
  const cls = kind === "boss" ? "mon-svg mon-boss" : kind === "dummy" ? "mon-svg mon-dummy" : isMidBoss ? "mon-svg mon-pop mon-midboss" : "mon-svg mon-pop";
  const ep = enrich(p);
  const seed = parts.horrorSeed ?? 17;
  const flip = seed % 2 ? 1 : -1;
  const bodyTransform = kind === "boss"
    ? `transform="translate(120 122) rotate(${flip * 1.15}) skewX(${flip * -1.4}) scale(0.96 1.03) translate(-120 -122)"`
    : isMidBoss
      ? `transform="translate(120 123) scale(1.04 1.04) translate(-120 -123)"`
      : kind === "pop"
        ? ""
        : "";
  const backLayer = kind === "boss" ? `${demonBackplate(parts.demonKey || "")}${humanoidDemonFrame(parts.demonKey || "")}` : "";
  const frontLayer = kind === "boss" ? demonFront(ep, seed, parts.demonKey || "") : kind === "pop" ? "" : (parts.horrorFront || "");
  const figureLayer = kind === "boss"
    ? `<g class="mon-boss-figure" transform="translate(120 104) scale(0.62 0.98) translate(-120 -122)">${parts.body}${parts.weapon || ""}${parts.eyes || ""}<g opacity="0.48">${parts.horrorFront || horrorFront(ep, seed, true)}</g></g>${frontLayer}`
    : `${parts.body}${parts.weapon || ""}${parts.eyes || ""}${frontLayer}`;
  return `<svg class="${cls}" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
    ${defsFor(ep)}
    <g class="mon-aura">${parts.aura || `<circle cx="120" cy="124" r="106" fill="${ep.gR}"/>`}</g>
    ${kind === "pop"
      ? `<ellipse class="mon-ground-shadow" cx="120" cy="212" rx="${parts.float ? 52 : 76}" ry="${parts.float ? 8 : 10}" fill="rgba(0,0,0,0.45)"/>`
      : `<ellipse cx="120" cy="226" rx="${kind === "boss" || isMidBoss ? 98 : 86}" ry="11" fill="#000000" opacity="0.66"/><ellipse cx="120" cy="223" rx="${kind === "boss" || isMidBoss ? 68 : 56}" ry="7" fill="#1c050b" opacity="0.58"/>`}
    <g ${bodyTransform}><g class="mon-body">${backLayer}${figureLayer}</g></g>
  </svg>`;
}

export function enemySvgFor(enemy) {
  curUid = String(++uidSeq);
  const asset = enemy?.asset || "";
  const id = enemy?.defId || enemy?.id || "";
  const dummyKey = DUMMIES[asset] ? asset : DUMMIES[id] ? id : null;
  if (dummyKey) {
    const dummyChapter = { dummy_normal: 8, dummy_armored: 6, dummy_parry_bot: 9 }[dummyKey];
    const parts = DUMMIES[dummyKey]();
    parts.horrorSeed = hashOf(dummyKey);
    parts.horrorFront = dummyHorror(dummyKey);
    return wrapSvg("dummy", parts, CHAPTER_PALETTES[dummyChapter]);
  }
  if (id === "mob_leon" || asset === "enemy_leon") {
    const parts = BOSSES.enemy_leon();
    parts.demonKey = "enemy_leon";
    parts.horrorSeed = hashOf("enemy_leon");
    parts.horrorFront = horrorFront(enrich(CHAPTER_PALETTES[7]), parts.horrorSeed, true) + bossSpecificHorror("enemy_leon");
    return wrapSvg("boss", parts, CHAPTER_PALETTES[7]);
  }
  if (BOSSES[asset]) {
    const chapter = chapterOfEnemy(enemy);
    const parts = BOSSES[asset]();
    parts.demonKey = asset;
    parts.horrorSeed = hashOf(asset);
    parts.horrorFront = horrorFront(enrich(CHAPTER_PALETTES[chapter]), parts.horrorSeed, true) + bossSpecificHorror(asset);
    return wrapSvg("boss", parts, CHAPTER_PALETTES[chapter]);
  }
  const chapter = chapterOfEnemy(enemy);
  const p = enrich(CHAPTER_PALETTES[chapter]);
  const form = monsterFormOf(enemy);
  const v = hashOf(id || enemy?.name);
  const parts = JRPG_FORMS[form](enrich({ ...CHAPTER_PALETTES[chapter], ...(wrapPaletteFor(form, CHAPTER_PALETTES[chapter])) }));
  parts.horrorSeed = v;
  parts.form = form;
  parts.body = `<g class="mon-jrpg mon-jrpg-${form}">${parts.body}</g>`;
  if (enemy?.isBoss) { // 中ボスは無骨な精鋭として魔法陣で格上げ（悪魔化は章ボス＝魔将に限定）
    parts.midBoss = true;
    parts.aura = `<circle cx="120" cy="122" r="110" fill="${p.gR}"/>${magicCircle(120, 118, 102, p.accent, p.accent2)}`;
  }
  return wrapSvg("pop", parts, CHAPTER_PALETTES[chapter]);
}

function escAttr(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// 戦闘・図鑑共通の描画ヘルパー。enemy.image（透過WebP等）があれば画像を優先し、
// 読み込み失敗時はSVGへ自動フォールバックする。
// 生成ドット絵スプライト（assets/enemies/*.webp）。通常20素体＋訓練3種＋ボス11体。
// 色違いは章ごとの hue-rotate で展開し、読み込み失敗時はSVGへフォールバックする。
const BOSS_SPRITES = {
  boss_halphas: "boss_halphas", boss_forneus: "boss_eligos", boss_buer: "boss_batin",
  boss_gaap: "boss_andras", boss_gremory: "boss_malphas", boss_andras: "boss_forneus",
  boss_asmodeus: "boss_kimaris", boss_belial: "boss_paimon", boss_bael: "boss_belial",
  boss_nameless_king: "boss_asmodai",
};
const CHAPTER_HUE = [0, 0, -18, 28, -32, 14, -55, 8, 42, -24, 18];
export function spriteForEnemy(enemy) {
  const asset = enemy?.asset || "";
  const id = enemy?.defId || enemy?.id || "";
  if (DUMMIES[asset] || DUMMIES[id]) return { src: `assets/enemies/${DUMMIES[asset] ? asset : id}.webp`, filter: "" };
  if (id === "mob_leon") return { src: "assets/enemies/boss_leon.webp", filter: "" };
  if (BOSS_SPRITES[asset]) return { src: `assets/enemies/${BOSS_SPRITES[asset]}.webp`, filter: "" };
  const form = monsterFormOf(enemy || {});
  const chapter = chapterOfEnemy(enemy || {});
  const hue = CHAPTER_HUE[chapter] || 0;
  const mid = enemy?.isBoss ? " saturate(1.25) brightness(1.06) contrast(1.05)" : "";
  return { src: `assets/enemies/${form}.webp`, filter: `hue-rotate(${hue}deg)${mid} drop-shadow(0 10px 14px rgba(0,0,0,0.55))` };
}
// 個別ドット絵（assets/enemies/<敵ID>.webp）が配置済みの通常敵・中ボス全99体。
// 登録IDは原色表示（章hue-rotate・中ボス彩度加工なし）。未登録・読込失敗時は素体WebP＋章色変え、
// それも失敗したらSVGへフォールバックする。
export const CUSTOM_ENEMY_SPRITE_IDS = new Set([
  "mob_scrap_hound",
  "mob_carapace_beetle",
  "mob_rustfang_wolf",
  "mob_escort_drone",
  "mob_armored_transport",
  "mob_heavy_carapace",
  "mob_crimson_carapace",
  "mob_fortress_drone",
  "mob_siege_turret",
  "mob_rust_sailor",
  "mob_fog_wanderer",
  "mob_cargo_carapace",
  "mob_salt_dead",
  "mob_drowned_mage",
  "mob_salt_slinger",
  "mob_foghorn_warden",
  "mob_rust_auto_gun",
  "mob_deep_crawler",
  "mob_spore_beast",
  "mob_poison_flower",
  "mob_mycelium_brute",
  "mob_parasite_carapace",
  "mob_parasitized_elder",
  "mob_swamp_leech",
  "mob_swamp_ferryman",
  "mob_miasma_wraith",
  "mob_mycelium_queen",
  "mob_root_warden",
  "mob_sand_beast",
  "mob_heat_drone",
  "mob_dune_warden",
  "mob_canal_serpent",
  "mob_canal_keeper",
  "mob_glass_scorpion",
  "mob_mirage_shade",
  "mob_glass_golem",
  "mob_market_phantom",
  "mob_sun_guardian",
  "mob_frost_scout",
  "mob_frozen_heavy",
  "mob_gate_ice_statue",
  "mob_frozen_merchant",
  "mob_record_drone",
  "mob_still_market_master",
  "mob_knowledge_remnant",
  "mob_librarian_golem",
  "mob_burst_ice_statue",
  "mob_palace_knight",
  "mob_wind_sprite",
  "mob_steam_deck",
  "mob_lift_warden",
  "mob_gale_wyvern",
  "mob_tracking_drone",
  "mob_deck_captain",
  "mob_cyclone_beast",
  "mob_engine_guardian",
  "mob_gatling",
  "mob_cloud_cannon",
  "mob_rusted_miner",
  "mob_lava_turtle",
  "mob_pit_gatekeeper",
  "mob_shadow_slave",
  "mob_core_drone",
  "mob_rail_driller",
  "mob_lava_lizard",
  "mob_gray_watcher",
  "mob_lava_ferryman",
  "mob_soot_priest",
  "mob_dream_soldier",
  "mob_mirror_blank",
  "mob_corridor_warden",
  "mob_inverted_shadow",
  "mob_glass_beast",
  "mob_mirror_knight",
  "mob_inverted_mayor",
  "mob_dream_eater",
  "mob_void_puppet",
  "mob_theater_director",
  "mob_office_guard",
  "mob_watch_drone",
  "mob_law_enforcer",
  "mob_registry_drone",
  "mob_peel_worker",
  "mob_archive_keeper",
  "mob_dismantle_doll",
  "mob_peel_chief",
  "mob_inquisitor",
  "mob_chief_judge",
  "mob_eligos",
  "mob_nameless_swarm",
  "mob_memory_shadow",
  "mob_corridor_keeper",
  "mob_accumulation_machine",
  "mob_crystal_guardian",
  "mob_tower_keeper",
  "mob_return_apostle",
  "mob_record_keeper",
  "mob_return_priest",
  "mob_throne_guardian",
]);
export function renderEnemyVisual(enemy, extraClass = "", opts = {}) {
  // D-21：図鑑など一覧表示では遅延読み込みにする（全110体の即時読込を避ける）。
  const lazyAttrs = opts.lazy ? ` loading="lazy" decoding="async"` : "";
  const svg = enemySvgFor(enemy || {});
  const key = escAttr(enemy?.asset || enemy?.defId || enemy?.id || "enemy");
  const form = spriteForEnemy(enemy || {});
  const id = enemy?.defId || enemy?.id || "";
  const isMidBoss = enemy?.isBoss && !BOSS_SPRITES[enemy?.asset || ""] && id !== "mob_leon";
  const scale = isMidBoss ? "transform:scale(1.12);" : "";
  if (enemy?.image || CUSTOM_ENEMY_SPRITE_IDS.has(id)) {
    const src = enemy?.image || `assets/enemies/${id}.webp`;
    const fbFilter = (form.filter || "").replace(/"/g, "");
    return `<div class="visual-slot enemy-visual ${extraClass}" data-asset="${key}">` +
      `<img class="enemy-sprite" src="${escAttr(src)}" alt="" draggable="false"${lazyAttrs} ` +
      `style="${scale}filter:drop-shadow(0 10px 14px rgba(0,0,0,0.55))" ` +
      `onerror="if(this.dataset.fb){this.nextElementSibling.style.display='block';this.remove()}else{this.dataset.fb='1';this.src='${form.src}';this.style.filter='${fbFilter}'}"` +
      `><span class="enemy-svg-fallback" style="display:none">${svg}</span></div>`;
  }
  return `<div class="visual-slot enemy-visual ${extraClass}" data-asset="${key}">` +
    `<img class="enemy-sprite" src="${escAttr(form.src)}" alt="" draggable="false"${lazyAttrs} ` +
    (form.filter || scale ? `style="${scale}${form.filter ? `filter:${form.filter}` : ""}" ` : "") +
    `onerror="this.nextElementSibling.style.display='block';this.remove()">` +
    `<span class="enemy-svg-fallback" style="display:none">${svg}</span></div>`;
}
