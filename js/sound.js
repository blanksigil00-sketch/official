// ============================================================================
// 白紙の刻印 — BLANK SIGIL: Web Audio API サウンドシステム
// 外部音声ファイル不要。BGMはステップシーケンサー、SEはシンセ生成。
// ============================================================================

const STORAGE_KEY = "blank_sigil_sound_v1";

export function clampVolume(v, fallback = 150) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(200, Math.round(n)));
}

function loadSettings() {
  const fallback = { bgm: true, se: true, bgmVolume: 150, seVolume: 150 };
  try {
    if (typeof localStorage === "undefined") return { ...fallback };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...fallback };
    const parsed = JSON.parse(raw);
    return {
      bgm: parsed.bgm !== false,
      se: parsed.se !== false,
      bgmVolume: clampVolume(parsed.bgmVolume),
      seVolume: clampVolume(parsed.seVolume),
      // D-29：ミュート前のBGM/SE個別設定（解除時に戻す）。
      preMuteBgm: typeof parsed.preMuteBgm === "boolean" ? parsed.preMuteBgm : null,
      preMuteSe: typeof parsed.preMuteSe === "boolean" ? parsed.preMuteSe : null,
    };
  } catch {
    return { ...fallback };
  }
}

const settings = loadSettings();

let ctx = null;
let masterGain = null;
let bgmGain = null;
let seGain = null;
let noiseBuffer = null;
let gestureHooked = false;

let desiredTrack = null; // "battle_normal" | "battle_boss" | "town" | null
let desiredIntensity = 1;
let playingTrack = null;
let playingIntensity = 1;
let schedulerTimer = null;
let nextStepTime = 0;
let currentStep = 0;

let lastHoverAt = 0;

export function getSoundSettings() {
  return { ...settings };
}

function persistSettings() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    /* private mode etc. — ignore */
  }
}

export function setBgmEnabled(enabled) {
  settings.bgm = Boolean(enabled);
  persistSettings();
  if (!settings.bgm) {
    stopSequencer();
  } else if (desiredTrack) {
    unlockAudio();
    startSequencer(desiredTrack, desiredIntensity);
  }
  return getSoundSettings();
}

// D-29：ミュート前の個別設定を保存する（nullで消去）。
export function setPreMuteSettings(bgm, se) {
  settings.preMuteBgm = typeof bgm === "boolean" ? bgm : null;
  settings.preMuteSe = typeof se === "boolean" ? se : null;
  persistSettings();
  return getSoundSettings();
}

export function setSeEnabled(enabled) {
  settings.se = Boolean(enabled);
  persistSettings();
  return getSoundSettings();
}

// 現在のトラック本来の音量（街は控えめ）。スライダーはこれへ倍率を掛ける。
let bgmBaseTarget = 0;

function applyBgmVolume() {
  if (!ctx || !bgmGain) return;
  const target = bgmBaseTarget * (settings.bgmVolume / 100);
  bgmGain.gain.cancelScheduledValues(ctx.currentTime);
  bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
}

function applySeVolume() {
  if (!ctx || !seGain) return;
  seGain.gain.cancelScheduledValues(ctx.currentTime);
  seGain.gain.setTargetAtTime(0.9 * (settings.seVolume / 100), ctx.currentTime, 0.03);
}

export function setBgmVolume(volume) {
  settings.bgmVolume = clampVolume(volume, settings.bgmVolume);
  persistSettings();
  applyBgmVolume();
  return getSoundSettings();
}

export function setSeVolume(volume) {
  settings.seVolume = clampVolume(volume, settings.seVolume);
  persistSettings();
  applySeVolume();
  return getSoundSettings();
}

