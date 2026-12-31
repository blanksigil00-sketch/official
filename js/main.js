import { loadGameData } from "./dataLoader.js";
import {
  STAT_KEYS,
  allocateAp,
  calcFreeSp,
  calcStartBonusUsed,
  getRecommendedStartBonus,
  normalizeStartBonus,
  computePlayerBuild,
  MYSTERY_SIGIL_ID,
  SIGIL_SLOTS,
  getSigilCatalog,
} from "./growth.js";
import {
  abandonQuest,
  acceptQuest,
  buyBlueprint,
  buyConsumable,
  clearPouch,
  moveFromPouch,
  moveToPouch,
  restockPouchFromPreset,
  sellConsumable,
  sellEquipment,
  syncPouchPreset,
  buyPouchExpansion,
  getPouchCapacity,
  getPouchUpgradeCost,
  pouchExpansionNeedsConfirm,
  enhanceEquipment,
  sellAllValuables,
  sellDeliveryItem,
  checkPendingScenarios,
  claimQuestReward,
  createEquipmentInstance,
  createNewPlayer,
  createRandomDropEquipment,
  deleteSlot,
  exportPlayerCode,
  importPlayerCode,
  loadAllSlots,
  markScenarioRead,
  applyEquipPreset,
  changeMainJob,
  changeSubLine,
  hasClearedMainStory,
  clearEquipPreset,
  renameEquipPreset,
  saveEquipPreset,
  recoverInterruptedExpedition,
  renamePlayer,
  saveSlot,
  getQuestProgress,
  normalizeEquipPresets,
  addSigilInstance,
  createSigilInstance,
  identifySigils,
  reforgeSigils,
  sigilEquippedSlot,
  equipSigil,
  toggleSigilLock,
  unequipSigil,
  STORAGE_KEY,
} from "./state.js";
import {
  cancelMealOrder,
  completeClearedMapsFromDefeated,
  createExpedition,
  executeBranchCamp,
  executeBranchScavenge,
  finalizeExpeditionDefeat,
  finalizeExpeditionSafe,
  isMapUnlocked,
  normalizeCourse,
  openTreasureStep,
  orderMeal,
  pickStepEnemyId,
  createVirtualExpedition,
  finalizeVirtualExpedition,
  virtualEnemyDef,
  createLabyrinthExpedition,
  isLabyrinthUnlocked,
  finalizeLabyrinthExpedition,
  labyrinthEnemyDef,
  normalizeLabyrinthTier,
} from "./expedition.js";
import { battleSpeedDef, battleWaitFor, normalizeBattleSpeed } from "./calc.js";
import {
  JUST_PARRY_CONFIG,
  advanceBattleStep,
  advanceUntilPlayerTurn,
  canUseSkill,
  createBattle,
  createTrainingSession,
  executePlayerAction,
  applySwordSeal,
  getPendingEnemyAttack,
  judgeJustParryInput,
  normalizeTrainingWeakElement,
  resetTrainingSession,
  restoreTrainingSnapshot,
  syncBattleToExpedition,
} from "./battle.js";
import { cancelBattleVfx, flushBattleVfx, setVfxSpeedScale, triggerForgeStrikeAnimation } from "./vfx.js";
import {
  getSoundSettings,
  initSoundOnFirstGesture,
  playSe,
  setBgm,
  setBgmEnabled,
  setBgmVolume,
  setPreMuteSettings,
  setSeEnabled,
  setSeVolume,
} from "./sound.js";
import { renderApp } from "./ui/index.js";
import { battleSkillEntries, isBlueprintUnlocked, sortConsumables } from "./ui/common.js";
import { renderTimelineCells } from "./ui/battleView.js";
import { renderCodexBody } from "./ui/baseView.js";
import { MILKA_QUOTES } from "./ui/townView.js";

const root = document.getElementById("app");

const BALDO_QUOTES = {
  enter: "「おう、{{name}}。魔獣の甲殻を持ってこい。要塞の砲撃に耐える防具を叩き出してやるぜ」",
  selectReady: (name) => `「『${name}』だな、{{name}}。素材は揃ってる。今すぐ炉にぶち込んで叩き上げてやるよ！」`,
  selectMissing: (name) => `「『${name}』を作るなら、まだ素材か金が足りねえな、{{name}}。荒野か外縁防衛線で剥ぎ取ってこい」`,
  forged: (name) => `「カンッ……よし、上出来だ、{{name}}！ 『${name}』の完成だ。そいつでハルファスの鉄装甲をブチ抜け！」`,
  enhanced: (name) => `「カンッ……いい音だ、{{name}}。『${name}』、一段と鋭くなったぜ」`,
};

const THEME_STORAGE_KEY = "blank_sigil_theme_v1";
let memoryTheme = null;
function loadTheme() {
  try {
    const t = typeof localStorage !== "undefined" ? localStorage.getItem(THEME_STORAGE_KEY) : null;
    return t === "light" || t === "dark" ? t : memoryTheme || "dark";
  } catch {
    return memoryTheme || "dark";
  }
}
function persistTheme(theme) {
  memoryTheme = theme;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* 保存できない環境ではメモリで保持する */
  }
}

const SPEED_STORAGE_KEY = "blank_sigil_battle_speed_v1";
let memorySpeed = null;
function loadBattleSpeed() {
  try {
    const t = typeof localStorage !== "undefined" ? localStorage.getItem(SPEED_STORAGE_KEY) : null;
    return t === null ? memorySpeed || 1 : normalizeBattleSpeed(t);
  } catch {
    return memorySpeed || 1;
  }
}
function persistBattleSpeed(speed) {
  memorySpeed = speed;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(SPEED_STORAGE_KEY, String(speed));
  } catch {
    /* 保存できない環境ではメモリで保持する */
  }
}

const JUST_PARRY_STORAGE_KEY = "blank_sigil_just_parry_v1";
let memoryJustParry = null;
function loadJustParryEnabled() {
  try {
    const t = typeof localStorage !== "undefined" ? localStorage.getItem(JUST_PARRY_STORAGE_KEY) : null;
    if (t === "0") return false;
    if (t === "1") return true;
    return memoryJustParry ?? true;
  } catch {
    return memoryJustParry ?? true;
  }
}
function persistJustParryEnabled(enabled) {
  memoryJustParry = Boolean(enabled);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(JUST_PARRY_STORAGE_KEY, enabled ? "1" : "0");
    }
  } catch {
    /* 保存できない環境ではメモリで保持する */
  }
}

const app = {
  data: null,
  theme: loadTheme(),
  justParryEnabled: loadJustParryEnabled(), // 1x時ジャストパリィ（既定ON）
  justParry: null, // 予兆フェーズ中のみ { tier, windowMs, hitTime, input, ... }
  parryTapOverlay: false, // 予兆〜着弾後220msの全画面タップ受付・吸収オーバーレイ表示中か
  parryOverlayTimer: 0, // オーバーレイ解除タイマー
  battleInputLockUntil: 0, // 着弾後の誤爆防止ロック（performance.now基準）
  screen: "home", // home | select | create | play
  slotIdx: 0,
  player: null,
  tab: "hunt",
  townSubTab: "forge",
  equipSelectedSlot: "weapon",
  forgeSlotFilter: "weapon",
  forgeWeaponTypeFilter: "all", // all | sword | greatsword | dagger | axe | spear | staff | bow | crossbow | fist | other
  forgeMode: "craft", // craft | enhance
  forgeEnhanceUid: null,
  forgeSelectedId: null,
  helpOpen: false,
  tutorial: null,
  forgeOnlyCraftable: false,
  baldoQuote: BALDO_QUOTES.enter,
  selectedCourse: 3,
  labyrinthTier: 1, // v1.1.17 迷宮の難易度帯 1〜5
  labyrinthMsg: "",
  trainingMode: "normal", // normal | armored | parry
  trainingDefChoice: "standard", // soft | standard | hard
  trainingHpPreset: 100, // 100 | 30 | 15
  trainingEnemyCount: 1, // v1.2 一対多数の訓練用 1〜3体
  trainingWeakElement: null, // v1.2.05 木馬の弱点属性 null=なし | fire/water/wind/thunder/earth/dark/light
  trainingPrevSpeed: null, // 模擬戦人形で1xへ寄せた速度の復元用
  battleSpeed: loadBattleSpeed(), // 1 | 2 | 3
  saveCopyMsg: "",
  debugOpen: false,
  renameOpen: false,
  expedition: null,
  battle: null,
  showItemMenu: false,
  battleSkillPage: 0, // v1.0.34 スキル6枠ページ制の現在ページ
  battleModal: null, // null | "log" | "analysis"
  battleAnimating: false,
  battleSeq: 0, // 非同期戦闘シーケンスの世代（撤退・画面遷移で無効化）
  sound: getSoundSettings(),
  hoverAvWeight: 1.0,
  scenarioQueue: [],
  activeScenario: null,
  scenarioLineIdx: 0,
  exportedCode: "",
  saveNotice: "", // 保存失敗・別タブ競合の警告（設定タブに表示）
  saveWarned: false, // 保存失敗アラートは解消するまで1回だけ
  presetMsg: "",
  presetPreviewIndex: null, // 探索タブでプレビュー中のマイセット枠（v1.1.12）
  equipSubTab: "gear", // gear（武具・マイセット）| sigil（刻印石）| reforge（再刻印）
  itemBoxSubTab: "pouch", // pouch（ポーチ）| materials（素材）
  sigilSelectedSlot: "passive1", // 刻印画面で選択中の枠
  sigilSelectedUid: null, // 刻印一覧で選択中の個体
  sigilKindFilter: "all", // all | active | passive
  sigilRarityFilter: "all", // all | uncommon | rare | epic | mythic | mystery
  sigilMsg: "", // 刻印画面の1行フィードバック
  reforgeSelectedUids: [], // 再刻印の材料選択
  reforgeResultUid: null, // 再刻印で生まれた刻印石（結果表示用）
  exploreChapter: null, // 探索タブで前回選択した章（null=解放済み最新章）
  exploreSelectedMapId: null, // 探索2段階UIで展開中のダンジョンID（null=未展開）
  equipSelectedUid: null, // 装備グリッドで選択中の個体（詳細欄に出す）
  equipWeaponTypeFilter: "all", // 装備グリッド（武器）の武器種フィルタ
  equipSort: "standard", // standard | rarity-desc | rarity-asc（v1.1.14 装備一覧の並び順）
  forgeCraftSort: "rarity-desc", // standard | rarity-desc | rarity-asc（v1.1.14 鍛造一覧の並び順、v1.2.2 初期表示はレア度高い順）
  pouchBoxFilter: "all", // all | heal | support | hinder（v1.0.25 ポーチ右リスト）
  materialFilter: "all", // all | material | delivery（v1.0.25 素材タブ）
  shopMode: "buy", // buy | sell
  shopSellFilter: "consumable", // consumable | material | equip
  shopBuyFilter: "all", // all | heal | support | hinder（v1.0.24 道具屋カテゴリ）
  boardFilter: "all", // all | hunt | collect | deliver（v1.0.24 掲示板）
  dinerFilter: "all", // all | attack | defense | speed | drop（v1.0.24 食事処）
  pouchSelectedId: null, // ポーチ詳細選択中アイテム
  sonicElement: "fire", // アトリビュートソニックの選択属性
  pouchPrepFilter: "all", // all | heal | support | hinder（v1.0.35 探索タブのポーチ準備）
  pouchPrepSelectedId: null, // v1.0.35 探索タブのポーチ準備で選択中アイテム
  battlePouchSelectedId: null, // v1.0.25 戦闘中ポーチ選択中アイテム
  milkaQuote: null, // v1.0.25 食事処ミルカの台詞（null=入店時）
  storyReactions: [], // v1.0.38 モーダルにしない小反応（帰還・分岐・宝箱画面）
  pendingStoryReactions: [], // v1.0.38 初回進入小反応（最初の戦闘ログへ入れる）
  forgeKind: "weapon", // weapon | armor（v1.0.24 鍛冶屋1段目）
  forgeArmorSlotFilter: "head", // head | body | legs | accessory（v1.0.24 鍛冶屋2段目・防具）
  codexCategory: null, // null（入口のみ）| enemies | consumables | equipments | offhand | materials（v1.1.13 図鑑の遅延描画）
  codexQuery: "", // v1.0.24 図鑑検索
  trainingDetailOpen: false, // v1.0.24 戦闘中「訓練詳細」モーダル
  itemMsg: "", // ポーチ＆ボックス／道具屋の1行フィードバック
  // D-10：未保存入力テキストの退避先。再描画（ヘルプ開閉等）で消えないよう
  // inputイベントでここへ保持し、各ビューはドラフトを優先して描く。
  importCodeDraft: "", // タイトル画面のセーブコード貼り付け欄
  settingsRenameDraft: null, // 設定タブの名前入力（null=現在の名前を表示）
  renameDraft: null, // 名前変更モーダルの入力（null=現在の名前を表示）
  presetNameDrafts: {}, // マイセット名入力 {枠index: 入力中テキスト}
  createForm: {
    name: "",
    mainJobId: null,
    subLineIds: [],
    bonusStartStats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])),
    bonusTouched: false,
  },
};

// D-01：表示中のセーブコードが別キャラ／古い進行のものにならないよう初期化する。
function resetSaveCodeState() {
  app.exportedCode = "";
  app.saveCopyMsg = "";
}

// D-06：スロット切替・新規作成・タイトル戻りでUI状態を一括初期化する。
// 別キャラの育成スナップショット・施設フィルタ・モーダル・入力ドラフト等を
// 持ち越さない。テーマ／戦闘速度／ジャストパリィ設定／訓練設定などの
// 環境設定と、呼び出し側が設定する screen・slotIdx・player は触らない。
function resetUiState() {
  app.tab = "hunt";
  app.labyrinthMsg = "";
  app.townSubTab = "forge";
  app.equipSelectedSlot = "weapon";
  app.forgeSlotFilter = "weapon";
  app.forgeWeaponTypeFilter = "all";
  app.forgeMode = "craft";
  app.forgeEnhanceUid = null;
  app.forgeSelectedId = null;
  app.forgeOnlyCraftable = false;
  app.forgeKind = "weapon";
  app.forgeArmorSlotFilter = "head";
  app.forgeEnhanceCat = undefined;
  app.forgeSort = "rarity-desc"; // 強化一覧の初期表示もレア度高い順（v1.2.2）
  app.baldoQuote = BALDO_QUOTES.enter;
  app.milkaQuote = null;
  app.storyReactions = [];
  app.pendingStoryReactions = [];
  app.helpOpen = false;
  app.helpSection = null;
  app.tutorial = null;
  app.debugOpen = false;
  app.renameOpen = false;
  app.expedition = null;
  app.battle = null;
  app.showItemMenu = false;
  app.battleModal = null;
  app.battleGrowthOpen = false;
  app.trainingDetailOpen = false;
  app.hoverAvWeight = 1.0;
  app.scenarioQueue = [];
  app.activeScenario = null;
  app.scenarioLineIdx = 0;
  app.presetMsg = "";
  app.itemMsg = "";
  app.equipSubTab = "gear";
  app.itemBoxSubTab = "pouch";
  app.sigilSelectedSlot = "passive1";
  app.sigilSelectedUid = null;
  app.sigilKindFilter = "all";
  app.sigilRarityFilter = "all";
  app.sigilMsg = "";
  app.reforgeSelectedUids = [];
  app.reforgeResultUid = null;
  app.exploreChapter = null;
  app.exploreSelectedMapId = null;
  app.equipSelectedUid = null;
  app.equipWeaponTypeFilter = "all";
  app.equipSort = "standard";
  app.forgeCraftSort = "rarity-desc";
  app.pouchBoxFilter = "all";
  app.materialFilter = "all";
  app.shopMode = "buy";
  app.shopSellFilter = "consumable";
  app.shopBuyFilter = "all";
  app.boardFilter = "all";
  app.dinerFilter = "all";
  app.pouchSelectedId = null;
  app.pouchPrepFilter = "all";
  app.pouchPrepSelectedId = null;
  app.battlePouchSelectedId = null;
  app.codexCategory = null;
  app.codexQuery = "";
  app.growthSnapshot = null;
  app.battleGrowthSnapshot = null;
  app.lvUpPromptDone = false;
  app.branchFocus = 0;
  app.branchShownAt = 0;
  app.encounterBanner = null;
  app.subFilter = "all";
  app.importCodeDraft = "";
  app.settingsRenameDraft = null;
  app.renameDraft = null;
  app.presetNameDrafts = {};
  app.saveNotice = "";
  app.saveWarned = false;
  app.createForm = {
    name: "",
    mainJobId: null,
    subLineIds: [],
    bonusStartStats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])),
    bonusTouched: false,
  };
  resetSaveCodeState();
}