function ensureContext() {
  // D-16：closed になったコンテキストは作り直す（iOSの割り込み等）。
  if (ctx && ctx.state === "closed") {
    ctx = null; masterGain = null; bgmGain = null; seGain = null; noiseBuffer = null;
    playingTrack = null;
  }
  if (ctx) return ctx;
  const AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null; // D-16：生成失敗でゲームを止めない
  }

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 10;
  comp.ratio.value = 8;
  comp.attack.value = 0.003;
  comp.release.value = 0.15;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass"; hp.frequency.value = 120; hp.Q.value = 0.7;
  const presence = ctx.createBiquadFilter();
  presence.type = "peaking"; presence.frequency.value = 2000; presence.Q.value = 1.0;
  const isCoarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  presence.gain.value = isCoarse ? 3.2 : 1.5;

  masterGain = ctx.createGain();
  masterGain.gain.value = isCoarse ? 2.3 : 1.8;
  masterGain.connect(hp);
  hp.connect(presence);
  presence.connect(comp);
  comp.connect(ctx.destination);

  bgmGain = ctx.createGain();
  bgmGain.gain.value = 0.0;
  bgmGain.connect(masterGain);

  seGain = ctx.createGain();
  seGain.gain.value = 0.9 * (settings.seVolume / 100);
  seGain.connect(masterGain);

  // Shared white-noise buffer for drums / impacts.
  const len = ctx.sampleRate * 1;
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

  return ctx;
}

export function unlockAudio() {
  const c = ensureContext();
  if (!c) return false;
  // D-16：suspended / interrupted（iOS）から復帰を試みる。
  if (c.state === "suspended" || c.state === "interrupted") {
    c.resume().catch(() => {});
  }
  if (settings.bgm && desiredTrack && playingTrack !== desiredTrack) {
    startSequencer(desiredTrack, desiredIntensity);
  }
  return true;
}

// First click / key press anywhere unlocks the AudioContext (autoplay policy).
export function initSoundOnFirstGesture() {
  if (gestureHooked || typeof window === "undefined") return;
  gestureHooked = true;
  // D-29：アンロック成功後はリスナーを解除する（毎タップで resume を呼ばない）。
  const unlock = () => {
    if (unlockAudio() && ctx && ctx.state === "running") {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
      window.removeEventListener("touchstart", unlock, { capture: true });
    }
  };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
  window.addEventListener("touchstart", unlock, { capture: true, passive: true });
  // D-16：タブ復帰時に中断したコンテキストとBGMを戻す。
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (ctx && (ctx.state === "suspended" || ctx.state === "interrupted")) {
      ctx.resume().catch(() => {});
    }
    if (settings.bgm && desiredTrack && playingTrack !== desiredTrack) {
      unlockAudio();
    }
  });
}

// ---------------------------------------------------------------------------
// Low-level synth helpers
// ---------------------------------------------------------------------------

const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function tone({ freq, freqEnd = null, type = "square", at = 0, dur = 0.15, gain = 0.1, dest = null, attack = 0.004 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (freqEnd != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
  }
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(dest || seGain);
  // D-29：終了後にノードを切断してGCに任せる。
  osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch { /* noop */ } };
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ at = 0, dur = 0.15, gain = 0.1, type = "bandpass", freq = 1800, freqEnd = null, q = 0.9, dest = null }) {
  if (!ctx || !noiseBuffer) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  if (freqEnd != null) filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(dest || seGain);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.02);
}

// ---------------------------------------------------------------------------
// SE
// ---------------------------------------------------------------------------

const SE_DEFS = {
  click() {
    tone({ freq: 920, freqEnd: 640, type: "square", dur: 0.06, gain: 0.045 });
  },
  buy() {
    tone({ freq: 1568, type: "triangle", dur: 0.09, gain: 0.06 });
    tone({ freq: 2093, type: "triangle", at: 0.06, dur: 0.14, gain: 0.06 });
  },
  hover() {
    tone({ freq: 1320, type: "sine", dur: 0.035, gain: 0.012 });
  },
  slash() {
    noise({ dur: 0.16, gain: 0.16, type: "bandpass", freq: 3400, freqEnd: 500, q: 1.1 });
    tone({ freq: 520, freqEnd: 140, type: "sawtooth", dur: 0.12, gain: 0.05 });
  },
  magic() {
    [76, 79, 84, 88].forEach((m, i) =>
      tone({ freq: midiHz(m), type: "triangle", at: i * 0.045, dur: 0.16, gain: 0.07 })
    );
    noise({ dur: 0.22, gain: 0.05, type: "highpass", freq: 2400, freqEnd: 5200 });
  },
  crit() {
    noise({ dur: 0.2, gain: 0.2, type: "bandpass", freq: 4200, freqEnd: 700, q: 1.2 });
    tone({ freq: 2093, type: "square", dur: 0.22, gain: 0.06 });
    tone({ freq: 1568, type: "square", at: 0.02, dur: 0.2, gain: 0.05 });
    tone({ freq: 180, freqEnd: 60, type: "sine", dur: 0.2, gain: 0.16 });
  },
  parry() {
    tone({ freq: 2637, type: "triangle", dur: 0.42, gain: 0.11 });
    tone({ freq: 3520, type: "sine", at: 0.012, dur: 0.34, gain: 0.07 });
    tone({ freq: 1760, type: "square", dur: 0.1, gain: 0.035 });
    noise({ dur: 0.06, gain: 0.06, type: "highpass", freq: 5000 });
  },
  // ジャストパリィ予兆の告知SE（通常・速攻）：鋭く短い高音で音押し可能に
  parry_warn() {
    noise({ dur: 0.09, gain: 0.1, type: "bandpass", freq: 5400, freqEnd: 2600, q: 1.6 });
    tone({ freq: 3136, freqEnd: 2093, type: "square", dur: 0.07, gain: 0.05 });
  },
  // ジャストパリィ予兆の告知SE（重撃・ボス大技）：低く重い2段の警告音
  parry_warn_heavy() {
    tone({ freq: 196, freqEnd: 98, type: "sawtooth", dur: 0.16, gain: 0.14 });
    tone({ freq: 147, freqEnd: 73, type: "sawtooth", at: 0.1, dur: 0.22, gain: 0.16 });
    noise({ dur: 0.2, gain: 0.08, type: "lowpass", freq: 700, freqEnd: 160 });
    noise({ at: 0.1, dur: 0.16, gain: 0.07, type: "bandpass", freq: 1200, freqEnd: 400, q: 1.2 });
  },
  // 早押しカウンター被弾（2.0倍）の痛恨クラッシュ：低く重い衝撃
  parry_counter() {
    tone({ freq: 110, freqEnd: 36, type: "sine", dur: 0.42, gain: 0.34 });
    tone({ freq: 196, freqEnd: 65, type: "sawtooth", dur: 0.3, gain: 0.16 });
    noise({ dur: 0.34, gain: 0.22, type: "lowpass", freq: 1400, freqEnd: 140 });
    noise({ dur: 0.12, gain: 0.12, type: "bandpass", freq: 2600, freqEnd: 500, q: 1.0 });
  },
  // 早押しロック時の鈍い音
  parry_lock() {
    tone({ freq: 220, freqEnd: 110, type: "square", dur: 0.1, gain: 0.07 });
    noise({ dur: 0.07, gain: 0.06, type: "lowpass", freq: 900, freqEnd: 300 });
  },
  armor_break() {
    noise({ dur: 0.5, gain: 0.26, type: "lowpass", freq: 5200, freqEnd: 240, q: 0.6 });
    noise({ at: 0.03, dur: 0.34, gain: 0.14, type: "bandpass", freq: 900, freqEnd: 220, q: 1.4 });
    tone({ freq: 96, freqEnd: 38, type: "sine", dur: 0.46, gain: 0.3 });
    [1244, 1866, 2489].forEach((f, i) =>
      tone({ freq: f, type: "square", at: i * 0.03, dur: 0.26 - i * 0.05, gain: 0.045 })
    );
  },
  // v1.1.03：種類ごとに層を増やし、毎回ピッチと長さをわずかに揺らす
  atk_slash() { const j=0.94+Math.random()*0.12;
    noise({dur:0.2*j,gain:0.2,type:"bandpass",freq:5200*j,freqEnd:600,q:1.3});
    noise({at:0.02,dur:0.14,gain:0.1,type:"highpass",freq:6500});
    tone({freq:640*j,freqEnd:150,type:"sawtooth",dur:0.14,gain:0.045});
    [3136,4186].forEach((f,i)=>tone({freq:f*j,type:"sine",at:0.03+i*0.02,dur:0.3-i*0.08,gain:0.028})); },
  atk_blunt() { const j=0.92+Math.random()*0.16;
    tone({freq:150*j,freqEnd:38,type:"sine",dur:0.34,gain:0.36});
    tone({freq:92*j,freqEnd:30,type:"triangle",dur:0.4,gain:0.24});
    noise({dur:0.24,gain:0.22,type:"lowpass",freq:950,freqEnd:120});
    noise({at:0.04,dur:0.16,gain:0.09,type:"bandpass",freq:700,freqEnd:240,q:1.2}); },
  atk_shot() { const j=0.95+Math.random()*0.1;
    noise({dur:0.07,gain:0.28,type:"bandpass",freq:3400*j,freqEnd:800,q:0.7});
    tone({freq:220*j,freqEnd:55,type:"square",dur:0.1,gain:0.13});
    noise({at:0.03,dur:0.22,gain:0.06,type:"highpass",freq:5200});
    tone({freq:2637*j,type:"sine",at:0.02,dur:0.18,gain:0.03}); },
  atk_fire() { const j=0.92+Math.random()*0.16;
    noise({dur:0.46*j,gain:0.24,type:"lowpass",freq:1100,freqEnd:160});
    noise({dur:0.34,gain:0.11,type:"bandpass",freq:2200,freqEnd:600,q:0.8});
    [0,0.06,0.13,0.2].forEach(at=>noise({at,dur:0.05,gain:0.07,type:"bandpass",freq:2800+Math.random()*1600,q:2.2}));
    tone({freq:130*j,freqEnd:52,type:"sawtooth",dur:0.36,gain:0.06}); },
  atk_water() { const j=0.94+Math.random()*0.12;
    noise({dur:0.4,gain:0.18,type:"bandpass",freq:420*j,freqEnd:2600,q:1.6});
    noise({at:0.08,dur:0.3,gain:0.1,type:"bandpass",freq:2400,freqEnd:500,q:1.4});
    tone({freq:520*j,freqEnd:1040,type:"sine",dur:0.28,gain:0.055});
    [0.05,0.14,0.22].forEach(at=>tone({freq:(900+Math.random()*700)*j,freqEnd:500,type:"sine",at,dur:0.09,gain:0.035})); },
  atk_wind() { const j=0.94+Math.random()*0.12;
    noise({dur:0.42,gain:0.17,type:"bandpass",freq:600*j,freqEnd:3800,q:2.4});
    noise({at:0.07,dur:0.34,gain:0.1,type:"bandpass",freq:3800,freqEnd:900,q:2.2});
    noise({at:0.03,dur:0.2,gain:0.06,type:"highpass",freq:4800}); },
  atk_thunder() { const j=0.94+Math.random()*0.12;
    noise({dur:0.1,gain:0.3,type:"highpass",freq:3600});
    noise({at:0.02,dur:0.3,gain:0.16,type:"lowpass",freq:1600,freqEnd:110});
    tone({freq:3200*j,freqEnd:240,type:"sawtooth",dur:0.2,gain:0.08});
    tone({freq:98*j,freqEnd:36,type:"sine",at:0.03,dur:0.42,gain:0.26});
    [0.05,0.11].forEach(at=>noise({at,dur:0.06,gain:0.1,type:"bandpass",freq:4200,q:1.8})); },
  atk_earth() { const j=0.9+Math.random()*0.18;
    tone({freq:96*j,freqEnd:30,type:"sine",dur:0.5,gain:0.38});
    noise({dur:0.42,gain:0.2,type:"lowpass",freq:700,freqEnd:90});
    [0.03,0.1,0.18,0.27].forEach(at=>noise({at,dur:0.09,gain:0.1,type:"bandpass",freq:500+Math.random()*500,q:1.4})); },
  atk_dark() { const j=0.94+Math.random()*0.12;
    tone({freq:440*j,freqEnd:55,type:"sawtooth",dur:0.48,gain:0.09});
    tone({freq:466*j,freqEnd:58,type:"triangle",dur:0.48,gain:0.1});
    noise({dur:0.44,gain:0.1,type:"bandpass",freq:300,freqEnd:2400,q:2.0});
    tone({freq:73*j,freqEnd:36,type:"sine",at:0.08,dur:0.44,gain:0.2}); },
  atk_light() { const j=0.97+Math.random()*0.06;
    [88,93,100,105].forEach((m,i)=>tone({freq:midiHz(m)*j,type:"sine",at:i*0.045,dur:0.44,gain:0.065}));
    [2637,3520,4699].forEach((f,i)=>tone({freq:f*j,type:"sine",at:0.02+i*0.03,dur:0.5,gain:0.03}));
    noise({dur:0.3,gain:0.045,type:"highpass",freq:6000}); },
  atk_magic() { const j=0.95+Math.random()*0.1;
    [76,79,84,88,91].forEach((m,i)=>tone({freq:midiHz(m)*j,type:"triangle",at:i*0.04,dur:0.22,gain:0.07}));
    noise({dur:0.3,gain:0.06,type:"highpass",freq:2400,freqEnd:5600});
    tone({freq:392*j,freqEnd:784,type:"sine",dur:0.3,gain:0.045}); },
  atk_heal() { const j=0.97+Math.random()*0.06;
    [64,68,71,76,79].forEach((m,i)=>tone({freq:midiHz(m)*j,type:"sine",at:i*0.06,dur:0.44,gain:0.065}));
    noise({dur:0.36,gain:0.03,type:"highpass",freq:5200}); },
  atk_buff() { const j=0.96+Math.random()*0.08;
    [72,76,79,84].forEach((m,i)=>tone({freq:midiHz(m)*j,type:"triangle",at:i*0.045,dur:0.3,gain:0.06}));
    tone({freq:1047*j,freqEnd:1568,type:"sine",at:0.1,dur:0.24,gain:0.04}); },
  atk_debuff() { const j=0.94+Math.random()*0.12;
    [72,68,63,58].forEach((m,i)=>tone({freq:midiHz(m)*j,type:"triangle",at:i*0.055,dur:0.32,gain:0.065}));
    tone({freq:311*j,freqEnd:155,type:"sawtooth",dur:0.34,gain:0.04});
    noise({dur:0.3,gain:0.06,type:"bandpass",freq:900,freqEnd:320,q:1.6}); },
  atk_ultimate() { const j=0.96+Math.random()*0.08;
    tone({freq:110*j,freqEnd:28,type:"sine",dur:0.9,gain:0.4});
    tone({freq:55*j,freqEnd:24,type:"triangle",dur:1.0,gain:0.28});
    noise({dur:0.7,gain:0.24,type:"bandpass",freq:4200,freqEnd:200});
    noise({at:0.05,dur:0.5,gain:0.14,type:"lowpass",freq:1800,freqEnd:120});
    [76,83,88,95,100].forEach((m,i)=>tone({freq:midiHz(m)*j,type:"triangle",at:i*0.055,dur:0.62,gain:0.075}));
    [2093,3136,4186].forEach((f,i)=>tone({freq:f*j,type:"sine",at:0.08+i*0.04,dur:0.6,gain:0.04})); },
  atk_weak() { const j=0.97+Math.random()*0.06;
    tone({freq:2637*j,type:"square",dur:0.18,gain:0.06});
    tone({freq:3520*j,type:"sine",at:0.025,dur:0.26,gain:0.055});
    tone({freq:4699*j,type:"sine",at:0.05,dur:0.3,gain:0.04});
    noise({dur:0.12,gain:0.07,type:"highpass",freq:5600}); },
  damage() {
    tone({ freq: 150, freqEnd: 52, type: "sine", dur: 0.24, gain: 0.24 });
    noise({ dur: 0.18, gain: 0.14, type: "lowpass", freq: 900, freqEnd: 180 });
  },
  heal() {
    [64, 68, 71, 76].forEach((m, i) =>
      tone({ freq: midiHz(m), type: "sine", at: i * 0.07, dur: 0.34, gain: 0.07 })
    );
  },
  forge() {
    tone({ freq: 1244, type: "square", dur: 0.3, gain: 0.07 });
    tone({ freq: 1866, type: "square", dur: 0.22, gain: 0.05 });
    tone({ freq: 2489, type: "sine", dur: 0.16, gain: 0.04 });
    noise({ dur: 0.05, gain: 0.1, type: "bandpass", freq: 3200, q: 2 });
    tone({ freq: 210, freqEnd: 90, type: "sine", dur: 0.12, gain: 0.1 });
  },
  victory() {
    [60, 64, 67, 72].forEach((m, i) =>
      tone({ freq: midiHz(m), type: "square", at: i * 0.11, dur: i === 3 ? 0.5 : 0.18, gain: 0.07 })
    );
    [72, 76].forEach((m) => tone({ freq: midiHz(m), type: "triangle", at: 0.44, dur: 0.5, gain: 0.05 }));
  },
  treasure() {
    // 蓋の軋み → 金貨のきらめき
    tone({ freq: 220, freqEnd: 330, type: "sawtooth", dur: 0.18, gain: 0.04 });
    noise({ dur: 0.12, gain: 0.05, type: "bandpass", freq: 900, freqEnd: 1800, q: 1.4 });
    [84, 88, 91, 96].forEach((m, i) =>
      tone({ freq: midiHz(m), type: "triangle", at: 0.16 + i * 0.07, dur: 0.3, gain: 0.07 })
    );
    noise({ at: 0.2, dur: 0.35, gain: 0.04, type: "highpass", freq: 6500 });
  },
  equip() {
    tone({ freq: 1568, type: "square", dur: 0.14, gain: 0.05 });
    tone({ freq: 2093, type: "triangle", at: 0.05, dur: 0.2, gain: 0.06 });
    noise({ dur: 0.06, gain: 0.06, type: "bandpass", freq: 2600, q: 1.6 });
  },
  meal() {
    // 食事専用ジングル：湯気ノイズ＋温かい上昇アルペジオ（D4→F#4→A4→D5）
    noise({ dur: 0.08, gain: 0.035, type: "highpass", freq: 3200 });
    [62, 66, 69, 74].forEach((m, i) =>
      tone({ freq: midiHz(m), type: "triangle", at: 0.04 + i * 0.12, dur: i === 3 ? 0.85 : 0.42, gain: 0.085 })
    );
    tone({ freq: midiHz(86), type: "sine", at: 0.4, dur: 0.8, gain: 0.025 });
    // BGMダッキング：35%へ下げて約1.1秒後に戻す
    if (bgmGain && ctx) {
      const target = bgmBaseTarget * (settings.bgmVolume / 100);
      const now = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setTargetAtTime(target * 0.37, now, 0.08);
      bgmGain.gain.setTargetAtTime(target, now + 1.1, 0.3);
    }
  },
  defeat() {
    // 刻印が砕け意識が落ちる：衝撃＋亀裂ノイズ＋暗い下降和音＋BGMダッキング
    tone({ freq: 190, freqEnd: 65, type: "triangle", dur: 0.22, gain: 0.3 });
    [0, 0.05, 0.11].forEach((at) => noise({ at, dur: 0.07, gain: 0.12, type: "bandpass", freq: 2200, q: 1.5 }));
    [62, 61, 57, 56].forEach((m, i) => {
      tone({ freq: midiHz(m), type: "sawtooth", at: 0.12 + i * 0.2, dur: i === 3 ? 0.9 : 0.45, gain: 0.07 });
      tone({ freq: midiHz(m), type: "triangle", at: 0.12 + i * 0.2, dur: i === 3 ? 0.9 : 0.45, gain: 0.1 });
    });
    if (bgmGain && ctx) {
      const target = bgmBaseTarget * (settings.bgmVolume / 100);
      const now = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setTargetAtTime(target * 0.12, now, 0.3);
      bgmGain.gain.setTargetAtTime(target, now + 1.8, 0.4);
    }
  },
  enemy_down() {
    noise({ dur: 0.35, gain: 0.1, type: "highpass", freq: 1400 });
    tone({ freq: 260, freqEnd: 110, type: "triangle", dur: 0.4, gain: 0.16 });
  },
  levelup() {
    // 刻印ファンファーレ: 2声駆け上がり→着地和音＋ベル倍音、約1.6秒
    const notes = [[62,0],[66,.12],[69,.24],[71,.38],[74,.55]];
    notes.forEach(([m,at]) => {
      tone({ freq: midiHz(m), type: "triangle", at, dur: 0.5, gain: 0.09 });
      tone({ freq: midiHz(m-12), type: "sawtooth", at, dur: 0.45, gain: 0.025 });
    });
    [74,78,81].forEach(m => tone({ freq: midiHz(m), type: "triangle", at: 0.55, dur: 0.9, gain: 0.07 }));
    [2093,2637,3520].forEach((f,i) => tone({ freq: f, type: "sine", at: 0.6+i*0.05, dur: 0.8, gain: 0.035 }));
    if (bgmGain && ctx) {
      const target = bgmBaseTarget * (settings.bgmVolume / 100);
      bgmGain.gain.setTargetAtTime(target * 0.35, ctx.currentTime, 0.05);
      bgmGain.gain.setTargetAtTime(target, ctx.currentTime + 1.6, 0.3);
    }
  },
};