// D-03：連打による二重購入・二重鍛造・二重強化などを防ぐ短時間ロック。
// 同じ操作（対象込み）が300ms以内に再実行されたら2回目を捨てる。
// ダブルクリックの間隔（通常300ms未満）だけを弾き、正規の連続操作
// （1個ずつ繰り返し買う等）は妨げない。
const GUARDED_ACTION_WINDOW_MS = 300;
const lastGuardedActionAt = new Map();
function guardedActionKey(act, el) {
  const d = el?.dataset || {};
  switch (act) {
    case "buy-item":
    case "sell-consumable":
    case "sell-delivery":
      return `${act}:${d.id || ""}`;
    case "craft-equip":
    case "craft-equip-and-wear":
      return `craft:${d.id || ""}`;
    case "enhance-equip":
    case "sell-equip":
      return `${act}:${d.uid || ""}`;
    case "meal-order":
    case "meal-cancel":
      return "meal";
    case "quest-claim":
    case "quest-abandon":
      return `${act}:${d.id || ""}`;
    case "preset-save":
    case "preset-clear":
      return `${act}:${d.index || ""}`;
    case "buy-blueprint":
    case "buy-pouch-expansion":
    case "sell-valuables-all":
    case "quest-claim-all":
    case "open-treasure":
    case "branch-scavenge":
    case "branch-camp":
    case "exp-next-step":
    case "exp-redeploy":
    case "start-expedition":
    case "start-labyrinth":
      return act;
    default:
      return null;
  }
}
function isDuplicateGuardedAction(act, el) {
  const key = guardedActionKey(act, el);
  if (!key) return false;
  const now = performance.now();
  const last = lastGuardedActionAt.get(key);
  if (last !== undefined && now - last < GUARDED_ACTION_WINDOW_MS) return true;
  lastGuardedActionAt.set(key, now);
  return false;
}
// 確認ダイアログをキャンセルした場合は実行されていないので、
// 直後の再クリックが連打ロックに食われないよう解除する。
function clearGuardedAction(act, el) {
  const key = guardedActionKey(act, el);
  if (key) lastGuardedActionAt.delete(key);
}

function persist() {
  // 訓練中はポーチ消費等がセーブへ漏れないよう保存しない（終了時に復元して保存）
  if (app.expedition?.isTraining) return;
  if (!app.player) return;
  const result = saveSlot(app.slotIdx, app.player, { data: app.data });
  if (result.ok) {
    app.saveWarned = false;
    if (app.saveNotice) app.saveNotice = "";
    // 進行が進んだら、表示中のコードは古くなるので消す（コピー時は再生成する）。
    if (app.exportedCode) resetSaveCodeState();
    return;
  }
  // B-03/B-04：保存失敗・競合を無言で握り潰さない。警告は解消まで1回だけ出す。
  if (result.reason === "conflict") {
    app.saveNotice = "別のタブでこの記録が更新されたため、このタブの保存を止めました。タイトルへ戻って再開し直してください（このタブの進行はセーブコード出力で退避できます）。";
  } else {
    app.saveNotice = "セーブの保存に失敗しました（容量超過・プライベートモード等）。このままではリロードで巻き戻ります。設定タブからセーブコードを出力して退避してください。";
  }
  if (!app.saveWarned) {
    app.saveWarned = true;
    alert(app.saveNotice);
  }
}

function enqueueScenarios(list) {
  if (!list || list.length === 0) return;
  for (const sc of list) {
    if (!app.scenarioQueue.some((q) => q.id === sc.id) && app.activeScenario?.id !== sc.id) {
      app.scenarioQueue.push(sc);
    }
  }
  if (!app.activeScenario) openNextScenario();
}

function openNextScenario() {
  if (app.scenarioQueue.length === 0) {
    app.activeScenario = null;
    app.scenarioLineIdx = 0;
    return;
  }
  app.activeScenario = app.scenarioQueue.shift();
  app.scenarioLineIdx = 0;
}

// 初回実戦チュートリアル（各タイミング1回のみ・スキップ可・既読はplayer.flags）
function maybeShowTutorial(flagId, title, text) {
  if (!app.player || app.tutorial) return false;
  if (app.player.flags?.[flagId]) return false;
  app.tutorial = { id: flagId, title, text };
  return true;
}

function checkFirstReturnTutorial() {
  maybeShowTutorial(
    "tut_first_return",
    "帰還したら",
    "「おう、{{name}}、よく戻った。持ち帰った素材で鍛冶屋の装備を鍛造・強化し、装備タブのポーチで一括補充してから次へ挑みな。納品品の換金は道具屋、依頼は掲示板だ。腹ごしらえは食事処『灰の竈』で注文しておけ」"
  );
}

function syncPlayerSettings() {
  if (!app.player) return;
  app.selectedCourse = normalizeCourse(app.player.settings?.expeditionCourse || 3);
  app.labyrinthTier = normalizeLabyrinthTier(app.player.settings?.labyrinthTier || 1);
  // 速度はセーブ側の設定を優先し、無ければlocalStorageの保持値を使う
  app.battleSpeed = normalizeBattleSpeed(app.player.settings?.battleSpeed ?? loadBattleSpeed());
  applyBattleSpeed();
  if (app.player.settings?.theme === "light" || app.player.settings?.theme === "dark") {
    app.theme = app.player.settings.theme;
    persistTheme(app.theme);
  }
  if (typeof app.player.settings?.justParry === "boolean") {
    app.justParryEnabled = app.player.settings.justParry;
    persistJustParryEnabled(app.justParryEnabled);
  }
}

function savePlayerSettings() {
  if (!app.player) return;
  if (!app.player.settings) app.player.settings = {};
  app.player.settings.expeditionCourse = normalizeCourse(app.selectedCourse);
  app.player.settings.labyrinthTier = normalizeLabyrinthTier(app.labyrinthTier);
  delete app.player.settings.autoBranchPolicy;
  app.player.settings.battleSpeed = normalizeBattleSpeed(app.battleSpeed);
  app.player.settings.theme = app.theme;
  app.player.settings.justParry = Boolean(app.justParryEnabled);
  persist();
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// 戦闘の間：1xは360/420ms、2xは50%、3xは25%（下限100ms）
const battleWaitMs = (normalMs) => battleWaitFor(app.battleSpeed, normalMs);

// 速度設定をCSS変数（--vfx-speed）とVFXモジュールへ反映する
function applyBattleSpeed() {
  const def = battleSpeedDef(app.battleSpeed);
  setVfxSpeedScale(def.vfxMult, def.cutinMult);
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--vfx-speed", String(def.vfxMult));
  }
}

function updateSpeedButtonLabels() {
  for (const btn of root.querySelectorAll('[data-action="cycle-battle-speed"] .speed-label')) {
    btn.textContent = `速度: ${app.battleSpeed}x`;
  }
}

function setBattleSpeed(next) {
  app.battleSpeed = normalizeBattleSpeed(next);
  persistBattleSpeed(app.battleSpeed);
  applyBattleSpeed();
  // 予兆中に倍速へ切り替えたら受付を終了する（早押しロック済みならMISS維持）
  if (app.battleSpeed !== 1) cancelJustParry();
  if (app.player) savePlayerSettings();
  if (app.battleAnimating) {
    // 演出中は全体再描画せずボタン表示だけ差し替える（ポップアップ消滅防止）
    updateSpeedButtonLabels();
    return;
  }
  render(false);
}

function cancelBattleSequence() {
  app.encounterBanner = null;
  app.encounterGateResolve?.();
  app.encounterGateResolve = null;
  app.battleSeq += 1;
  app.battleAnimating = false;
  app.battleModal = null;
  cancelJustParry();
}

// ---------------------------------------------------------------------------
// ジャストパリィ予兆フェーズ（1xのみ）
// 敵のダメージ攻撃の直前に告知SE＋収束リングを出し、着弾時刻 hitTime との
// 差で JUST / MISS（早押しロック）/ 見送り を判定する。全体再描画はせず、
// リングとボタンのDOMだけを直接更新する（ポップアップ消滅・遅延防止）。
// ---------------------------------------------------------------------------
// 全画面タップ受付オーバーレイ（#parry-tap-overlay）。
// 予兆開始で有効化し、着弾・解決後も postAttackInputLockMs（220ms）残して
// 遅押しタップを吸収する（下のコマンドボタンを誤爆させない）。
// システムボタン帯（戦闘上段バー・訓練HUD・ステージ右上ツール・
// デッキ内の速度／撤退／訓練終了）はオーバーレイの外／上にある。
function ensureParryTapOverlay() {
  app.parryTapOverlay = true;
  if (app.parryOverlayTimer) {
    clearTimeout(app.parryOverlayTimer);
    app.parryOverlayTimer = 0;
  }
  if (typeof document === "undefined" || document.getElementById("parry-tap-overlay")) return;
  const wrap = document.querySelector(".battle-main-wrap");
  if (!wrap) return;
  const overlay = document.createElement("div");
  overlay.id = "parry-tap-overlay";
  overlay.setAttribute("aria-hidden", "true");
  wrap.appendChild(overlay);
}

function scheduleParryOverlayRelease() {
  if (app.parryOverlayTimer) clearTimeout(app.parryOverlayTimer);
  app.parryOverlayTimer = setTimeout(() => {
    app.parryOverlayTimer = 0;
    if (app.justParry) return; // 次の予兆が始まっていたら残す
    app.parryTapOverlay = false;
    document.getElementById("parry-tap-overlay")?.remove();
  }, JUST_PARRY_CONFIG.postAttackInputLockMs);
}

// D-15：ジャストパリィのガイドボタンUIは撤去済み（全画面タップ＋リング表示のみ）。

function finishJustParry(result) {
  const jp = app.justParry;
  if (!jp || jp.done) return;
  jp.done = true;
  app.lastJustParryDiffMs = jp.diffMs ?? null;
  for (const t of jp.timers) clearTimeout(t);
  if (jp.rafId) cancelAnimationFrame(jp.rafId);
  app.justParry = null;
  document.querySelector(".just-parry-ring-wrap")?.remove();
  // 解決直後もオーバーレイを220ms残して遅押しを吸収する
  if (app.parryTapOverlay) scheduleParryOverlayRelease();
  jp.resolve(result);
}

// 撤退・タイトル・タブ切替・倍速化・設定OFFで受付を打ち切る。
// 早押しロック済みの場合はMISSを維持し、それ以外は見送り扱い。
function cancelJustParry() {
  const jp = app.justParry;
  if (!jp) return;
  finishJustParry(jp.input === "miss" ? "miss" : "pass");
}

function handleJustParryInput(now = performance.now()) {
  const jp = app.justParry;
  if (!jp || jp.done || jp.input) return; // 1攻撃につき最初の1入力のみ（連打無効）
  jp.diffMs = now - jp.hitTime;
  const judged = judgeJustParryInput(jp.diffMs, jp.windowMs);
  if (judged === "just") {
    jp.input = "just";
    finishJustParry("just"); // 即時着弾処理へ（ヒットストップはシーケンス側）
  } else if (judged === "miss") {
    jp.input = "miss"; // 即時ロック。以後の入力は無効、着弾でカウンター
    playSe("parry_lock");
  }
  // "late"（遅押し）は見送り。着弾後220msのオーバーレイ吸収で誤爆も防ぐ。
}

function runJustParryTelegraph(pending) {
  return new Promise((resolve) => {
    const start = performance.now();
    const jp = {
      tier: pending.tier,
      windowMs: pending.windowMs,
      hitTime: start + pending.approachMs,
      input: null,
      done: false,
      timers: [],
      rafId: 0,
      resolve,
    };
    app.justParry = jp;
    playSe(pending.tier === "heavy" ? "parry_warn_heavy" : "parry_warn");

    // 全画面タップ受付を有効化し、リングとガイドバーをDOM直接更新で点灯
    // （全体再描画しない）。リングはモンスターSVG専用ステージ内のみに重ねる。
    ensureParryTapOverlay();
    const visual = document.querySelector(".stage-center-visual") || document.getElementById("battle-enemy-panel");
    if (visual && !visual.querySelector(".just-parry-ring-wrap")) {
      const wrap = document.createElement("div");
      wrap.className = "just-parry-ring-wrap";
      wrap.setAttribute("aria-hidden", "true");
      const heavyCls = pending.tier === "heavy" ? " is-heavy" : "";
      wrap.innerHTML =
        `<div class="just-parry-ring-target${heavyCls}"></div>` +
        `<div class="just-parry-ring-outer${heavyCls}" id="just-parry-ring-outer"></div>`;
      visual.appendChild(wrap);
    }

    const animate = () => {
      if (jp.done) return;
      const now = performance.now();
      const remain = jp.hitTime - now;
      const ring = document.getElementById("just-parry-ring-outer");
      if (ring) {
        const progress = Math.min(1, Math.max(0, 1 - remain / pending.approachMs));
        const scale = 2.3 - 1.3 * progress; // 着弾時刻に基準円（scale 1.0）と重なる
        ring.style.transform = `scale(${scale.toFixed(3)})`;
        ring.style.opacity = String(0.45 + 0.55 * progress);
      }
      jp.rafId = requestAnimationFrame(animate);
    };
    jp.rafId = requestAnimationFrame(animate);

    // 着弾時刻：早押しロック済みならカウンターヒットとして即解決。
    // 未入力の場合は判定幅の後半（+windowMs）までJUST受付を続ける。
    jp.timers.push(
      setTimeout(() => {
        if (jp.input === "miss") finishJustParry("miss");
      }, pending.approachMs)
    );
    jp.timers.push(
      setTimeout(
        () => finishJustParry(jp.input === "miss" ? "miss" : "pass"),
        pending.approachMs + pending.windowMs
      )
    );
  });
}

// 画面状態に合わせてBGMを自動切替する（同一トラックなら再起動しない）
function syncBgm() {
  if (app.screen === "home" || app.screen === "select" || app.screen === "create") {
    setBgm("town");
    return;
  }
  if (app.expedition?.mode === "battle" && app.battle) {
    if (app.battle.phase === "victory" || app.battle.phase === "defeat") {
      setBgm(null); // 勝利ジングル／敗北の余韻を邪魔しない
    } else if (app.battle.enemy.isBoss) {
      setBgm("battle_boss", { intensity: app.battle.enemy.phase2Active ? 2 : 1 });
    } else {
      setBgm("battle_normal");
    }
    return;
  }
  // 拠点・街・編成・スキル・探索分岐／結果画面は控えめな街BGM
  setBgm("town");
}

// 直近ステップのログから、実況ウィンドウに出す1行を選ぶ
function updateNarration(fromLogIdx) {
  if (!app.battle) return;
  const logs = app.battle.logs.slice(fromLogIdx);
  if (logs.length === 0) return;
  const score = (l) => {
    let v = { highlight: 65, danger: 60, voice: 58, warn: 50, good: 48, normal: 40, sys: 35, muted: 20 }[l.tone] || 40;
    if (l.text.includes("装甲解体")) v = 100;
    else if (l.text.includes("第二形態")) v = 96;
    else if (l.text.includes("撃破")) v = 94;
    else if (l.text.includes("壊滅")) v = 92;
    else if (l.text.includes("ジャストパリィ")) v = 91;
    else if (l.text.includes("カウンター被弾") || l.text.includes("早押しカウンター")) v = 93;
    else if (l.text.includes("パリィ") && l.text.includes("成功")) v = 90;
    else if (l.text.includes("予兆") && (l.text.includes("粉砕") || l.text.includes("キャンセル"))) v = 84;
    else if (l.text.includes("会心") || l.text.includes("背水")) v = 82;
    if (l.text.startsWith("[恩恵")) v -= 25;
    return v;
  };
  const best = logs.reduce((a, b) => (score(b) >= score(a) ? b : a), logs[0]);
  app.battle.narration = best.text;
}

// 1ステップ分のログ／VFXイベントからSEを選んで鳴らす
function playStepSe({ logs = [], events = [], actor = null }) {
  const text = logs.map((l) => l.text).join("\n");
  const hasEffect = (kind) => events.some((e) => e.type === "effect" && e.kind === kind);
  const popups = events.filter((e) => e.type === "popup");
  const isParry = hasEffect("parry") || (text.includes("パリィ") && text.includes("成功"));
  const isCrit = popups.some((e) => e.label && (e.label.includes("会心") || e.label.includes("背水")));

  if (hasEffect("armor_break") || text.includes("装甲解体")) playSe("armor_break");
  const atkFx = events.find((e) => e.type === "effect" && e.kind && e.kind !== "parry" && e.kind !== "armor_break");
  if (isParry) playSe("parry");
  else if (atkFx?.ultimate) playSe("atk_ultimate");
  else if (atkFx) playSe(`atk_${atkFx.kind}`);
  if (atkFx?.weak) playSe("atk_weak");
  if (isCrit && !isParry) playSe("crit");

  if (popups.some((e) => e.target === "player" && e.style === "heal")) playSe("heal");
  const isParryCounter = popups.some((e) => e.target === "player" && e.style === "counter")
    || text.includes("カウンター被弾");
  if (isParryCounter) playSe("parry_counter");
  else if (actor === "enemy" && !isParry && popups.some((e) => e.target === "player" && e.style === "danger")) {
    playSe("damage");
  }
}

function playTerminalSe() {
  if (!app.battle) return;
  if (app.battle.phase === "victory") {
    playSe("enemy_down");
    playSe("victory");
    if (app.battle.result?.leveledUp?.length) {
      setTimeout(() => playSe("levelup"), Math.round(520 * battleSpeedDef(app.battleSpeed).vfxMult));
    }
  } else if (app.battle.phase === "defeat") {
    if (!app.expedition?.isTraining) playSe("defeat");
  }
}

async function waitWhileScenario(token) {
  while (token === app.battleSeq && (app.activeScenario || app.tutorial)) {
    await sleep(180);
  }
}

// プレイヤー行動後（または戦闘開始時）に、間を置きながら敵ターン→次手番まで進める。
// phase="animating" の間は操作ロックされ、撤退・画面遷移で token が変われば即中断する。
async function runBattleSequence(token, initialWaitMs, opts = {}) {
  try {
    await waitWhileScenario(token);
    if (token !== app.battleSeq || !app.battle) return;
    if (opts.encounter) {
      // エンカウント演出ウェイト：CTB・パリィ入力を完全ロックして敵を確認する間
      if (opts.gate) {
        await new Promise((resolve) => { app.encounterGateResolve = resolve; });
        app.encounterGateResolve = null;
      } else {
        await sleep(opts.encounterWaitMs ?? 850);
      }
      if (token !== app.battleSeq || !app.battle) return;
      app.encounterBanner = null;
      render(false);
      // 開幕1手目が敵先制＋1xなら追加350msの予備待機
      if (app.battleSpeed === 1 && app.justParryEnabled &&
          getPendingEnemyAttack(app.battle, app.player, app.data)) {
        await sleep(350);
        if (token !== app.battleSeq || !app.battle) return;
      }
    } else {
      await sleep(battleWaitMs(initialWaitMs));
    }

    let guard = 0;
    while (token === app.battleSeq && app.battle && guard++ < 24) {
      if (app.battle.phase === "victory" || app.battle.phase === "defeat") break;
      await waitWhileScenario(token);
      if (token !== app.battleSeq || !app.battle) return;

      // ジャストパリィ予兆フェーズ（1x・設定ON・探索画面表示中のみ）。
      // 2x/3x、継続ダメージ、バフ/デバフ行動、スキル版パリィ構え中は
      // getPendingEnemyAttack が null を返すか条件で弾かれ、完全スキップ。
      let jpResult = null;
      const jpPending =
        app.battleSpeed === 1 &&
        app.justParryEnabled &&
        (app.tab === "hunt" || app.tab === "labyrinth") &&
        !app.battleModal &&
        !document.hidden
          ? getPendingEnemyAttack(app.battle, app.player, app.data)
          : null;
      if (jpPending) {
        jpResult = await runJustParryTelegraph(jpPending);
        if (token !== app.battleSeq || !app.battle) return;
      }

      const fromLogIdx = app.battle.logs.length;
      const step = advanceBattleStep(app.battle, app.player, app.expedition, app.data, {
        justParry: jpResult,
        justParryDiffMs: jpPending ? app.lastJustParryDiffMs : null,
      });
      if (jpPending) {
        // 着弾直後の遅押しが次ターンのコマンドへ誤爆しないよう220msロック
        app.battleInputLockUntil = performance.now() + JUST_PARRY_CONFIG.postAttackInputLockMs;
      }
      const logs = app.battle.logs.slice(fromLogIdx);
      const events = [...app.battle.vfxQueue];
      updateNarration(fromLogIdx);

      if (step.actor === "player" && app.battle.phase === "waiting_player") {
        // 次手番到達：420msの間を置いてから操作ロックを解除する
        app.battle.phase = "animating";
        persist();
        render(true);
        playStepSe({ logs, events, actor: "player" });
        await sleep(battleWaitMs(420));
        if (token !== app.battleSeq || !app.battle) return;
        app.battle.phase = "waiting_player";
        app.battleAnimating = false;
        render(false);
        return;
      }

      const terminal = app.battle.phase === "victory" || app.battle.phase === "defeat";
      if (!terminal) app.battle.phase = "animating";
      if (app.battle.phase === "victory" && app.battle.result?.pendingScenarios?.length) {
        enqueueScenarios(app.battle.result.pendingScenarios);
      }
      persist();
      render(true);
      playStepSe({ logs, events, actor: step.actor });
      if (terminal) {
        playTerminalSe();
        app.battleAnimating = false;
        return;
      }
      // JUST成功時は短いヒットストップを挟む
      await sleep(battleWaitMs(420) + (jpResult === "just" ? JUST_PARRY_CONFIG.hitStopMs : 0));
    }

    // ガード上限到達時のフォールバック（ロック解除漏れ防止）
    if (token === app.battleSeq && app.battle && (app.battle.phase === "animating" || app.battle.phase === "running")) {
      app.battle.phase = "running";
      advanceUntilPlayerTurn(app.battle, app.player, app.expedition, app.data);
      app.battleAnimating = false;
      persist();
      render(true);
    }
  } catch (err) {
    console.error("battle sequence error", err);
    if (token === app.battleSeq && app.battle && app.battle.phase === "animating") {
      app.battle.phase = app.battle.player.hp > 0 && (app.battle.enemies || []).some((x) => x.hp > 0) ? "waiting_player" : app.battle.phase;
      app.battleAnimating = false;
      render(false);
    }
  }
}



let lastRenderedScreenTab = "";
function render(flushVfx = true) {
  // D-17：画面・タブが変わったら遅延VFXとカットインを取り消す。
  const screenTab = `${app.screen}/${app.tab}`;
  if (screenTab !== lastRenderedScreenTab) {
    if (lastRenderedScreenTab) cancelBattleVfx();
    lastRenderedScreenTab = screenTab;
  }
  document.body.setAttribute("data-theme", app.theme);
  renderApp(root, app);
  syncBgm();
  if (flushVfx && app.battle) {
    flushBattleVfx(app.battle);
  }
}

// v1.0.38 ストーリー小反応：新規モーダルを作らず、初回進入は戦闘ログ／
// 実況、帰還は探索結果画面の1行で出す。既存セーブの通過済み地点では
// visitedMaps と state.js の flags 補完により遅延発火しない。
const STORY_ENTRY_REACTIONS = {
  exp_supply_road: { speaker: "情景", text: "同じ幅で刻まれた石畳の先、規格外の傷跡だけが削り取られたように塞がれている。" },
  exp_carapace_trench: { speaker: "情景", text: "胸元の何もない場所に一度だけ指を触れ、すぐに装備の留め具を自分の手で締め直した。" },
  exp_fortress_outer: { speaker: "情景", text: "冷えた風の間から、一定の間隔で打ち下ろされる金属の音が遠く響いてくる。" },
  exp_still_market: { speaker: "老鍛冶師バルド（通信）", text: "「……ああ、聞こえてる。今はそれだけだ。先へ行け。」" },
  exp_frozen_library: { speaker: "情景", text: "通信石が微かに震え、槌を置く音だけが一度混じって、そのまま切れた。" },
  exp_palace_corridor: { speaker: "老鍛冶師バルド（通信）", text: "「……お前を拾った炉、まだ火を落としてねぇ。終わったら、ちゃんと帰ってこい。」" },
  exp_earth_core: { speaker: "情景", text: "手の中で少しだけ冷えた通信石を胸の奥へしまい、何も言わずに一歩前へ踏み出した。" },
};
const STORY_CH1_FIRST_RETURN = {
  speaker: "情景",
  text: "門をくぐると、焚き火の煙に混ざって竈の匂いが流れてきた。誰かが鍋の蓋を鳴らす音が、やけに近い。",
};
const STORY_LEON_RETURN = {
  speaker: "老鍛冶師バルド（通信）",
  text: "「……そうか。終わったんだな。……すまん、今日は炉の火、落とさせてくれ。」",
};

function queueReturnStoryReactions(exp, mode) {
  app.storyReactions = [];
  if (!exp || exp.isTraining || exp.isVirtual || exp.isLabyrinth || !app.player) return;
  app.player.flags = app.player.flags || {};
  const read = new Set(app.player.readScenarios || []);
  const mapDef = app.data?.byId?.maps?.[exp.mapId];
  if (
    String(mode || "").startsWith("summary_") &&
    (mapDef?.act || 1) === 1 &&
    !read.has("sc_03_halphas_clear") &&
    !app.player.flags.story_reaction_ch1_first_return
  ) {
    app.player.flags.story_reaction_ch1_first_return = true;
    app.storyReactions.push(STORY_CH1_FIRST_RETURN);
  }
  if (
    exp.mapId === "exp_deep_altar" &&
    mode === "summary_clear" &&
    !app.player.flags.story_reaction_leon_return
  ) {
    app.player.flags.story_reaction_leon_return = true;
    app.storyReactions.push(STORY_LEON_RETURN);
  }
}

function queueLeonReturnBeforeEarthCore(mapId) {
  if (mapId !== "exp_earth_core" || !app.player) return;
  app.player.flags = app.player.flags || {};
  if (app.player.flags.story_reaction_leon_return) return;
  const read = new Set(app.player.readScenarios || []);
  const cleared = new Set(app.player.clearedMaps || []);
  if (
    read.has("sc_55_leon_clear") ||
    cleared.has("exp_deep_altar") ||
    (app.player.defeatedEnemies?.mob_leon || 0) > 0
  ) {
    app.player.flags.story_reaction_leon_return = true;
    app.pendingStoryReactions.push(STORY_LEON_RETURN);
  }
}

// 確定処理の振り分け（通常探索／仮想戦闘／迷宮）。
function finalizeCurrentExpedition(mode) {
  const exp = app.expedition;
  if (!exp) return;
  if (exp.isVirtual) finalizeVirtualExpedition(exp, app.player, mode, app.data);
  else if (exp.isLabyrinth) finalizeLabyrinthExpedition(exp, app.player, mode, app.data);
  else if (mode === "summary_defeat") finalizeExpeditionDefeat(exp, app.player, app.data);
  else finalizeExpeditionSafe(exp, app.player, mode, app.data);
}

// --- Expedition Step Runner ---
function enterCurrentExpeditionStep() {
  const exp = app.expedition;
  if (!exp) return;
  const step = exp.steps[exp.stepIdx];
  if (!step) {
    finalizeCurrentExpedition("summary_clear");
    queueReturnStoryReactions(exp, "summary_clear");
    app.battle = null;
    checkFirstReturnTutorial();
    persist();
    render(false);
    return;
  }

  if (step.type === "treasure") {
    if (app.pendingStoryReactions.length) {
      app.storyReactions = app.pendingStoryReactions;
      app.pendingStoryReactions = [];
    }
    exp.mode = "treasure";
    app.battle = null;
    persist();
    render(false);
    return;
  }

  if (step.type === "branch") {
    if (app.pendingStoryReactions.length) {
      app.storyReactions = app.pendingStoryReactions;
      app.pendingStoryReactions = [];
    }
    maybeShowTutorial(
      "tut_first_branch",
      "分かれ道",
      "「{{name}}、ここが分かれ道だ。採取で素材を漁るか、野営でHP・MPを10%回復するか、戦利品を持って帰還するか選べ。全滅すると未確定の戦利品の半分を失う。引き際も腕のうちだぜ」"
    );
    exp.mode = "branch";
    app.branchShownAt = performance.now();
    app.branchFocus = 0;
    exp.branchResult = null;
    app.battle = null;
    persist();
    render(false);
    return;
  }

  // Battle step
  exp.mode = "battle";
  app.showItemMenu = false;
  app.hoverAvWeight = 1.0;
  // 道中は重み付き抽選（直前の敵は除外して連続を避ける）。最終戦は候補1件で固定。
  // 迷宮は入場時に決めた複数敵（step.enemyIds）をそのまま使う。
  const enemyIds = exp.isLabyrinth && Array.isArray(step.enemyIds) && step.enemyIds.length
    ? step.enemyIds : null;
  const enemyId = enemyIds ? enemyIds[0]
    : pickStepEnemyId(step, Math.random, step.isFinal ? null : exp.lastEnemyId);
  exp.lastEnemyId = enemyId;

  if (step.isBossNode && !exp.isVirtual && !exp.isLabyrinth) {
    const preBoss = checkPendingScenarios(app.player, { type: "onBeforeBoss", targetId: enemyId }, app.data);
    enqueueScenarios(preBoss);
  }

  const enemyDef = exp.isVirtual
    ? virtualEnemyDef(app.data.byId.enemies[enemyId], exp.virtualTier)
    : exp.isLabyrinth
      ? labyrinthEnemyDef(app.data.byId.enemies[enemyId], exp.labyrinthTier)
      : app.data.byId.enemies[enemyId];
  if (!exp.isVirtual && !exp.isLabyrinth && !app.player.flags?.tut_first_battle) {
    maybeShowTutorial(
      "tut_first_battle",
      "初戦闘",
      "「{{name}}、上のタイムラインが行動順だ。スキルボタンで攻撃し、予兆を見て防御やパリィを選べ。速度1xでは敵の着弾に合わせて画面をタップ（またはSpace）するジャストパリィが使える。早押しは禁物だ。まずは一匹、解体してみな」"
    );
  } else if (!exp.isVirtual && !exp.isLabyrinth && (enemyDef?.maxArmor || 0) > 0) {
    maybeShowTutorial(
      "tut_first_armor",
      "鉄鋼装甲",
      "「そいつは鉄鋼装甲持ちだ、{{name}}。物理がカットされるから、破甲スキル・パリィ・閃光玉・魔法で装甲を削り切れ。解体中は被ダメ150%、そこを叩き込むのが解体屋の仕事だ」"
    );
  }
  app.battleModal = null;
  app.battle = createBattle(app.player, exp, enemyId, app.data,
    exp.isVirtual ? { enemyDef }
      : enemyIds ? { enemyIds, enemyDefs: enemyIds.map((id) => labyrinthEnemyDef(app.data.byId.enemies[id], exp.labyrinthTier)) }
      : {});
  if (app.pendingStoryReactions.length) {
    for (const reaction of app.pendingStoryReactions) {
      app.battle.logs.push({ text: `【${reaction.speaker}】${reaction.text}`, tone: "highlight" });
    }
    app.battle.narration = app.pendingStoryReactions
      .map((reaction) => `【${reaction.speaker}】${reaction.text}`)
      .join(" ");
    app.pendingStoryReactions = [];
  } else {
    app.battle.narration = app.battle.logs[app.battle.logs.length - 1]?.text || "戦闘開始！";
  }
  app.battle.phase = "animating"; // 敵が先手でも間を置いてステップ実行する
  app.battleAnimating = true;
  const battleSteps = exp.steps.filter((st) => st.type === "battle");
  const battleNo = battleSteps.indexOf(step) + 1;
  const isBossLike = Boolean(enemyDef?.isBoss);
  const gate = isBossLike && app.battleSpeed === 1;
  app.encounterBanner = {
    text: `${app.battle.enemies.map((e) => e.name).join("、")} 出現！`,
    gate,
  };
  const token = ++app.battleSeq;
  persist();
  render(true);
  runBattleSequence(token, 360, {
    encounter: true,
    gate,
    encounterWaitMs: app.battleSpeed === 1 ? 850 : isBossLike ? 450 : 350,
  });
}


// --- 訓練場（訓練木馬） ---
function startTraining() {
  if (!app.player || app.expedition) return;
  const session = createTrainingSession(app.player, app.data, {
    mode: app.trainingMode,
    defChoice: app.trainingDefChoice,
    hpPreset: app.trainingHpPreset,
    enemyCount: app.trainingEnemyCount,
    weakElement: app.trainingWeakElement,
  });
  app.expedition = session.expedition;
  app.battle = session.battle;
  app.tab = "hunt";
  app.showItemMenu = false;
  app.battleModal = null;
  app.hoverAvWeight = 1.0;
  if (app.trainingMode === "parry" && app.battleSpeed !== 1) {
    // ジャストパリィ練習のため自動で1xへ（保存設定は変えず、終了時に戻す）
    app.trainingPrevSpeed = app.battleSpeed;
    app.battleSpeed = 1;
    applyBattleSpeed();
  }
  app.battle.narration = app.battle.logs[app.battle.logs.length - 1]?.text || "訓練開始！";
  app.battle.phase = "animating";
  app.battleAnimating = true;
  const token = ++app.battleSeq;
  render(true);
  runBattleSequence(token, 360);
}

function endTraining() {
  if (!app.expedition?.isTraining) return;
  cancelBattleSequence();
  restoreTrainingSnapshot(app.player, app.expedition);
  app.expedition = null;
  app.battle = null;
  app.showItemMenu = false;
  app.battleModal = null;
  if (app.trainingPrevSpeed != null) {
    app.battleSpeed = app.trainingPrevSpeed;
    app.trainingPrevSpeed = null;
    applyBattleSpeed();
  }
  persist();
  render(false);
}

function resetTraining() {
  if (!app.expedition?.isTraining || app.battleAnimating) return;
  cancelBattleSequence();
  // v1.0.24 訓練詳細で変更した設定を適用する（app側→expedition側へ同期）
  app.expedition.trainingMode = app.trainingMode;
  app.expedition.trainingDefChoice = app.trainingDefChoice;
  app.expedition.trainingHpPreset = app.trainingHpPreset;
  app.expedition.trainingWeakElement = app.trainingWeakElement;
  if (app.trainingMode === "parry" && app.battleSpeed !== 1) {
    if (app.trainingPrevSpeed == null) app.trainingPrevSpeed = app.battleSpeed;
    app.battleSpeed = 1;
    applyBattleSpeed();
  }
  const fresh = resetTrainingSession(app.player, app.expedition, app.data);
  if (!fresh) return;
  app.expedition = fresh.expedition;
  app.battle = fresh.battle;
  app.showItemMenu = false;
  app.battleModal = null;
  app.battle.narration = "計測をリセットした。開幕コンボをどうぞ。";
  app.battle.phase = "animating";
  app.battleAnimating = true;
  const token = ++app.battleSeq;
  render(true);
  runBattleSequence(token, 360);
}