export function playSe(name) {
  if (!settings.se) return;
  if (name === "meal") {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - (playSe._lastMealAt || 0) < 900) return;
    playSe._lastMealAt = now;
  }
  if (name === "hover") {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - lastHoverAt < 90) return; // throttle so hovering isn't noisy
    lastHoverAt = now;
  }
  if (!ctx) return; // AudioContext生成はユーザー操作時（unlockAudio）のみ
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const def = SE_DEFS[name];
  if (def) {
    try {
      def();
    } catch {
      /* never let audio break gameplay */
    }
  }
}

// ---------------------------------------------------------------------------
// BGM step sequencer
// Patterns are 64 sixteenth-note steps (4 bars). null = rest, numbers = MIDI.
// ---------------------------------------------------------------------------

const TRACKS = {
  battle_normal: {
    bpm: 136,
    leadWave: "square",
    leadGain: 0.045,
    bassWave: "sawtooth",
    bassGain: 0.085,
    drumGain: 0.5,
    // A minor: Am | Am | F | E  (dark, tense)
    bassRoots: [33, 33, 29, 28],
    lead: [
      69, null, 72, null, 76, null, 72, 69, 71, null, 69, null, 67, null, null, null,
      69, null, 72, null, 76, null, 79, 76, 74, null, 72, null, 71, null, null, null,
      65, null, 69, null, 72, null, 69, 65, 67, null, 69, null, 64, null, null, null,
      64, null, 68, null, 71, null, 68, 64, 71, null, 68, null, 64, null, null, null,
    ],
    kick: [0, 8, 10],
    hatEvery: 2,
    snare: [4, 12],
  },
  battle_boss: {
    bpm: 148,
    leadWave: "sawtooth",
    leadGain: 0.05,
    bassWave: "sawtooth",
    bassGain: 0.12,
    drumGain: 0.75,
    // D minor industrial: Dm | Dm | Bb | A
    bassRoots: [26, 26, 22, 21],
    lead: [
      62, null, 62, 65, null, 62, null, 69, 68, null, 65, null, 62, null, null, null,
      62, null, 62, 65, null, 62, null, 72, 70, null, 69, null, 65, null, 68, null,
      58, null, 62, null, 65, null, 62, 58, 60, null, 62, null, 57, null, null, null,
      57, null, 61, null, 64, null, 69, 68, 64, null, 61, null, 57, null, null, null,
    ],
    kick: [0, 4, 8, 12],
    hatEvery: 1,
    snare: [4, 12],
  },
  town: {
    bpm: 82,
    leadWave: "triangle",
    leadGain: 0.05,
    bassWave: "sine",
    bassGain: 0.07,
    drumGain: 0,
    // A minor ambient arpeggio: Am | F | C | E
    bassRoots: [33, 29, 36, 28],
    lead: [
      69, null, null, 72, null, null, 76, null, null, 72, null, null, 69, null, null, null,
      65, null, null, 69, null, null, 72, null, null, 69, null, null, 65, null, null, null,
      72, null, null, 76, null, null, 79, null, null, 76, null, null, 72, null, null, null,
      64, null, null, 68, null, null, 71, null, null, 68, null, null, 64, null, null, null,
    ],
    kick: [],
    hatEvery: 0,
    snare: [],
  },
};