// v1.1.00 仮想戦闘の開始（拠点タブの記録装置から）。
function startVirtual(opts) {
  if (!app.player || app.expedition) return;
  const exp = createVirtualExpedition(app.player, app.data, opts);
  if (!exp) { app.virtualMsg = "記録装置はまだ起動しない。"; render(false); return; }
  app.virtualMsg = "";
  app.expedition = exp;
  app.tab = "hunt";
  app.showItemMenu = false;
  app.battleModal = null;
  enterCurrentExpeditionStep();
}

// v1.1.17 迷宮の開始（迷宮タブから。入場前チェックは入れない）。
function startLabyrinth(tier = app.labyrinthTier) {
  if (!app.player || app.expedition) return;
  // v1.2.01 本編クリアまでは迷宮へ入場できない。
  if (!isLabyrinthUnlocked(app.player)) {
    app.labyrinthMsg = "迷宮には鍵がかかっている。本編クリア（第10章「白紙の玉座」の主を倒す）で解放される。";
    render(false);
    return;
  }
  const exp = createLabyrinthExpedition(app.player, app.data, { tier: normalizeLabyrinthTier(tier) });
  if (!exp) { app.labyrinthMsg = "迷宮へ入場できませんでした（敵データが見つかりません）。"; render(false); return; }
  app.labyrinthMsg = "";
  app.labyrinthTier = exp.labyrinthTier;
  if ((app.player.pouch || []).length > 0) syncPouchPreset(app.player);
  app.storyReactions = [];
  app.pendingStoryReactions = [];
  app.expedition = exp;
  app.tab = "labyrinth";
  app.showItemMenu = false;
  app.battleModal = null;
  savePlayerSettings();
  persist();
  enterCurrentExpeditionStep();
}

function startExpedition(mapId, course = app.selectedCourse) {
  // B-16/B-17：まず探索を生成し、不正なマップ（定義なし・戦闘テンプレート
  // 空）なら食事・訪問記録などの副作用を残さず出撃不可として知らせる。
  // 食事処の注文（player.nextMealId）は生成時に自動適用・消費される。
  // 課金は注文時に済んでいる。
  const expedition = createExpedition(app.player, mapId, app.data, normalizeCourse(course));
  if (!expedition) {
    alert("このダンジョンには出撃できません（マップデータが見つからないか、戦闘データがありません）。注文済みの食事は消費されていません。");
    render(false);
    return;
  }
  // 出撃時のポーチ構成を一括補充の目標として記憶する（空ポーチでは上書きしない）
  if ((app.player.pouch || []).length > 0) syncPouchPreset(app.player);
  app.storyReactions = [];
  app.pendingStoryReactions = [];
  queueLeonReturnBeforeEarthCore(mapId);
  if (!app.player.visitedMaps.includes(mapId)) {
    app.player.visitedMaps.push(mapId);
    const reaction = STORY_ENTRY_REACTIONS[mapId];
    if (reaction) app.pendingStoryReactions.push(reaction);
    const pending = checkPendingScenarios(app.player, { type: "onEnterMap", targetId: mapId }, app.data);
    enqueueScenarios(pending);
  }
  app.expedition = expedition;
  persist();
  enterCurrentExpeditionStep();
}

function runBattleAction(action) {
  if (!app.battle || app.battle.phase !== "waiting_player" || app.battleAnimating) return;
  if (performance.now() < app.battleInputLockUntil) return; // 着弾直後の誤爆防止
  const token = ++app.battleSeq;
  app.battleAnimating = true;
  app.hoverAvWeight = 1.0;
  app.showItemMenu = false;
  app.battleSkillPage = 0;
  app.battleModal = null;

  const fromLogIdx = app.battle.logs.length;
  executePlayerAction(app.battle, action, app.player, app.expedition, app.data, { deferAdvance: true });

  // 無効な行動（MP不足スキル等）で手番が進まなかった場合はロックを戻す
  if (app.battle.phase === "waiting_player") {
    app.battleAnimating = false;
    render(false);
    return;
  }

  const logs = app.battle.logs.slice(fromLogIdx);
  const events = [...app.battle.vfxQueue];
  updateNarration(fromLogIdx);
  if (app.battle.phase === "victory" && app.battle.result?.pendingScenarios?.length) {
    enqueueScenarios(app.battle.result.pendingScenarios);
  }
  persist();
  render(true);
  playStepSe({ logs, events, actor: "player" });

  if (app.battle.phase === "victory" || app.battle.phase === "defeat") {
    playTerminalSe();
    app.battleAnimating = false;
    return;
  }
  // 360msの間 → 敵ターン → 420msの間 → 次手番（速度設定で短縮）
  runBattleSequence(token, 360);
}

function updateSoundToggleLabels() {
  const muteBtn = root.querySelector('[data-action="toggle-mute"]');
  if (muteBtn) muteBtn.textContent = `音:${app.sound.bgm || app.sound.se ? "入" : "切"}`;
}

function captureCreateName() {
  if (app.screen !== "create") return;
  const input = document.getElementById("create-name-input");
  if (input) app.createForm.name = input.value;
}

function handleAction(el) {
  const act = el.dataset.action;
  if (!act) return;
  // D-03：経済・進行系アクションの連打二重実行を捨てる。
  if (isDuplicateGuardedAction(act, el)) return;
  if (act !== "start-create") captureCreateName();

  if (act === "battle-growth-open") {
    app.battleGrowthOpen = true;
    app.battleGrowthSnapshot = { allocAp: { ...app.player.allocAp }, lineSp: { ...app.player.lineSp } };
    render(false);
    return;
  }
  if (act === "battle-growth-reset") {
    if (app.battleGrowthSnapshot) {
      app.player.allocAp = { ...app.battleGrowthSnapshot.allocAp };
      app.player.lineSp = { ...app.battleGrowthSnapshot.lineSp };
      persist(); render(false);
    }
    return;
  }
  if (act === "battle-growth-close") {
    app.battleGrowthOpen = false; app.lvUpPromptDone = true; app.growthSnapshot = { allocAp: { ...app.player.allocAp } }; app.battleGrowthSnapshot = null;
    if (app.battle && app.expedition) {
      const nb = computePlayerBuild(app.player, app.data, { meal: app.expedition.meal });
      const dHp = nb.stats.maxHp - app.battle.player.maxHp;
      const dMp = nb.stats.maxMp - app.battle.player.maxMp;
      app.battle.player.maxHp = nb.stats.maxHp;
      app.battle.player.maxMp = nb.stats.maxMp;
      if (dHp > 0) app.battle.player.hp = Math.min(nb.stats.maxHp, app.battle.player.hp + dHp);
      if (dMp > 0) app.battle.player.mp = Math.min(nb.stats.maxMp, app.battle.player.mp + dMp);
      syncBattleToExpedition(app.battle, app.expedition);
    }
    persist();
    render(false);
    return;
  }
  if (act === "encounter-start") {
    app.encounterGateResolve?.();
    return;
  }
  if (act === "toggle-mute") {
    const turnOn = !(app.sound.bgm || app.sound.se);
    if (!turnOn) {
      // D-29：ミュート前のBGM/SE個別設定を覚えておく。
      setPreMuteSettings(app.sound.bgm, app.sound.se);
      app.sound = setBgmEnabled(false);
      app.sound = setSeEnabled(false);
    } else {
      app.sound = setBgmEnabled(app.sound.preMuteBgm ?? true);
      app.sound = setSeEnabled(app.sound.preMuteSe ?? true);
      app.sound = setPreMuteSettings(null, null);
    }
    if (app.tab === "settings" && app.screen === "play") render(false);
    else updateSoundToggleLabels();
    playSe("click");
    return;
  }
  if (act === "toggle-bgm") {
    app.sound = setBgmEnabled(!app.sound.bgm);
    if (app.tab === "settings" && app.screen === "play") render(false);
    else updateSoundToggleLabels();
    playSe("click");
    return;
  }
  if (act === "toggle-se") {
    app.sound = setSeEnabled(!app.sound.se);
    if (app.tab === "settings" && app.screen === "play") render(false);
    else updateSoundToggleLabels();
    playSe("click");
    return;
  }
  if (act === "set-theme") {
    app.theme = el.dataset.theme === "light" ? "light" : "dark";
    persistTheme(app.theme);
    if (app.player) savePlayerSettings();
    render(false);
    return;
  }
  if (act === "set-battle-speed") {
    setBattleSpeed(el.dataset.speed);
    return;
  }
  if (act === "cycle-battle-speed") {
    setBattleSpeed((normalizeBattleSpeed(app.battleSpeed) % 3) + 1);
    return;
  }
  if (act === "toggle-just-parry") {
    app.justParryEnabled = el.dataset.enabled === "1";
    persistJustParryEnabled(app.justParryEnabled);
    if (!app.justParryEnabled) cancelJustParry();
    if (app.player) savePlayerSettings();
    render(false);
    return;
  }
  if (act === "settings-rename") {
    const input = document.getElementById("settings-rename-input");
    renamePlayer(app.player, input ? input.value : app.settingsRenameDraft ?? app.player.name);
    app.settingsRenameDraft = null;
    persist();
    render(false);
    return;
  }
  if (act === "copy-save-code") {
    // D-01：コピー時は必ず現在のプレイヤーから再生成する（古いコードを渡さない）。
    app.exportedCode = exportPlayerCode(app.player);
    const code = app.exportedCode;
    const screenAtCopy = app.screen;
    const tabAtCopy = app.tab;
    const done = (msg) => {
      app.saveCopyMsg = msg;
      // D-28：完了コールバックが遅れて画面が変わっていたら全体再描画しない
      // （戦闘演出中のVFX DOMを消さないため）。
      if (app.screen !== screenAtCopy || app.tab !== tabAtCopy || app.battle) return;
      render(false);
      const ta = document.getElementById("settings-save-code");
      if (ta && msg.includes("手で")) {
        ta.focus();
        ta.select();
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(
        () => done("セーブコードをコピーした。"),
        () => done("自動コピーできなかった。下の欄を選んで手でコピーしてほしい。")
      );
    } else {
      done("自動コピーできない環境のため、下の欄を選んで手でコピーしてほしい。");
    }
    return;
  }
  if (act === "pouch-edit") {
    // ポーチ編成はアイテムボックスタブ→ポーチ（探索の[編成へ]・道具屋の[ポーチ編成へ]共通）
    if (app.expedition) return;
    app.tab = "items";
    app.itemBoxSubTab = "pouch";
    render(false);
    return;
  }
  if (act === "set-forge-sort") { app.forgeSort = el.dataset.sort; render(false); return; }
  if (act === "set-forge-craft-sort") { app.forgeCraftSort = el.dataset.sort; render(false); return; }
  if (act === "set-equip-sort") { app.equipSort = el.dataset.sort; render(false); return; }
  if (act === "goto-equip") { app.tab = "equip"; render(); return; }
  if (act === "goto-board") {
    if (app.expedition) return;
    app.tab = "town";
    app.townSubTab = "board";
    render(false);
    return;
  }
  if (act === "goto-shop") {
    // ポーチ容量拡張の購入先（道具屋[買う]）への導線
    if (app.expedition) return;
    app.tab = "town";
    app.townSubTab = "shop";
    app.shopMode = "buy";
    render(false);
    return;
  }
  if (act === "set-equip-sub") {
    app.equipSubTab = ["gear", "sigil", "reforge"].includes(el.dataset.sub) ? el.dataset.sub : "gear";
    render(false);
    return;
  }
  if (act === "set-itembox-sub") {
    app.itemBoxSubTab = ["pouch", "materials"].includes(el.dataset.sub) ? el.dataset.sub : "pouch";
    render(false);
    return;
  }
  // --- 刻印石（v1.2第2段階） ---
  if (act === "select-sigil-slot") {
    app.sigilSelectedSlot = el.dataset.slot;
    const uid = app.player.sigilEquips?.[el.dataset.slot];
    if (uid) app.sigilSelectedUid = uid;
    render(false);
    return;
  }
  if (act === "select-sigil") {
    app.sigilSelectedUid = el.dataset.uid || null;
    render(false);
    return;
  }
  if (act === "set-sigil-kind-filter") { app.sigilKindFilter = el.dataset.filter; render(false); return; }
  if (act === "set-sigil-rarity-filter") { app.sigilRarityFilter = el.dataset.filter; render(false); return; }
  if (act === "equip-sigil") {
    const res = equipSigil(app.player, el.dataset.slot, el.dataset.uid, app.data);
    const slot = SIGIL_SLOTS.find((x) => x.id === el.dataset.slot);
    if (res.ok) {
      app.sigilSelectedSlot = el.dataset.slot;
      app.sigilSelectedUid = el.dataset.uid;
      const def = getSigilCatalog(app.data).get(res.inst.sigilId);
      app.sigilMsg = `「${def?.name || "刻印石"}」を${slot?.label || ""}枠に装備した。`;
      playSe("equip");
      persist();
    } else {
      app.sigilMsg = res.msg;
    }
    render(false);
    return;
  }
  if (act === "unequip-sigil") {
    const res = unequipSigil(app.player, el.dataset.slot);
    const slot = SIGIL_SLOTS.find((x) => x.id === el.dataset.slot);
    app.sigilMsg = res.ok ? `${slot?.label || ""}枠の刻印を外した。` : res.msg;
    if (res.ok) persist();
    render(false);
    return;
  }
  if (act === "toggle-sigil-lock") {
    const res = toggleSigilLock(app.player, el.dataset.uid);
    if (res.ok) {
      const def = getSigilCatalog(app.data).get(res.inst.sigilId);
      app.sigilMsg = `「${def?.name || "刻印石"}」を${res.inst.locked ? "ロックした（再刻印の材料にならない）" : "ロック解除した"}。`;
      persist();
    } else {
      app.sigilMsg = res.msg;
    }
    render(false);
    return;
  }
  if (act === "toggle-reforge-sigil") {
    const uid = el.dataset.uid;
    const list = Array.isArray(app.reforgeSelectedUids) ? app.reforgeSelectedUids : [];
    if (list.includes(uid)) {
      app.reforgeSelectedUids = list.filter((x) => x !== uid);
      app.sigilMsg = "";
    } else if (list.length >= 5) {
      app.sigilMsg = "再刻印の材料は5個までです。";
    } else {
      const inst = (app.player.sigils || []).find((it) => it.uid === uid);
      if (!inst || inst.identified === false || inst.locked
          || inst.sigilId === MYSTERY_SIGIL_ID || sigilEquippedSlot(app.player, uid)) {
        app.sigilMsg = "その刻印石は材料にできません（ロック中・装備中・未鑑定・謎の刻印は除きます）。";
      } else {
        app.reforgeSelectedUids = [...list, uid];
        app.sigilMsg = "";
      }
    }
    render(false);
    return;
  }
  if (act === "clear-reforge-selection") {
    app.reforgeSelectedUids = [];
    app.sigilMsg = "";
    render(false);
    return;
  }
  // 再刻印の実行（v1.2第4段階）：材料5個＋50,000Gで新しい刻印石1個。
  if (act === "execute-reforge") {
    const uids = Array.isArray(app.reforgeSelectedUids) ? app.reforgeSelectedUids : [];
    const names = uids.map((uid) => {
      const inst = (app.player.sigils || []).find((it) => it.uid === uid);
      return inst ? getSigilCatalog(app.data).get(inst.sigilId)?.name : null;
    }).filter(Boolean);
    if (!confirm(`刻印石5個（${names.join("／")}）と50,000Gを使って再刻印しますか？\n材料は戻りません。新しい石のレア帯は通常60%／実用30%／希少8%／特級2%で抽選されます。`)) return;
    const res = reforgeSigils(app.player, uids, app.data);
    if (res.ok) {
      app.reforgeSelectedUids = [];
      app.reforgeResultUid = res.inst.uid;
      app.sigilSelectedUid = res.inst.uid;
      const rarityLabel = { uncommon: "アンコモン", rare: "レア", epic: "エピック", mythic: "ミシック" }[res.def.rarity] || "";
      app.sigilMsg = `再刻印で「${res.def.name}」（${rarityLabel}・${res.def.kind === "passive" ? "パッシブ" : "アクティブ"}）が生まれた。${res.inst.locked ? "特級のため自動ロック済み。" : ""}`;
      playSe("forge");
      persist();
    } else {
      app.sigilMsg = res.msg;
    }
    render(false);
    return;
  }
  // 刻印鑑定（v1.2第4段階）：迷宮完走後の報酬確認から全部まとめて鑑定する。
  if (act === "identify-sigils") {
    const lab = app.expedition?.summary?.labyrinth;
    if (!app.expedition?.isLabyrinth || app.expedition.mode !== "summary_clear" || !lab) return;
    const res = identifySigils(app.player, lab.identifyUids || []);
    lab.identified = true;
    if (res.identified.length) playSe(res.identified.some((it) => it.rarity === "mythic") ? "levelup" : "equip");
    persist();
    render(false);
    return;
  }
  if (act === "set-explore-chapter") {
    const chapter = Number(el.dataset.chapter);
    if (Number.isInteger(chapter) && chapter >= 1 && chapter <= 10) app.exploreChapter = chapter;
    app.exploreSelectedMapId = null; // 章を変えたら展開を閉じる
    render(false);
    return;
  }
  if (act === "select-explore-map") {
    // 探索2段階UI：ダンジョン行タップで連戦数選択を展開／折りたたむ
    const mapDef = app.data.byId.maps[el.dataset.map];
    if (!mapDef || !isMapUnlocked(mapDef, app.player)) return;
    app.exploreSelectedMapId = app.exploreSelectedMapId === mapDef.id ? null : mapDef.id;
    render(false);
    return;
  }
  if (act === "meal-edit") {
    if (app.expedition) return;
    app.tab = "town";
    app.townSubTab = "diner";
    render(false);
    return;
  }
  if (act === "open-battle-modal") {
    app.battleModal = el.dataset.modal;
    render(false);
    const logEl = root.querySelector(".battle-log-modal");
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
    return;
  }
  if (act === "close-battle-modal") {
    app.battleModal = null;
    render(false);
    return;
  }

  if (act === "toggle-debug") {
    app.debugOpen = !app.debugOpen;
    render(false);
    return;
  }
  if (act === "open-rename") {
    if (!app.player || app.expedition) return;
    app.renameOpen = true;
    app.renameDraft = app.player.name;
    render(false);
    const input = document.getElementById("rename-input");
    if (input) {
      input.focus();
      input.select();
    }
    return;
  }
  if (act === "cancel-rename") {
    app.renameOpen = false;
    app.renameDraft = null;
    render(false);
    return;
  }
  if (act === "confirm-rename") {
    const input = document.getElementById("rename-input");
    renamePlayer(app.player, input ? input.value : app.renameDraft ?? app.player.name);
    app.renameOpen = false;
    app.renameDraft = null;
    app.settingsRenameDraft = null; // 設定タブ側の古い入力を持ち越さない
    persist();
    render(false);
    return;
  }
  if (act === "set-course") {
    app.selectedCourse = normalizeCourse(el.dataset.course);
    savePlayerSettings();
    render(false);
    return;
  }
  if (act === "open-help" || act === "open-help-growth") {
    app.helpOpen = true;
    app.helpSection = act === "open-help-growth" ? "growth" : null;
    render(false);
    return;
  }
  if (act === "close-help") {
    app.helpOpen = false;
    app.helpSection = null;
    render(false);
    return;
  }
  if (act === "tutorial-close") {
    if (app.tutorial && app.player) {
      app.player.flags[app.tutorial.id] = true;
      app.tutorial = null;
      persist();
    }
    render(false);
    return;
  }
  // --- Home / Select / Create ---
  if (act === "start-game") {
    app.screen = "select";
    render(false);
    return;
  }
  if (act === "back-home") {
    app.helpOpen = false;
    app.helpSection = null;
    app.screen = "home";
    render(false);
    return;
  }
  if (act === "back-title") {
    // 新規登録画面の「戻る」はセーブデータ選択画面へ
    if (app.screen === "create") {
      // D-06：一括初期化するが、貼り付け済みセーブコードだけは選択画面へ戻っても残す。
      const importDraft = app.importCodeDraft;
      resetUiState();
      app.importCodeDraft = importDraft;
      app.screen = "select";
      render(false);
      return;
    }
    // 訓練中は状態を復元して訓練終了として扱う（確認なし）
    if (app.expedition?.isTraining) {
      endTraining();
      resetUiState();
      app.player = null;
      app.screen = "home";
      render(false);
      return;
    }
    // 設定タブの「タイトルへ戻る」：探索中は未確定戦利品を失うため確認する
    const inExpedition =
      app.expedition && !["summary_clear", "summary_retreat", "summary_defeat"].includes(app.expedition.mode);
    if (
      inExpedition &&
      !confirm("探索を中断してタイトルへ戻りますか？（未確定の戦利品は失われます）")
    ) {
      return; // キャンセル時は探索をそのまま維持する
    }
    cancelBattleSequence();
    // B-05：探索中断として確定させる（採取進捗の巻き戻し＋食事代返金）。
    if (inExpedition) recoverInterruptedExpedition(app.player);
    persist(); // 現在のデータを即時保存してからホームへ（BGMはrender→syncBgmで街用へ）
    // D-06：タイトル戻りでUI状態を一括初期化し、別キャラへ持ち越さない。
    resetUiState();
    app.player = null;
    app.screen = "home";
    render(false);
    return;
  }
  if (act === "start-create") {
    // 新規登録を開くたび完全未選択から始める（前回の選択・フィルタを持ち越さない）。
    // 貼り付け済みセーブコードだけは選択画面へ戻ったときのために残す。
    const importDraft = app.importCodeDraft;
    resetUiState();
    app.importCodeDraft = importDraft;
    app.slotIdx = Number(el.dataset.slot);
    app.screen = "create";
    render(false);
    return;
  }
  if (act === "bonus-inc" || act === "bonus-dec") {
    const stat = el.dataset.stat;
    if (!STAT_KEYS.includes(stat)) return;
    const bonus = normalizeStartBonus(app.createForm.bonusStartStats, app.createForm.mainJobId);
    if (act === "bonus-inc" && calcStartBonusUsed(bonus) < 5) bonus[stat] += 1;
    if (act === "bonus-dec" && bonus[stat] > 0) bonus[stat] -= 1;
    app.createForm.bonusStartStats = bonus;
    app.createForm.bonusTouched = true;
    render(false);
    return;
  }
  if (act === "bonus-recommend") {
    if (!app.createForm.mainJobId) return;
    app.createForm.bonusStartStats = getRecommendedStartBonus(app.createForm.mainJobId);
    app.createForm.bonusTouched = false;
    render(false);
    return;
  }
  if (act === "load-slot") {
    const idx = Number(el.dataset.slot);
    const slots = loadAllSlots(app.data);
    if (!slots[idx]) return;
    cancelBattleSequence();
    // D-06：スロット切替でUI状態を一括初期化する（育成スナップショット・
    // 施設フィルタ・モーダル・図鑑検索・入力ドラフト等を持ち越さない）。
    resetUiState();
    app.slotIdx = idx;
    app.player = slots[idx];
    // B-05：探索中断ガードが残っていたら採取進捗を戻し食事代を返金する。
    const recovered = recoverInterruptedExpedition(app.player);
    if (recovered.recovered) {
      app.itemMsg = recovered.mealRefundGold > 0
        ? `探索が中断されていたため、採取の進捗を戻し食事代 ${recovered.mealRefundGold}G を返金した。`
        : "探索が中断されていたため、採取の進捗を探索開始時点へ戻した。";
      persist();
    }
    // 旧セーブ補完：最終戦撃破済みダンジョンを clearedMaps へ登録する
    if (completeClearedMapsFromDefeated(app.player).length > 0) persist();
    app.screen = "play";
    syncPlayerSettings();
    enqueueScenarios(checkPendingScenarios(app.player, { type: "onHomeReturn" }, app.data));
    render(false);
    return;
  }
  if (act === "delete-slot") {
    const idx = Number(el.dataset.slot);
    if (confirm(`記録枠 ${idx + 1} のセーブデータを削除しますか？`)) {
      const result = deleteSlot(idx, { data: app.data });
      if (!result.ok) {
        alert(result.reason === "conflict"
          ? "別のタブでこの記録が更新されています。再読み込みしてから削除してください。"
          : "削除の保存に失敗しました。");
      } else if (idx === app.slotIdx) {
        resetSaveCodeState();
      }
      render(false);
    }
    return;
  }
  if (act === "import-to-slot") {
    const idx = Number(el.dataset.slot);
    const code = document.getElementById("title-import-code")?.value || app.importCodeDraft || "";
    try {
      const imported = importPlayerCode(code, app.data);
      const existing = loadAllSlots(app.data)[idx];
      if (
        existing &&
        !confirm(
          `記録枠 ${idx + 1} には「${existing.name}」（Lv.${existing.lv}）の記録があります。\nセーブコードの内容で上書きしますか？元の記録は戻せません。`
        )
      ) {
        return;
      }
      completeClearedMapsFromDefeated(imported);
      const result = saveSlot(idx, imported, { data: app.data });
      if (!result.ok) {
        alert(result.reason === "conflict"
          ? "別のタブでこの記録が更新されています。再読み込みしてから復元してください。"
          : "復元データの保存に失敗しました（容量超過等）。");
        render(false);
        return;
      }
      resetSaveCodeState();
      app.importCodeDraft = ""; // 復元済みコードは欄に残さない
      alert(`記録枠 ${idx + 1} に復元しました。`);
      render(false);
    } catch (err) {
      alert(`復元エラー: ${err.message}`);
    }
    return;
  }
  if (act === "pick-main-job") {
    app.createForm.mainJobId = el.dataset.id;
    render(false);
    return;
  }
  if (act === "set-sub-filter") { app.subFilter = el.dataset.filter; render(false); return; }
  if (act === "toggle-sub-line") {
    const id = el.dataset.id;
    const list = app.createForm.subLineIds;
    if (list.includes(id)) {
      app.createForm.subLineIds = list.filter((x) => x !== id);
    } else if (list.length < 2) {
      app.createForm.subLineIds = [...list, id];
    } else {
      app.createForm.subLineIds = [list[1], id];
    }
    render(false);
    return;
  }
  if (act === "confirm-create") {
    const nameInput = document.getElementById("create-name-input");
    if (nameInput) app.createForm.name = nameInput.value;
    if (!app.createForm.mainJobId || app.createForm.subLineIds.length !== 2) return;
    // 未振り分はおすすめ配分で自動補完してから開始する（5ptを無駄にしない）
    app.createForm.bonusStartStats = normalizeStartBonus(
      app.createForm.bonusStartStats,
      app.createForm.mainJobId,
      { fillToFull: true }
    );
    app.player = createNewPlayer(app.createForm, app.data);
    // D-06：新規作成でもUI状態を一括初期化してから始める。
    resetUiState();
    syncPlayerSettings();
    persist();
    app.screen = "play";
    enqueueScenarios(checkPendingScenarios(app.player, { type: "onStart" }, app.data));
    render(false);
    return;
  }

  // --- Scenario Overlay ---
  if (act === "scenario-next") {
    if (!app.activeScenario) return;
    if (app.scenarioLineIdx + 1 < app.activeScenario.lines.length) {
      app.scenarioLineIdx += 1;
    } else {
      markScenarioRead(app.player, app.activeScenario.id);
      persist();
      openNextScenario();
      if (!app.activeScenario) enqueueScenarios(checkPendingScenarios(app.player, { type: "onHomeReturn" }, app.data));
    }
    render(false);
    return;
  }
  if (act === "scenario-skip") {
    if (!app.activeScenario) return;
    markScenarioRead(app.player, app.activeScenario.id);
    persist();
    openNextScenario();
    render(false);
    return;
  }

  // --- Main Navigation ---
  if (act === "switch-tab") {
    // 探索中は探索／設定のみ（設定からタイトルへ戻る確認へ到達できるように）
    if (app.expedition && el.dataset.tab !== (app.expedition.isLabyrinth ? "labyrinth" : "hunt") && el.dataset.tab !== "settings") return;
    if (app.tab === "growth" && el.dataset.tab !== "growth" && app.growthSnapshot &&
        Object.keys(app.player.allocAp).some((k) => (app.player.allocAp[k] || 0) !== (app.growthSnapshot.allocAp[k] || 0))) {
      if (!confirm("未確定の割り振りがあります。仮振りを破棄して移動しますか？")) return;
      app.player.allocAp = { ...app.growthSnapshot.allocAp };
      persist();
    }
    if (el.dataset.tab !== "hunt" && el.dataset.tab !== "labyrinth") cancelJustParry(); // 予兆中に画面を離れたら見送り
    const tabAlias = { build: "equip", skills: "growth" };
    const prevTab = app.tab;
    app.tab = tabAlias[el.dataset.tab] || el.dataset.tab;
    if (app.tab === "base" && prevTab !== "base") {
      // v1.1.13：拠点タブへ入るたび図鑑は入口だけに戻し、全件描画を避ける。
      app.codexCategory = null;
      app.codexQuery = "";
    }
    if (app.tab === "town" && app.townSubTab === "forge") {
      app.baldoQuote = BALDO_QUOTES.enter;
      // D-22：他タブから街（鍛冶屋）へ戻ったときも未選択から始める。
      // 施設切替・鍛造/強化切替・フィルタ切替と同じ入口初期化に揃える。
      if (prevTab !== "town") {
        app.forgeSelectedId = null;
        app.forgeEnhanceUid = null;
      }
    }
    render(false);
    return;
  }

  // --- Expedition & Battle ---
  if (act === "set-training-mode") {
    if (app.expedition && !app.expedition.isTraining) return;
    app.trainingMode = el.dataset.mode;
    render(false);
    return;
  }
  if (act === "set-training-def") {
    if (app.expedition && !app.expedition.isTraining) return;
    app.trainingDefChoice = el.dataset.def;
    render(false);
    return;
  }
  if (act === "set-training-hp") {
    if (app.expedition && !app.expedition.isTraining) return;
    app.trainingHpPreset = Number(el.dataset.hp);
    render(false);
    return;
  }
  if (act === "set-training-count") {
    if (app.expedition && !app.expedition.isTraining) return;
    app.trainingEnemyCount = Math.max(1, Math.min(3, Number(el.dataset.count) || 1));
    render(false);
    return;
  }
  if (act === "set-training-weak") {
    if (app.expedition && !app.expedition.isTraining) return;
    app.trainingWeakElement = normalizeTrainingWeakElement(el.dataset.element || null);
    render(false);
    return;
  }
  if (act === "start-training") {
    startTraining();
    return;
  }
  if (act === "training-reset") {
    resetTraining();
    return;
  }
  if (act === "open-training-detail") {
    app.trainingDetailOpen = true;
    render(false);
    return;
  }
  if (act === "close-training-detail") {
    app.trainingDetailOpen = false;
    render(false);
    return;
  }
  if (act === "training-detail-apply") {
    app.trainingDetailOpen = false;
    resetTraining();
    return;
  }
  if (act === "training-end") {
    endTraining();
    return;
  }
  if (act === "set-training-pattern") {
    if (!app.expedition?.isTraining || !app.battle) return;
    app.expedition.trainingPattern = el.dataset.pattern;
    app.battle.trainingPattern = el.dataset.pattern;
    render(false);
    return;
  }
  if (act === "start-expedition") {
    const mapDef = app.data.byId.maps[el.dataset.map];
    if (!mapDef || !isMapUnlocked(mapDef, app.player)) return;
    // 食事の代金は食事処での注文時に支払い済み。出発時は課金しない。
    startExpedition(el.dataset.map, app.selectedCourse);
    return;
  }
  if (act === "set-labyrinth-tier") {
    if (app.expedition) return;
    app.labyrinthTier = normalizeLabyrinthTier(el.dataset.tier);
    app.labyrinthMsg = "";
    savePlayerSettings();
    render(false);
    return;
  }
  if (act === "start-labyrinth") {
    startLabyrinth(el.dataset.tier || app.labyrinthTier);
    return;
  }
  if (act === "open-treasure") {
    if (!app.expedition || app.expedition.mode !== "treasure") return;
    const reward = openTreasureStep(app.expedition, app.data);
    if (!reward) return;
    persist();
    render(false);
    playSe("treasure");
    return;
  }
  if (act === "branch-scavenge") {
    if (!app.expedition || performance.now() - (app.branchShownAt || 0) < 280) return;
    executeBranchScavenge(app.expedition, app.player, app.data);
    persist();
    render(false);
    return;
  }
  if (act === "branch-camp") {
    if (!app.expedition || performance.now() - (app.branchShownAt || 0) < 280) return;
    executeBranchCamp(app.expedition, app.player, app.data);
    persist();
    render(false);
    playSe("heal");
    return;
  }
  if (act === "exp-next-step") { app.lvUpPromptDone = false;
    if (!app.expedition || app.expedition.isTraining || app.battleAnimating) return;
    app.battleModal = null;
    app.expedition.stepIdx += 1;
    enterCurrentExpeditionStep();
    return;
  }
  if (act === "exp-retreat-confirm") {
    if (confirm(app.expedition?.isVirtual ? "記録を中断しますか？（報酬は確定し、消費は戻ります）" : app.expedition?.isLabyrinth ? "途中帰還しますか？（戦利品は確定しますが、未鑑定のルーン石は持ち帰れません）" : "撤退しますか？（戦利品を持ち帰る）")) handleAction({ dataset: { action: "exp-retreat-safe" } });
    return;
  }
  if (act === "exp-retreat-safe") {
    if (app.expedition?.isTraining) return endTraining();
    if (!app.expedition || app.battleAnimating) return;
    cancelBattleSequence();
    if (app.battle) {
      app.battle.player.buffs = app.battle.player.buffs.filter((b) => !b.permanent); // 暴竜化は撤退で解除
      syncBattleToExpedition(app.battle, app.expedition);
    }
    finalizeCurrentExpedition("summary_retreat");
    queueReturnStoryReactions(app.expedition, "summary_retreat");
    app.battle = null;
    checkFirstReturnTutorial();
    persist();
    render(false);
    return;
  }
  if (act === "exp-confirm-defeat") {
    if (!app.expedition || app.battleAnimating) return;
    cancelBattleSequence();
    finalizeCurrentExpedition("summary_defeat");
    queueReturnStoryReactions(app.expedition, "summary_defeat");
    app.battle = null;
    checkFirstReturnTutorial();
    persist();
    render(false);
    return;
  }
  if (act === "exp-redeploy") {
    if (!app.expedition) return;
    // 鑑定が終わるまで次へ進めない（拠点鑑定なし）。
    if (app.expedition?.summary?.labyrinth?.identifyUids?.length
        && !app.expedition.summary.labyrinth.identified) return;

    const prev = app.expedition;
    cancelBattleSequence();
    app.expedition = null;
    app.battle = null;
    app.showItemMenu = false;
    if (prev.isVirtual) {
      startVirtual(prev.virtualMode === "rush"
        ? { mode: "rush" }
        : { mode: "single", enemyId: prev.steps[0]?.encounters?.[0]?.enemyId, tier: prev.virtualTier });
    } else if (prev.isLabyrinth) {
      startLabyrinth(prev.labyrinthTier);
    } else {
      startExpedition(prev.mapId, prev.course);
    }
    return;
  }
  if (act === "virtual-start-single" || act === "virtual-start-rush") {
    if (act === "virtual-start-rush") startVirtual({ mode: "rush" });
    else {
      const sel = document.getElementById("virtual-boss-select");
      startVirtual({ mode: "single", enemyId: sel?.value, tier: el.dataset.tier || "normal" });
    }
    return;
  }
  if (act === "exp-close" || act === "exp-close-to-forge") {
    // 鑑定が終わるまで次へ進めない（拠点鑑定なし）。
    if (app.expedition?.summary?.labyrinth?.identifyUids?.length
        && !app.expedition.summary.labyrinth.identified) return;
    const wasVirtual = Boolean(app.expedition?.isVirtual);
    const wasLabyrinth = Boolean(app.expedition?.isLabyrinth);
    cancelBattleSequence();
    app.expedition = null;
    app.battle = null;
    app.showItemMenu = false;
    app.storyReactions = [];
    app.pendingStoryReactions = [];
    if (wasVirtual && act === "exp-close") {
      app.tab = "base";
      app.codexCategory = null;
      app.codexQuery = "";
    }
    if (wasLabyrinth && act === "exp-close") {
      app.tab = "labyrinth";
    }
    if (act === "exp-close-to-forge") {
      app.tab = "town";
      app.townSubTab = "forge";
      app.baldoQuote = BALDO_QUOTES.enter;
      // D-22：探索結果から鍛冶屋へ入る場合も未選択から始める。
      app.forgeSelectedId = null;
      app.forgeEnhanceUid = null;
    }
    render(false);
    return;
  }

  if (act === "battle-target") {
    if (!app.battle || app.battleAnimating || app.battle.phase !== "waiting_player") return;
    const idx = Number(el.dataset.index);
    const e = app.battle.enemies?.[idx];
    if (e && e.hp > 0) { app.battle.targetIndex = idx; render(false); }
    return;
  }
  if (act === "battle-basic") return runBattleAction({ type: "basic" });
  if (act === "battle-guard") return runBattleAction({ type: "guard" });
  if (act === "set-sonic-element") { app.sonicElement = el.dataset.element || "fire"; render(false); return; }
  if (act === "set-chant-turns") { app.chantTurns = Number(el.dataset.turns) || 2; render(false); return; }
  if (act === "battle-chant-continue") return runBattleAction({ type: "chant_continue" });
  if (act === "battle-skill" && el.dataset.id === "sk_ms_sword_seal") {
    if (!app.battle || app.battleAnimating) return;
    const res = applySwordSeal(app.battle, app.sonicElement || "fire", app.player, app.data);
    if (!res.ok) app.battle.logs.push({ text: res.reason, tone: "warn" });
    render(false); return;
  }
  if (act === "battle-skill") return runBattleAction({ type: "skill", skillId: el.dataset.id, element: app.sonicElement || "fire", chantTurns: app.chantTurns || 2, flaskCount: el.dataset.flask ? Number(el.dataset.flask) : undefined });
  if (act === "battle-airborne") return runBattleAction({ type: "airborne", choice: el.dataset.choice });
  if (act === "battle-amplify-item") {
    app.showItemMenu = false;
    return runBattleAction({ type: "skill", skillId: "sk_al_amplify", pouchIndex: Number(el.dataset.index) });
  }
  if (act === "battle-pouch-select") {
    app.battlePouchSelectedId = el.dataset.id || null;
    render(false);
    return;
  }
  if (act === "battle-pouch-item") {
    app.showItemMenu = false;
    return runBattleAction({ type: "pouch_item", pouchIndex: Number(el.dataset.index) });
  }
  if (act === "toggle-item-menu") {
    if (app.battleAnimating) return;
    app.showItemMenu = !app.showItemMenu;
    render(false);
    return;
  }
  if (act === "battle-skill-page") {
    // v1.0.34：スキル6枠ページの前後送り（ボタン／←→／ホイール共通）。
    if (!app.battle || app.battleAnimating || app.showItemMenu) return;
    const build = computePlayerBuild(app.player, app.data, { meal: app.expedition?.meal });
    const pageCount = Math.max(1, Math.ceil(battleSkillEntries(build, app.data).length / 6));
    if (pageCount <= 1) return;
    const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
    app.battleSkillPage = (((app.battleSkillPage || 0) + dir) % pageCount + pageCount) % pageCount;
    render(false);
    return;
  }
  // --- Town (鍛冶屋 / 道具屋 / 掲示板 / 食事処 / 訓練場) ---
  if (act === "set-town-sub") {
    if (el.dataset.sub === "diner" && app.townSubTab !== "diner") app.milkaQuote = null;
    app.townSubTab = el.dataset.sub;
    if (app.townSubTab === "forge") { app.baldoQuote = BALDO_QUOTES.enter; app.forgeSelectedId = null; app.forgeEnhanceUid = null; }
    render(false);
    return;
  }
  if (act === "set-forge-mode") {
    app.forgeMode = el.dataset.mode === "enhance" ? "enhance" : "craft";
    app.forgeSelectedId = null;
    app.forgeEnhanceUid = null;
    render(false);
    return;
  }
  if (act === "select-enhance-item") {
    app.forgeEnhanceUid = el.dataset.uid;
    render(false);
    return;
  }
  if (act === "enhance-equip") {
    const res = enhanceEquipment(app.player, el.dataset.uid, app.data);
    if (!res.ok) {
      alert(res.msg);
      return;
    }
    const inst = app.player.inventory.find((x) => x.uid === el.dataset.uid);
    const base = app.data.byId.equipments[inst?.baseId];
    app.baldoQuote = BALDO_QUOTES.enhanced(`${base?.name || "装備"} +${res.enhanceLv}`);
    persist();
    render(false);
    triggerForgeStrikeAnimation();
    playSe("forge");
    return;
  }
  if (act === "buy-blueprint") {
    const res = buyBlueprint(app.player);
    if (!res.ok) alert(res.msg);
    persist();
    render(false);
    return;
  }
  if (act === "buy-pouch-expansion") {
    // 10,000G以上（30枠以降）は誤タップ防止の確認を挟む。
    const cap = getPouchCapacity(app.player);
    const cost = getPouchUpgradeCost(cap);
    if (pouchExpansionNeedsConfirm(cost)
      && !confirm(`ポーチ容量を ${cap}枠 → ${cap + 1}枠 に拡張しますか？（${cost.toLocaleString("ja-JP")}G）`)) {
      clearGuardedAction(act, el);
      return;
    }
    const res = buyPouchExpansion(app.player);
    if (!res.ok) {
      app.itemMsg = res.msg;
    } else {
      app.itemMsg = `ポーチ容量を ${res.capacity}枠 に拡張しました！（現在 ${res.capacity}/50枠）`;
      playSe("buy");
    }
    persist();
    render(false);
    return;
  }
  if (act === "sell-delivery") {
    // D-24：「すべて」売却の誤タップ対策。大量（10個以上）を一度に売るときだけ確認する。
    const qty = Number(el.dataset.qty);
    if (qty >= 10) {
      const item = app.data.byId.materials[el.dataset.id];
      if (!confirm(`${item?.name || el.dataset.id} ×${qty} をまとめて売却しますか？（買い戻しはできません）`)) {
        clearGuardedAction(act, el);
        return;
      }
    }
    const res = sellDeliveryItem(app.player, el.dataset.id, qty, app.data);
    if (!res.ok) alert(res.msg);
    else {
      const item = app.data.byId.materials[el.dataset.id];
      app.itemMsg = `${item?.name || el.dataset.id} ×${res.qty} を売却（+${res.gold}G）`;
    }
    persist();
    render(false);
    return;
  }
  if (act === "sell-valuables-all") {
    const res = sellAllValuables(app.player, app.data);
    app.itemMsg = res.ok ? `換金品 ×${res.qty} をまとめて売却（+${res.gold}G）` : res.msg;
    persist();
    render(false);
    return;
  }
  if (act === "meal-order") {
    if (app.expedition) return;
    const res = orderMeal(app.player, el.dataset.meal);
    if (!res.ok) alert(res.msg);
    else { playSe("meal"); app.milkaQuote = res.changed ? MILKA_QUOTES.changed : MILKA_QUOTES.ordered; }
    persist();
    render(false);
    return;
  }
  if (act === "meal-cancel") {
    if (app.expedition) return;
    const res = cancelMealOrder(app.player);
    if (!res.ok) alert(res.msg);
    else app.milkaQuote = MILKA_QUOTES.cancelled;
    persist();
    render(false);
    return;
  }
  if (act === "set-forge-weapon-type") {
    app.forgeWeaponTypeFilter = el.dataset.weaponType || "all";
    app.forgeSelectedId = null;
    app.forgeEnhanceUid = null;
    render(false);
    return;
  }
  if (act === "toggle-forge-filter") {
    app.forgeOnlyCraftable = !app.forgeOnlyCraftable;
    app.forgeSelectedId = null;
    render(false);
    return;
  }
  if (act === "select-forge-recipe") {
    const eq = app.data.byId.equipments[el.dataset.id];
    if (!eq) return;
    app.forgeSelectedId = eq.id;
    const ready =
      app.player.gold >= eq.recipe.gold &&
      eq.recipe.materials.every((m) => (app.player.materials[m.itemId] || 0) >= m.qty);
    app.baldoQuote = ready ? BALDO_QUOTES.selectReady(eq.name) : BALDO_QUOTES.selectMissing(eq.name);
    render(false);
    return;
  }
  if (act === "craft-equip" || act === "craft-equip-and-wear") {
    const eq = app.data.byId.equipments[el.dataset.id];
    if (!eq) return;
    if ((eq.tier || 0) >= 2 && !isBlueprintUnlocked(app.player)) return;
    if ((app.player.inventory || []).some((it) => it.baseId === eq.id)) return; // 所持済み装備は再作成不可
    if (app.player.gold < eq.recipe.gold) return;
    for (const m of eq.recipe.materials) {
      if ((app.player.materials[m.itemId] || 0) < m.qty) return;
    }
    app.player.gold -= eq.recipe.gold;
    for (const m of eq.recipe.materials) app.player.materials[m.itemId] -= m.qty;
    const inst = createEquipmentInstance(eq, { source: "craft" });
    app.player.inventory.push(inst);
    if (act === "craft-equip-and-wear") {
      app.player.equips[eq.slot] = inst.uid;
    }
    app.baldoQuote = BALDO_QUOTES.forged(eq.name);
    persist();
    render(false);
    triggerForgeStrikeAnimation();
    playSe("forge");
    return;
  }
  if (act === "quest-accept") {
    const res = acceptQuest(app.player, el.dataset.id, app.data);
    if (!res.ok) alert(res.msg);
    persist();
    render(false);
    return;
  }
  if (act === "quest-abandon") {
    // D-24：依頼破棄は進捗が消えるため確認する。達成済み（報酬受取可能）の
    // 場合は報酬も失うことを明示する（報酬受取ボタンの隣にある誤タップ対策）。
    const quest = app.data.byId.quests[el.dataset.id];
    const st = quest ? getQuestProgress(app.player, quest) : null;
    const msg = st?.ready
      ? `「${quest.title}」は達成済みです。破棄すると報酬も受け取れなくなります。破棄しますか？`
      : `依頼「${quest?.title || el.dataset.id}」を破棄しますか？（進捗 ${st?.current ?? 0}/${st?.required ?? "?"} は消えます）`;
    if (!confirm(msg)) { clearGuardedAction(act, el); return; }
    abandonQuest(app.player, el.dataset.id);
    persist();
    render(false);
    return;
  }
  if (act === "quest-claim-all") {
    let claimed = 0, gold = 0;
    for (const q of app.data.quests) {
      const res = claimQuestReward(app.player, q.id, app.data);
      if (res.ok) {
        claimed += 1; gold += res.gold || 0;
        for (const fl of res.newFlags) enqueueScenarios(checkPendingScenarios(app.player, { type: "onFlag", targetId: fl }, app.data));
      }
    }
    if (claimed) { playSe("buy"); alert(`${claimed}件を一括報告しました（+${gold}G）`); }
    persist();
    render(false);
    return;
  }
  if (act === "quest-claim") {
    const res = claimQuestReward(app.player, el.dataset.id, app.data);
    if (res.ok) {
      for (const fl of res.newFlags) {
        enqueueScenarios(checkPendingScenarios(app.player, { type: "onFlag", targetId: fl }, app.data));
      }
      persist();
      render(false);
    }
    return;
  }
  // --- ポーチ＆ボックス / 道具屋 ---
  if (act === "set-pouch-box-filter") {
    app.pouchBoxFilter = el.dataset.filter || "all";
    render(false);
    return;
  }
  if (act === "set-material-filter") {
    app.materialFilter = el.dataset.filter || "all";
    render(false);
    return;
  }
  if (act === "set-shop-mode") {
    app.shopMode = el.dataset.mode === "sell" ? "sell" : "buy";
    app.itemMsg = "";
    render(false);
    return;
  }
  if (act === "set-shop-buy-filter") {
    app.shopBuyFilter = el.dataset.filter || "all";
    render(false);
    return;
  }
  if (act === "set-board-filter") {
    app.boardFilter = el.dataset.filter || "all";
    render(false);
    return;
  }
  if (act === "set-diner-filter") {
    app.dinerFilter = el.dataset.filter || "all";
    render(false);
    return;
  }
  if (act === "pouch-select") {
    app.pouchSelectedId = el.dataset.id || null;
    render(false);
    return;
  }
  if (act === "set-pouch-prep-filter") {
    app.pouchPrepFilter = ["all", "heal", "support", "hinder"].includes(el.dataset.filter)
      ? el.dataset.filter : "all";
    render(false);
    return;
  }
  if (act === "pouch-prep-select") {
    app.pouchPrepSelectedId = el.dataset.id || null;
    // 選択で分類タブを勝手に切り替えない（「すべて」表示を維持する）
    render(false);
    return;
  }
  if (act === "set-forge-kind") {
    app.forgeKind = el.dataset.kind === "armor" ? "armor" : "weapon";
    app.forgeSelectedId = null;
    app.forgeEnhanceUid = null;
    render(false);
    return;
  }
  if (act === "set-forge-armor-slot") {
    app.forgeArmorSlotFilter = el.dataset.slot || "head";
    app.forgeSelectedId = null;
    app.forgeEnhanceUid = null;
    render(false);
    return;
  }
  if (act === "set-codex-category") {
    const categories = ["enemies", "consumables", "equipments", "offhand", "materials"];
    app.codexCategory = categories.includes(el.dataset.category) ? el.dataset.category : null;
    render(false);
    return;
  }
  if (act === "set-shop-sell-filter") {
    app.shopSellFilter = el.dataset.filter;
    render(false);
    return;
  }
  if (act === "buy-item") {
    // 購入品は常にボックスへ格納（合計所持数だけ増える）
    const res = buyConsumable(app.player, el.dataset.id, Number(el.dataset.qty), app.data);
    if (!res.ok) {
      app.itemMsg = res.msg;
    } else {
      app.itemMsg = `${res.item.name} ×${res.qty} を購入（ボックスへ格納）`;
      playSe("buy");
    }
    persist();
    render(false);
    return;
  }
  if (act === "sell-consumable") {
    // D-24：「すべて」売却の誤タップ対策。大量（10個以上）を一度に売るときだけ確認する。
    const qty = Number(el.dataset.qty);
    if (qty >= 10) {
      const item = app.data.byId.consumables[el.dataset.id];
      if (!confirm(`${item?.name || el.dataset.id} ×${qty} をまとめて売却しますか？（買い戻しはできません）`)) {
        clearGuardedAction(act, el);
        return;
      }
    }
    const res = sellConsumable(app.player, el.dataset.id, qty, app.data);
    app.itemMsg = res.ok ? `${res.item.name} ×${res.qty} を売却（+${res.gold}G）` : res.msg;
    // D-25：所持0になった品の選択状態を残さない。
    if (app.pouchSelectedId && (app.player.consumables[app.pouchSelectedId] || 0) <= 0) {
      app.pouchSelectedId = null;
    }
    persist();
    render(false);
    return;
  }
  if (act === "pouch-move-in") {
    const moved = moveToPouch(app.player, el.dataset.id, Number(el.dataset.qty));
    if (moved > 0) {
      syncPouchPreset(app.player); // 手動編成＝目標構成の更新
      const item = app.data.byId.consumables[el.dataset.id];
      app.itemMsg = `${item?.name || el.dataset.id} ×${moved} をポーチへ積んだ`;
    }
    persist();
    render(false);
    return;
  }
  if (act === "pouch-move-out") {
    const moved = moveFromPouch(app.player, el.dataset.id, Number(el.dataset.qty));
    if (moved > 0) {
      syncPouchPreset(app.player); // 手動編成＝目標構成の更新
      const item = app.data.byId.consumables[el.dataset.id];
      app.itemMsg = `${item?.name || el.dataset.id} ×${moved} をボックスへ戻した`;
    }
    persist();
    render(false);
    return;
  }
  if (act === "pouch-clear") {
    // 全戻しでは目標構成を更新しない（直後の一括補充で元の構成へ復帰できる）
    clearPouch(app.player);
    app.pouchSelectedId = null; // D-25：全戻し後は選択状態を片付ける
    app.itemMsg = "ポーチの中身をすべてボックスへ戻した（[一括補充]で元の構成に戻せる）";
    persist();
    render(false);
    return;
  }
  if (act === "pouch-restock") {
    const res = restockPouchFromPreset(app.player);
    const shortName = (id) => app.data.byId.consumables[id]?.shortName || app.data.byId.consumables[id]?.name || id;
    if (res.noTarget) {
      app.itemMsg = "補充対象がありません";
    } else if (res.alreadyFull) {
      app.itemMsg = "ポーチはすでに目標構成どおりです";
    } else {
      const addedText = Object.entries(res.added).map(([id, n]) => `${shortName(id)}+${n}`).join(" / ");
      const shortageText = res.shortages.length
        ? `※${res.shortages.map(shortName).join("・")}はボックス在庫不足`
        : "";
      app.itemMsg = addedText
        ? `一括補充完了（${addedText}）${shortageText}`
        : `一括補充できませんでした${shortageText}`;
      if (addedText) playSe("equip");
    }
    persist();
    render(false);
    return;
  }

  // --- 装備（全身5枠）／育成（直接振り） ---
  if (act === "open-equip-slot") {
    // スロット選択で横の一覧をその部位へ切り替える（モーダルは開かない）
    app.equipSelectedSlot = el.dataset.slot;
    app.equipSelectedUid = app.player.equips[el.dataset.slot] || null;
    app.equipWeaponTypeFilter = "all";
    render(false);
    return;
  }
  if (act === "select-equip-candidate") {
    // グリッドのタップ／クリックで詳細欄へ出す。装備は詳細欄のボタンで確定する。
    app.equipSelectedSlot = el.dataset.slot || app.equipSelectedSlot;
    app.equipSelectedUid = el.dataset.uid || null;
    render(false);
    return;
  }
  if (act === "set-equip-weapon-type") {
    app.equipWeaponTypeFilter = el.dataset.weaponType || "all";
    render(false);
    return;
  }
  if (act === "growth-confirm") { app.growthSnapshot = { allocAp: { ...app.player.allocAp } }; persist(); render(false); return; }
  if (act === "ap-direct") {
    if (!app.growthSnapshot) app.growthSnapshot = { allocAp: { ...app.player.allocAp } };
    if (Number(el.dataset.amt) < 0 && (app.player.allocAp[el.dataset.stat] || 0) + Number(el.dataset.amt) < (app.growthSnapshot.allocAp[el.dataset.stat] || 0)) return;
    if (app.battleGrowthOpen && Number(el.dataset.amt) < 0 &&
        (app.player.allocAp[el.dataset.stat] || 0) + Number(el.dataset.amt) < (app.battleGrowthSnapshot?.allocAp?.[el.dataset.stat] || 0)) return;
    const applied = allocateAp(app.player, el.dataset.stat, Number(el.dataset.amt));
    if (applied !== 0) {
      persist();
      render(false);
    }
    return;
  }
  if (act === "ap-reset") {
    if (app.battleGrowthOpen) return;
    if (app.player.gold < 10000) { alert("所持G不足（10,000G必要）"); return; }
    if (!confirm(`10,000G を消費して、確定済みの能力振り分け（AP）とスキル習得（SP）をリセットしますか？（所持G: ${app.player.gold} → ${app.player.gold-10000}）`)) return;
    app.player.gold -= 10000;
    app.player.allocAp = Object.fromEntries(STAT_KEYS.map((k) => [k, 0])); app.player.lineSp = {}; app.growthSnapshot = null;
    persist();
    render(false);
    return;
  }
  if (act === "preset-preview") {
    const idx = Number(el.dataset.index);
    app.presetPreviewIndex = app.presetPreviewIndex === idx ? null : idx;
    render(false);
    return;
  }
  if (act === "preset-save" || act === "preset-apply" || act === "preset-rename" || act === "preset-clear") {
    const idx = Number(el.dataset.index);
    const slotLabels = { weapon: "武器", offhand: "オフハンド", head: "頭", body: "胴", legs: "脚", accessory: "装飾" };
    // D-24：保存済みマイセットの上書き・消去は確認する（未保存枠への保存は確認なし）。
    const existingPreset = normalizeEquipPresets(app.player.equipPresets)[idx];
    if (act === "preset-save" && existingPreset?.saved &&
        !confirm(`マイセット${idx + 1}「${existingPreset.name}」は保存済みです。現在の装備と刻印で上書きしますか？`)) {
      clearGuardedAction(act, el);
      return;
    }
    if (act === "preset-clear" && existingPreset?.saved &&
        !confirm(`マイセット${idx + 1}「${existingPreset.name}」を消去しますか？`)) {
      clearGuardedAction(act, el);
      return;
    }
    if (act === "preset-save") {
      const res = saveEquipPreset(app.player, idx);
      app.presetMsg = res.ok ? `「${res.preset.name}」に現在の装備を保存した。` : res.msg;
    } else if (act === "preset-apply") {
      const res = applyEquipPreset(app.player, idx);
      if (!res.ok) {
        app.presetMsg = res.msg;
      } else {
        const sigilSlotLabels = Object.fromEntries(SIGIL_SLOTS.map((x) => [x.id, `刻印${x.label}`]));
        const skippedLabels = [
          ...res.skipped.map((s) => slotLabels[s]),
          ...(res.skippedSigils || []).map((s) => sigilSlotLabels[s]),
        ];
        app.presetMsg =
          skippedLabels.length > 0
            ? `「${res.preset.name}」を装着した。所持なし・未解放のため ${skippedLabels.join("・")} は現在のまま。`
            : `「${res.preset.name}」を装着した。`;
        playSe("equip");
      }
    } else if (act === "preset-rename") {
      const input = document.getElementById(`preset-name-${idx}`);
      const res = renameEquipPreset(app.player, idx, input ? input.value : app.presetNameDrafts[idx] ?? "");
      if (res.ok) delete app.presetNameDrafts[idx];
      app.presetMsg = res.ok ? `名前を「${res.preset.name}」に変更した。` : res.msg;
    } else {
      const res = clearEquipPreset(app.player, idx);
      if (res.ok) delete app.presetNameDrafts[idx];
      app.presetMsg = res.ok ? `マイセット${idx + 1}を消去した。` : res.msg;
    }
    persist();
    render(false);
    return;
  }
  if (act === "equip-item") {
    const inst = app.player.inventory.find((x) => x.uid === el.dataset.uid);
    if (!inst) return;
    const slot = el.dataset.slot || (inst.slot === "armor" ? "body" : inst.slot);
    // 同じ装備を武器とオフハンドへ二重装着しない
    for (const k of Object.keys(app.player.equips)) if (k !== slot && app.player.equips[k] === inst.uid) app.player.equips[k] = null;
    app.player.equips[slot] = inst.uid;
    app.equipSelectedSlot = slot;
    app.equipSelectedUid = inst.uid;
    playSe("equip");
    persist();
    render(false);
    return;
  }
  if (act === "unequip-slot") {
    app.player.equips[el.dataset.slot] = null;
    app.equipSelectedSlot = el.dataset.slot;
    app.equipSelectedUid = null;
    persist();
    render(false);
    return;
  }
  if (act === "toggle-lock-item") {
    const inst = app.player.inventory.find((x) => x.uid === el.dataset.uid);
    if (!inst) return;
    inst.locked = !inst.locked;
    persist();
    render(false);
    return;
  }
  if (act === "sell-equip") {
    let res = sellEquipment(app.player, el.dataset.uid, app.data);
    if (res.needsConfirm) {
      const label = `${res.base?.name || res.inst.name}${res.enhanceLv > 0 ? ` +${res.enhanceLv}` : ""}`;
      if (!confirm(`「${label}」は${res.enhanceLv >= 1 ? "強化済み" : "高Tier"}装備です。売却額は ${res.sellPrice}G で、強化に使ったゴールド・素材は売却額に反映されません。本当に売却しますか？`)) {
        clearGuardedAction(act, el);
        return;
      }
      res = sellEquipment(app.player, el.dataset.uid, app.data, { confirmed: true });
    }
    if (res.ok) {
      app.itemMsg = `${res.base?.name || res.inst.name} を売却（+${res.gold}G）`;
    } else if (res.msg) {
      app.itemMsg = res.msg;
    }
    persist();
    render(false);
    return;
  }

  // --- 育成：スキルライン ---
  if (act === "sp-add") {
    const lid = el.dataset.line;
    const amt = Number(el.dataset.amt);
    const line = app.data.byId.skillLines[lid];
    if (!line) return;
    const freeSp = calcFreeSp(app.player);
    const cur = app.player.lineSp[lid] || 0;
    const add = Math.min(amt, freeSp, line.maxSp - cur);
    if (add <= 0) return;
    app.player.lineSp[lid] = cur + add;
    persist();
    render(false);
    return;
  }
  if (act === "sp-reset") {
    if (app.battleGrowthOpen) return;
    if (app.player.gold < 10000) { alert("所持G不足（10,000G必要）"); return; }
    if (!confirm(`10,000G を消費して、SPの割り振りをすべてリセットしますか？（確定済み分も含みます。所持G: ${app.player.gold} → ${app.player.gold-10000}）`)) return;
    app.player.gold -= 10000;
    for (const k of Object.keys(app.player.lineSp)) app.player.lineSp[k] = 0;
    persist();
    render(false);
    return;
  }

  if (act === "growth-subtab") {
    app.growthSubTab = el.dataset.subtab === "jobchange" ? "jobchange" : "alloc";
    render(false);
    return;
  }
  if (act === "change-main-job") {
    if (!hasClearedMainStory(app.player)) {
      app.jobChangeMsg = "転職には鍵がかかっている。本編クリア（第10章「白紙の玉座」の主を倒す）で解放される。";
      render(false);
      return;
    }
    const sel = document.getElementById("change-main-job");
    const line = app.data.byId.skillLines[sel?.value];
    if (!line || line.id === app.player.mainJobId) return;
    if (!confirm(`主職を「${line.name}」へ変更しますか？（100,000G、現在の主職SPは全返却）`)) return;
    const res = changeMainJob(app.player, line.id, app.data);
    app.jobChangeMsg = res.ok ? `主職を「${line.name}」へ変更した。SP${res.refunded}が戻ったので「割り振り」で振り直そう。` : res.msg;
    if (res.ok) persist();
    render(false);
    return;
  }
  if (act === "change-sub-line") {
    if (!hasClearedMainStory(app.player)) {
      app.jobChangeMsg = "転職には鍵がかかっている。本編クリア（第10章「白紙の玉座」の主を倒す）で解放される。";
      render(false);
      return;
    }
    const idx = Number(el.dataset.index);
    const sel = document.getElementById(`change-sub-${idx}`);
    const line = app.data.byId.skillLines[sel?.value];
    if (!line || app.player.subLineIds[idx] === line.id) return;
    if (!confirm(`サブ${idx + 1}を「${line.name}」へ変更しますか？（50,000G、現在のサブSPは全返却）`)) return;
    const res = changeSubLine(app.player, idx, line.id, app.data);
    app.jobChangeMsg = res.ok ? `サブ${idx + 1}を「${line.name}」へ変更した。SP${res.refunded}が戻ったので「割り振り」で振り直そう。` : res.msg;
    if (res.ok) persist();
    render(false);
    return;
  }

  // --- Base & Dev Tools ---
  if (act === "replay-scenario") {
    const sc = app.data.byId.scenarios[el.dataset.id];
    if (sc) {
      app.activeScenario = sc;
      app.scenarioLineIdx = 0;
      render(false);
    }
    return;
  }
  if (act === "export-save") {
    app.exportedCode = exportPlayerCode(app.player);
    app.saveCopyMsg = "";
    render(false);
    return;
  }
  if (act === "dev-lv") {
    app.player.lv += Number(el.dataset.amt);
    playSe("levelup");
    enqueueScenarios(checkPendingScenarios(app.player, { type: "onReachLv" }, app.data));
    persist();
    render(false);
    return;
  }
  if (act === "dev-gold") {
    app.player.gold += 500;
    persist();
    render(false);
    return;
  }
  if (act === "dev-mats") {
    for (const m of app.data.materials) {
      app.player.materials[m.id] = (app.player.materials[m.id] || 0) + 3;
    }
    persist();
    render(false);
    return;
  }
  if (act === "dev-sigil") {
    const pool = [...getSigilCatalog(app.data).values()].filter((d) => d.id !== MYSTERY_SIGIL_ID);
    const def = pool[Math.floor(Math.random() * pool.length)];
    const res = addSigilInstance(app.player, createSigilInstance(def));
    alert(res.ok ? `刻印石を生成しました：${def.name}（${def.kind === "passive" ? "パッシブ" : "アクティブ"}）` : res.msg);
    if (res.ok) persist();
    render(false);
    return;
  }
  if (act === "dev-drop-equip") {
    const pool = app.data.equipments.filter((e) => e.tier >= 1);
    const base = pool[Math.floor(Math.random() * pool.length)];
    const inst = createRandomDropEquipment(base, 1);
    app.player.inventory.push(inst);
    persist();
    alert(`補正付き装備を生成しました：${inst.name}`);
    render(false);
    return;
  }
}

// ジャストパリィ入力：click の遅延を排除するため pointerdown で即判定する。
// 予兆中は全画面タップオーバーレイ（システムボタン帯を除く）が受け付け、
// 着弾後220msの吸収中もここでタップを止めて下のコマンドへ通さない。
root.addEventListener("pointerdown", (e) => {
  if (e.target.closest("#parry-tap-overlay")) {
    e.preventDefault();
    handleJustParryInput();
  }
});

// v1.0.34：スキルデッキ上のマウスホイールで6枠ページを送る。
let skillWheelAt = 0;
root.addEventListener("wheel", (e) => {
  if (!app.battle || app.battle.phase !== "waiting_player" || app.battleAnimating || app.showItemMenu) return;
  if (!e.target.closest?.(".skill-deck")) return;
  e.preventDefault();
  const now = performance.now();
  if (now - skillWheelAt < 160 || !e.deltaY) return;
  skillWheelAt = now;
  handleAction({ dataset: { action: "battle-skill-page", dir: e.deltaY > 0 ? "1" : "-1" } });
}, { passive: false });

// D-19：クリック可能カード（role="button"）を Enter / Space でも操作できるようにする。
// カード内のボタンにフォーカスがある場合は二重発火させない。
root.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest?.('[data-action][role="button"]');
  if (!card || e.target !== card) return;
  e.preventDefault();
  try {
    handleAction(card);
  } catch (err) {
    console.error(err);
    app.itemMsg = "操作の処理でエラーが発生しました。画面を再表示します。";
    try { render(false); } catch { /* noop */ }
  }
});