function scheduleStep(step, time) {
  const track = TRACKS[playingTrack];
  if (!track || !ctx) return;
  const at = Math.max(0, time - ctx.currentTime);
  const bar = Math.floor(step / 16) % 4;
  const inBar = step % 16;
  const root = track.bassRoots[bar];
  const intensityBoost = playingIntensity > 1 ? 1.25 : 1;

  // Lead
  const leadNote = track.lead[step % 64];
  if (leadNote != null) {
    tone({
      freq: midiHz(leadNote + (playingIntensity > 1 && playingTrack === "battle_boss" ? 12 : 0)),
      type: track.leadWave,
      at,
      dur: 0.16,
      gain: track.leadGain * intensityBoost,
      dest: bgmGain,
    });
  }

  // Bass: driving eighth notes (town: half notes)
  const bassHit = playingTrack === "town" ? inBar % 8 === 0 : inBar % 2 === 0;
  if (bassHit) {
    const octave = playingTrack !== "town" && inBar % 8 === 6 ? 12 : 0;
    tone({
      freq: midiHz(root + 12 + octave),
      type: track.bassWave,
      at,
      dur: playingTrack === "town" ? 0.7 : 0.14,
      gain: track.bassGain * intensityBoost,
      dest: bgmGain,
      attack: 0.006,
    });
  }

  // Drums
  if (track.drumGain > 0) {
    if (track.kick.includes(inBar)) {
      tone({ freq: 130, freqEnd: 44, type: "sine", at, dur: 0.14, gain: 0.22 * track.drumGain * intensityBoost, dest: bgmGain });
    }
    if (track.snare.includes(inBar)) {
      noise({ at, dur: 0.11, gain: 0.1 * track.drumGain, type: "bandpass", freq: 1900, q: 0.8, dest: bgmGain });
    }
    if (track.hatEvery && inBar % track.hatEvery === 0) {
      const accent = inBar % 4 === 2;
      noise({
        at,
        dur: accent ? 0.07 : 0.035,
        gain: (accent ? 0.05 : 0.026) * track.drumGain * intensityBoost,
        type: "highpass",
        freq: 7500,
        dest: bgmGain,
      });
    }
  }
}