root.addEventListener("click", (e) => {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const act = target.dataset.action;
  // 着弾直後220msはコマンド入力をロックし、遅押しの誤爆を防ぐ
  if (
    act.startsWith("battle-") &&
    performance.now() < app.battleInputLockUntil
  ) {
    return;
  }
  // モーダル／シナリオの箱の中をクリックしただけでは閉じ・送りしない
  // （箱内のボタンは data-action を持つので通常どおり処理される）
  if (act === "close-battle-modal" && target.classList.contains("battle-modal-overlay") && e.target.closest(".battle-modal")) return;
  if (act === "scenario-next" && target.classList.contains("scenario-overlay") && e.target.closest(".scenario-box")) return;
  if (act === "cancel-rename" && target.classList.contains("battle-modal-overlay") && e.target.closest(".rename-modal")) return;
  if (act === "close-help" && target.classList.contains("battle-modal-overlay") && e.target.closest(".help-modal")) return;
  if (!act.startsWith("battle-") && act !== "toggle-bgm" && act !== "toggle-se" && act !== "toggle-mute" && !target.disabled) {
    playSe("click");
  }
  // D-18：アクション境界で例外を捕捉し、画面が固まったままにならないようにする。
  try {
    handleAction(target);
  } catch (err) {
    console.error(err);
    app.itemMsg = "操作の処理でエラーが発生しました。画面を再表示します。";
    try { render(false); } catch { /* 再描画も失敗したらコンソールのみ */ }
  }
});

// 図鑑検索（v1.0.25）：変換中は更新せず、確定後も結果リストだけを
// 差し替える。input要素自体は触らないためフォーカス・カーソルが落ちない。
let codexComposing = false;
function updateCodexResultsOnly(value) {
  if (!app.codexCategory) return;
  app.codexQuery = value;
  const body = document.getElementById("codex-body");
  if (body && app.player && app.data) body.innerHTML = renderCodexBody(app);
}
root.addEventListener("compositionstart", (e) => {
  if (e.target.id === "codex-search") codexComposing = true;
});
root.addEventListener("compositionend", (e) => {
  if (e.target.id === "codex-search") {
    codexComposing = false;
    updateCodexResultsOnly(e.target.value);
  }
});
root.addEventListener("input", (e) => {
  if (e.target.id === "codex-search") {
    if (codexComposing || e.isComposing || e.keyCode === 229) return;
    updateCodexResultsOnly(e.target.value);
    return;
  }
  if (e.target.id === "create-name-input") {
    app.createForm.name = e.target.value;
    return;
  }
  // D-10：未保存入力テキストをドラフトへ退避する（再描画で消えない）。
  // ここでは保存だけで再描画しないため、IME変換中でも安全。
  if (e.target.id === "title-import-code") {
    app.importCodeDraft = e.target.value;
    return;
  }
  if (e.target.id === "settings-rename-input") {
    app.settingsRenameDraft = e.target.value;
    return;
  }
  if (e.target.id === "rename-input") {
    app.renameDraft = e.target.value;
    return;
  }
  const presetNameMatch = /^preset-name-(\d+)$/.exec(e.target.id || "");
  if (presetNameMatch) {
    app.presetNameDrafts[Number(presetNameMatch[1])] = e.target.value;
    return;
  }
  const volKind = e.target.dataset?.volume;
  if (volKind === "bgm" || volKind === "se") {
    app.sound = volKind === "bgm" ? setBgmVolume(e.target.value) : setSeVolume(e.target.value);
    const num = document.getElementById(`volume-num-${volKind}`);
    if (num) num.textContent = `${volKind === "bgm" ? app.sound.bgmVolume : app.sound.seVolume}%`;
  }
});