function sequencerTick() {
  if (!ctx || !playingTrack) return;
  if (ctx.state !== "running" || nextStepTime < ctx.currentTime - 0.25) {
    // 停止中・タブ復帰直後は過去ステップを一気に鳴らさず現在時刻へ寄せる
    nextStepTime = ctx.currentTime + 0.06;
    return;
  }
  const track = TRACKS[playingTrack];
  const bpm = track.bpm + (playingIntensity > 1 && playingTrack === "battle_boss" ? 8 : 0);
  const stepDur = 60 / bpm / 4; // sixteenth note
  while (nextStepTime < ctx.currentTime + 0.14) {
    scheduleStep(currentStep, nextStepTime);
    nextStepTime += stepDur;
    currentStep = (currentStep + 1) % 64;
  }
}

function startSequencer(track, intensity = 1) {
  const c = ensureContext();
  if (!c || !TRACKS[track]) return;
  if (playingTrack === track && playingIntensity === intensity && schedulerTimer) return;
  stopSequencer(true);
  playingTrack = track;
  playingIntensity = intensity;
  currentStep = 0;
  nextStepTime = c.currentTime + 0.06;
  bgmBaseTarget = track === "town" ? 0.55 : 0.8;
  bgmGain.gain.cancelScheduledValues(c.currentTime);
  bgmGain.gain.setTargetAtTime(bgmBaseTarget * (settings.bgmVolume / 100), c.currentTime, 0.25);
  schedulerTimer = setInterval(sequencerTick, 27);
  sequencerTick();
}

function stopSequencer(keepGain = false) {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
  playingTrack = null;
  if (!keepGain) bgmBaseTarget = 0;
  if (ctx && bgmGain && !keepGain) {
    bgmGain.gain.cancelScheduledValues(ctx.currentTime);
    bgmGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  }
}

// Switch BGM. track: "battle_normal" | "battle_boss" | "town" | null
// opts.intensity > 1 raises boss tempo / pressure (PHASE 2).
export function setBgm(track, opts = {}) {
  const intensity = opts.intensity || 1;
  desiredTrack = track || null;
  desiredIntensity = intensity;
  if (!desiredTrack) {
    stopSequencer();
    return;
  }
  if (!settings.bgm) {
    stopSequencer();
    return;
  }
  if (!ctx) return; // starts on first user gesture via unlockAudio()
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  startSequencer(desiredTrack, intensity);
}

export function stopBgm() {
  setBgm(null);
}

export function getCurrentBgm() {
  return { desired: desiredTrack, playing: playingTrack, intensity: desiredIntensity };
}