// Hover AV preview: 全体再描画は絶対にしない（ダメージポップアップ／
// ヒット振動／カットインが消えるバグの再発防止）。
// .timeline-strip の innerHTML のみを差し替える軽量更新に限定する。
function updateTimelineOnly() {
  const strip = root.querySelector(".timeline-strip");
  if (!strip || !app.battle) return;
  strip.innerHTML = renderTimelineCells(app);
}

// 装備詳細ツールチップ（v1.1.04）：カーソル／フォーカスが合っている間だけ出す。
// 全体再描画はせず、ツールチップ要素の中身と位置だけを差し替える。
let equipTipTarget = null;
function hideEquipTip() {
  equipTipTarget = null;
  const tip = document.getElementById("equip-hover-tip");
  if (tip) tip.hidden = true;
}
function showEquipTip(target) {
  const tip = document.getElementById("equip-hover-tip");
  const source = target?.querySelector(".equip-tip-source");
  if (!tip || !source) return;
  equipTipTarget = target;
  tip.innerHTML = source.innerHTML;
  tip.hidden = false;
  const rect = target.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.left + rect.width / 2 - tipRect.width / 2, window.innerWidth - tipRect.width - 8));
  const above = rect.top - tipRect.height - 8;
  tip.style.left = `${left}px`;
  tip.style.top = `${above >= 8 ? above : Math.min(rect.bottom + 8, window.innerHeight - tipRect.height - 8)}px`;
}
root.addEventListener("mouseout", (e) => {
  const target = e.target.closest?.("[data-equip-tip]");
  if (target && target === equipTipTarget && !target.contains(e.relatedTarget)) hideEquipTip();
});
root.addEventListener("focusin", (e) => {
  const target = e.target.closest?.("[data-equip-tip]");
  if (target) showEquipTip(target);
});
root.addEventListener("focusout", (e) => {
  const target = e.target.closest?.("[data-equip-tip]");
  if (target && target === equipTipTarget && !target.contains(e.relatedTarget)) hideEquipTip();
});
root.addEventListener("scroll", hideEquipTip, true);

root.addEventListener("mouseover", (e) => {
  // スマホのタップでは出さない（詳細欄で見る）。マウス等のホバー時だけ。
  if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
    const tipTarget = e.target.closest?.("[data-equip-tip]");
    if (tipTarget && tipTarget !== equipTipTarget) showEquipTip(tipTarget);
    else if (!tipTarget && equipTipTarget) hideEquipTip();
  }
  const hoverBtn = e.target.closest("[data-hover-av], .nav-btn");
  if (hoverBtn && !hoverBtn.disabled) playSe("hover"); // sound.js側で間引き済み
  if (!app.battle || app.battle.phase !== "waiting_player") return;
  const btn = e.target.closest("[data-hover-av]");
  const nextW = btn ? Number(btn.dataset.hoverAv) : 1.0;
  if (nextW !== app.hoverAvWeight) {
    app.hoverAvWeight = nextW;
    updateTimelineOnly();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.repeat) return; // 長押しリピート無視
  // D-11：IME変換中（変換確定Enter含む）はどのキー処理も発火させない。
  // 図鑑検索のcomposition対策とは別に、名前変更等の誤爆をここで止める。
  if (e.isComposing || e.keyCode === 229) return;
  // v1.0.34：e.code優先で正規化する（テンキー・配列差・IME確定直後でも
  // 1=攻撃等の数字／英字キーが拾えるようにする。1キー不発対策）。
  const codeKey = /^Key([A-Z])$/.test(e.code || "")
    ? e.code.slice(3).toLowerCase()
    : /^(?:Digit|Numpad)([0-9])$/.test(e.code || "")
      ? e.code.slice(-1)
      : null;
  const key = codeKey ?? (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const digitKey = /^[0-9]$/.test(key) ? key : e.key;

  // D-02：モーダル表示中は背面へのキーボード操作を遮断し、Escで閉じる
  // （シナリオはEscでスキップ、戦闘中育成はEscで確定して閉じる）。
  // 名前変更モーダルだけは入力欄へのタイプを許可する。
  const modalOpen = Boolean(
    app.renameOpen || app.battleGrowthOpen || app.activeScenario || app.tutorial ||
    app.helpOpen || app.trainingDetailOpen || app.battleModal
  );
  if (modalOpen) {
    if (app.renameOpen) {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAction({ dataset: { action: "confirm-rename" } });
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleAction({ dataset: { action: "cancel-rename" } });
      }
      return;
    }
    // 背面の入力欄にフォーカスが残っていてもタイプが通らないよう止める
    // （修飾キー併用・ファンクションキーはブラウザ操作のため通す）。
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d+$/.test(e.key)) e.preventDefault();
    // v1.0.39：ボス前シナリオは最前面（z-index 100）に出るため、背面に
    // 残った戦闘中育成・ヘルプ等より先にキーを受け取る。以前は
    // battleGrowthOpen が残っていると Enter がそちらへ吸われ、表示中の
    // セリフを進められなかった。テンキーEnterも同じ扱いにする。
    if (app.activeScenario) {
      if (e.key === "Escape") handleAction({ dataset: { action: "scenario-skip" } });
      else if (e.key === "Enter" || e.code === "NumpadEnter" || e.key === " " || key === "z") {
        handleAction({ dataset: { action: "scenario-next" } });
      }
    } else if (app.battleGrowthOpen) {
      if (e.key === "Escape") handleAction({ dataset: { action: "battle-growth-close" } });
    } else if (app.tutorial) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " " || key === "z") {
        handleAction({ dataset: { action: "tutorial-close" } });
      }
    } else if (app.helpOpen) {
      if (e.key === "Escape" || e.key === "Backspace") handleAction({ dataset: { action: "close-help" } });
    } else if (app.trainingDetailOpen) {
      if (e.key === "Escape" || e.key === "Backspace") handleAction({ dataset: { action: "close-training-detail" } });
    } else if (app.battleModal) {
      if (e.key === "Escape" || e.key === "Backspace" || key === "x" ||
          (app.battleModal === "log" && key === "l") ||
          (app.battleModal === "analysis" && key === "i")) {
        app.battleModal = null;
        render(false);
      }
    }
    return;
  }

  const tag = e.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    // D-11：設定タブの名前入力・マイセット名入力はEnterで確定する
    // （変換中は上で除外済み）。それ以外の入力欄ではキー操作をしない。
    if (e.key === "Enter" && e.target.id === "settings-rename-input") {
      e.preventDefault();
      handleAction({ dataset: { action: "settings-rename" } });
    } else if (e.key === "Enter" && /^preset-name-\d+$/.test(e.target.id || "")) {
      e.preventDefault();
      handleAction({ dataset: { action: "preset-rename", index: e.target.id.slice("preset-name-".length) } });
    }
    return;
  }
  // ジャストパリィ入力（Space / Z / Enter / P）
  if (app.justParry && (e.key === " " || key === "z" || e.key === "Enter" || key === "p")) {
    e.preventDefault();
    handleJustParryInput();
    return;
  }
  // 開幕ゲート解除
  if (app.encounterBanner?.gate && (e.key === " " || e.key === "Enter" || key === "z")) {
    e.preventDefault();
    handleAction({ dataset: { action: "encounter-start" } });
    return;
  }
  if (app.screen === "home" && e.key === "Enter") {
    e.preventDefault();
    handleAction({ dataset: { action: "start-game" } });
    return;
  }
  if (app.screen !== "play") return;

  if (app.expedition?.mode === "branch" && !app.expedition.branchResult && !app.battle) {
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
    if (performance.now() - (app.branchShownAt || 0) < 280) return;
    const acts = ["branch-scavenge", "branch-camp", "exp-retreat-safe"];
    if (["1", "2", "3"].includes(digitKey)) {
      app.branchFocus = Number(digitKey) - 1;
      handleAction({ dataset: { action: acts[app.branchFocus] } });
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      app.branchFocus = ((app.branchFocus || 0) + 1) % 3; render(false);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      app.branchFocus = ((app.branchFocus || 0) + 2) % 3; render(false);
    } else if (e.key === "Enter" || e.key === " " || key === "z") {
      handleAction({ dataset: { action: acts[app.branchFocus || 0] } });
    }
    return;
  }
  if ((e.key === "Enter" || e.key === " " || key === "z") && app.expedition?.mode === "treasure" && !app.helpOpen) {
    e.preventDefault(); handleAction({ dataset: { action: document.querySelector('[data-action="open-treasure"]') ? "open-treasure" : "exp-next-step" } }); return;
  }
  if ((e.key === "Enter" || e.key === " " || key === "z") && !app.helpOpen && !app.battleGrowthOpen && !app.battleModal && document.querySelector('[data-action="exp-next-step"]') && !(app.battle && (app.battle.phase === "victory" || app.battle.phase === "defeat"))) {
    e.preventDefault(); handleAction({ dataset: { action: "exp-next-step" } }); return;
  }
  if (app.battle) {
    if (app.tab !== "hunt" && app.tab !== "labyrinth") return;
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) e.preventDefault();
    // モーダル優先
    if (app.battleModal) {
      if (e.key === "Escape" || key === "x" || (app.battleModal === "log" && key === "l") || (app.battleModal === "analysis" && key === "i")) {
        app.battleModal = null; render(false);
      }
      return;
    }
    // v1.0.34：Sはスキル中段キーになったため速度切替はFのみ。
    if (key === "f") { setBattleSpeed((normalizeBattleSpeed(app.battleSpeed) % 3) + 1); return; }
    if (e.key === "Backspace") {
      // v1.0.34：サブ状態から1つ戻る（アイテム選択→通常コマンド）。
      e.preventDefault();
      if (app.showItemMenu) { app.showItemMenu = false; render(false); }
      else if (app.battleSkillPage > 0) { app.battleSkillPage = 0; render(false); }
      return;
    }
    if (key === "l") { app.battleModal = "log"; render(false); return; }
    if (key === "i") { app.battleModal = "analysis"; render(false); return; }
    if (key === "m") { handleAction({ dataset: { action: "toggle-mute" } }); return; }
    if (app.battle.phase === "victory" || app.battle.phase === "defeat") {
      if (e.key === "Enter" || e.key === " " || key === "z") {
        e.preventDefault();
        handleAction({ dataset: { action: app.battle.phase === "victory" ? "exp-next-step" : "exp-confirm-defeat" } });
      }
      return;
    }
    if (app.battle.phase !== "waiting_player" || app.battleAnimating) return;
    if (performance.now() < app.battleInputLockUntil) return;
    if (key === "b") {
      if (confirm(app.expedition?.isVirtual ? "記録を中断しますか？（報酬は確定し、消費は戻ります）" : app.expedition?.isLabyrinth ? "途中帰還しますか？（戦利品は確定しますが、未鑑定のルーン石は持ち帰れません）" : "撤退しますか？（戦利品を持ち帰る）")) handleAction({ dataset: { action: "exp-retreat-safe" } });
      return;
    }
    if (key === "k" && app.expedition?.isTraining) { handleAction({ dataset: { action: "training-reset" } }); return; }
    if (app.showItemMenu) {
      // v1.0.34：アイテム選択モード中は1〜9がアイテム選択専用。
      // 攻撃（1）・防御（2）・スキル（QWE/ASD）は無効化し誤爆を防ぐ。
      // 戻るのはBackspace（上）／Escape／X。3は3番目のアイテム選択。
      if (e.key === "Escape" || key === "x") { app.showItemMenu = false; render(false); return; }
      const items = sortConsumables(app.data.consumables || []).map((c) => c.id).filter((id) => app.expedition.pouch.includes(id));
      const idx = "123456789".indexOf(digitKey);
      if (idx >= 0 && items[idx]) {
        app.battlePouchSelectedId = items[idx];
        render(false);
        return;
      }
      const selectedId = items.includes(app.battlePouchSelectedId) ? app.battlePouchSelectedId : items[0];
      if (!selectedId) return;
      const pouchIndex = app.expedition.pouch.indexOf(selectedId);
      if (e.key === "Enter" || key === "z") {
        app.showItemMenu = false;
        runBattleAction({ type: "pouch_item", pouchIndex });
      } else if (key === "a" && selectedId !== "con_mega_potion") {
        const build = computePlayerBuild(app.player, app.data, { meal: app.expedition?.meal });
        if (build.activeSkillIds.includes("sk_al_amplify")) {
          app.showItemMenu = false;
          runBattleAction({ type: "skill", skillId: "sk_al_amplify", pouchIndex });
        }
      }
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      // v1.2: 単体技の対象切替（生存敵のみ循環）。
      const alive = (app.battle.enemies || []).filter((x) => x.hp > 0);
      if (alive.length > 1) {
        const cur = alive.findIndex((x) => x.enemyIndex === app.battle.targetIndex);
        const dir = e.key === "ArrowDown" ? 1 : -1;
        const next = alive[((cur < 0 ? 0 : cur) + dir + alive.length) % alive.length];
        app.battle.targetIndex = next.enemyIndex;
        render(false);
      }
      return;
    }
    if (digitKey === "1") runBattleAction({ type: "basic" });
    else if (digitKey === "2") runBattleAction({ type: "guard" });
    else if (digitKey === "3") { app.showItemMenu = true; render(false); }
    else if (e.key === "Tab" || e.key === "ArrowRight" || e.key === "ArrowLeft") {
      // v1.0.34：スキル6枠ページ送り（→/Tab=次、←=前。表示・バッジと同一ページ）。
      handleAction({ dataset: { action: "battle-skill-page", dir: e.key === "ArrowLeft" ? "-1" : "1" } });
    } else {
      // v1.0.34：スキルは6枠1ページ（上段QWE／下段ASD）。ZXCは使わず
      // Zはジャストパリィ専用。MP不足・CT中はキーでも発動しない。
      const pos = "qweasd".indexOf(key);
      if (pos >= 0) {
        const build = computePlayerBuild(app.player, app.data, { meal: app.expedition?.meal });
        const entries = battleSkillEntries(build, app.data);
        const page = Math.min(app.battleSkillPage || 0, Math.max(0, Math.ceil(entries.length / 6) - 1));
        const entry = entries[page * 6 + pos];
        if (entry && canUseSkill(entry.skill, app.battle, app.player, app.data, { flaskCount: entry.flaskCount || 1 }).ok) {
          runBattleAction({
            type: "skill",
            skillId: entry.skill.id,
            element: app.sonicElement || "fire",
            flaskCount: entry.flaskCount || undefined,
          });
        } else playSe("parry_lock");
      }
    }
    return;
  }

  if (!app.expedition) {
    // D-05：数字キーのタブ切替も通常のswitch-tab処理を通す
    // （育成未確定確認・ジャストパリィ取消・モーダル初期化・鍛冶屋入口初期化）。
    const tabMap = { "1": "hunt", "2": "labyrinth", "3": "town", "4": "equip", "5": "items", "6": "growth", "7": "base", "8": "settings" };
    if (tabMap[digitKey]) handleAction({ dataset: { action: "switch-tab", tab: tabMap[digitKey] } });
  }
});

// B-04：別タブでセーブが更新されたら知らせる（このタブの保存は updatedAt 比較で止まる）。
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY || !app.data) return;
    if (app.player && app.screen === "play") {
      app.saveNotice = "別のタブでセーブデータが更新されました。このタブで続けると保存が競合します。タイトルへ戻って再開し直すのが安全です。";
    }
    render(false);
  });
}

async function init() {
  initSoundOnFirstGesture();
  applyBattleSpeed();
  try {
    app.data = await loadGameData();
    render(false);
  } catch (err) {
    root.innerHTML = `
      <div class="boot-screen">
        <div class="panel">
          <div class="panel-head c-danger">データ読み込みエラー</div>
          <p>${String(err?.message ?? err).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>
          <p class="muted" style="font-size:12px;">
            JSONファイルを <code>fetch()</code> で読み込むES Modules構成のため、VS Code の Live Server、<code>python -m http.server 8000</code>、または GitHub Pages 経由で開いてください。
          </p>
        </div>
      </div>
    `;
  }
}

init();
