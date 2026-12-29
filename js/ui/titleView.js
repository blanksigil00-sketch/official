import { radarSvg } from "./radar.js";
import { SLOT_COUNT, getCorruptSlotIndexes, loadAllSlots } from "../state.js";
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
      <img class="home-bg-img" src="assets/backgrounds/bg_title.webp" alt="" aria-hidden="true" decoding="async" onerror="this.remove()">
      <div class="panel title-hero home-hero">
        <div class="home-emblem">${renderVisualSlot("blank_sigil", "vs-lg")}</div>
        <div class="title-kicker home-kicker">刻印なき凡人の解体譚</div>
        <h1 class="title-main home-title"><span style="color:#f0f4f8">白紙</span><span style="color:#cbd5e1">の</span><span style="color:#c49a52">刻印</span></h1>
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
  const slots = loadAllSlots(app.data);
  const corruptSlots = getCorruptSlotIndexes();
  const data = app.data;
  return `
    <div class="title-shell" data-scroll-key="title-shell">
      <div class="panel title-hero">
        <div class="title-hero-top">
          <button class="btn is-sm" data-action="back-home">← ホームへ戻る</button><button class="btn is-sm" data-action="open-help">取扱説明書</button>
          ${renderVisualSlot("blank_sigil", "vs-lg")}
          <div style="flex:1; min-width:220px;">
            <div class="title-kicker">記録の選択</div>
            <h1 class="title-main"><span style="color:#f0f4f8">白紙</span><span style="color:#cbd5e1">の</span><span style="color:#c49a52">刻印</span> — <span style="color:#f0f4f8">BLANK</span> <span style="color:#c49a52">SIGIL</span></h1>
            <p class="title-catch">再開する記録を選ぶか、白紙を新たに登録する。</p>
          </div>
          <div class="btn-row">${renderMuteButton(app)}</div>
        </div>

        <div class="grid-3" style="margin-top:14px;">
          ${Array.from({ length: SLOT_COUNT }, (_, idx) => {
            const s = slots[idx];
            if (!s) {
              const corrupt = corruptSlots.includes(idx);
              return `
                <div class="card">
                  <div class="panel-head"><span>記録枠 ${idx + 1}</span><span class="muted">${corrupt ? "破損" : "空き"}</span></div>
                  ${corrupt ? `<p class="c-danger" style="font-size:12px;">この枠のデータが壊れているため読み込めませんでした。元のデータは退避済みで、他の記録枠には影響ありません。新規登録・復元でこの枠を使い直せます。</p>` : ""}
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
                  <div class="muted">サブスキル: ${esc(subs)}</div>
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
        <textarea class="textarea" id="title-import-code" placeholder="設定タブで出力したセーブコードを貼り付け">${esc(app.importCodeDraft || "")}</textarea>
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

const JOB_DESCS = {"剣聖": ["隙のない連撃と剣技で戦場を制す正統派", ["バランス", "連撃", "物理"], "攻守と速度のバランスに優れた万能アタッカー。クセが少なく手数と会心で着実に敵を削れるため、どのサブ系統とも組み合わせやすい。初めての冒険にもおすすめの基準職。"], "重騎士": ["鋼の守りで受け止め、反撃で叩き伏せる", ["高耐久", "反撃", "物理"], "圧倒的な防御力と耐久力を誇り、敵の猛攻を真正面から受け切る鉄壁の守護者。攻撃を受けて返すカウンター技を軸に、長期戦や強敵戦でも崩れにくい堅実な立ち回りが持ち味。"], "賢者": ["豊富な魔力と継戦力で戦況を支配する", ["魔法", "高MP", "継戦"], "高い魔力と潤沢なMPを活かした魔法戦のプロフェッショナル。序盤は打たれ弱いものの、育つほど強力な魔法火力と高い継戦能力を発揮し、長丁場の連戦でも息切れしにくい。"], "アサシン": ["誰よりも速く動き、急所と状態異常で仕留める", ["高速", "回避・会心", "トリッキー"], "抜きん出た行動速度で先手を取り続け、会心や状態異常で敵を翻弄する暗殺者。耐久力は低いため被弾には弱いが、敵に行動を許さず一気に畳み掛けるスピード戦が得意。"], "賭博王": ["運を味方に大逆転を狙うハイリスクな勝負師", ["運要素", "爆発力", "ロマン"], "ランダム性に身を委ね、上振れを引いた瞬間に規格外の火力を叩き出す異端の勝負師。下振れすると苦戦を強いられる不安定さを抱えるが、一撃で戦局をひっくり返す爽快感は随一。"], "大剣士": ["鈍重な大剣にすべてを乗せる一撃必殺型", ["超高火力", "鈍足", "一撃必殺"], "行動は遅いが、振り下ろす一撃の重さは全職屈指のパワーアタッカー。装甲や硬い敵ごと力任せに粉砕する豪快な戦い方ができ、リスクを背負うほど真価を発揮するロマン職。"], "スナイパー": ["精密な照準で装甲と弱点を撃ち抜く狙撃手", ["高技量", "防御貫通", "精密"], "高い技量（技）と命中・貫通能力で、鉄壁の装甲や回避の高い敵を確実に仕留める狙撃手。中盤までは繊細な立ち回りが求められるが、照準を合わせた貫通射撃の突破力は圧倒的。"], "双剣士": ["剣を二本持ち、多段と条件で畳み掛ける", ["二刀流", "多段", "会心"], "通常攻撃から二刀の手数で攻める近接職。会心や敵の弱り目に加速する条件パッシブが噛み合うほど火力が伸びる。"], "竜騎士": ["空に消えて、槍と一緒に落ちてくる", ["滞空", "落下", "槍"], "跳躍して滞空し、落下攻撃で叩き込む槍使い。滞空中は攻撃を躱せるが、敵の必殺で撃ち落とされる。早く落ちるか、空で粘るかの読み合いが核。"], "魔法剣士": ["剣に属性を宿し、弱点を斬り開く複合剣士", ["剣印", "属性", "複合"], "剣印で属性を切り替え、物理攻撃に魔法追撃を乗せる。敵の弱点に合わせて宿す属性を変える判断が核で、魔剣の弱点増幅と噛み合うほど伸びる。"], "陰陽師": ["五行の札を貼り、盤を起爆する術者", ["札", "起爆", "状態異常"], "札を貼って溜め、五芒星陣で任意起爆する。相生順で加速し、余った札は次へ持ち越せる。準備と解放の緩急が好きな人向け。"], "魔術師": ["詠唱手番を自分で決めて放つ一撃魔法", ["詠唱", "一撃", "必中"], "溜める長さを自分で選ぶ。長く溜めるほど手番あたりの威力も上がるが、被弾で中断する危険も増える。読み合いと一撃の爽快感が核。"], "武闘家": ["研ぎ澄ました体術の連打で押し切る格闘家", ["安定感", "手数", "物理"], "武器に頼らぬ素早い連撃と高い回転力で、序盤から終盤まで安定して戦える近接職。手数でプレッシャーをかけながら継続的に火力を出し続けられるため、どんな戦場でも腐りにくい。"]};

const JOB_GUIDES = {
  "剣聖": ["役割：万能物理アタッカー", "向いている人：まず基準を知りたい人", "迷ったら：連撃術・返し技"],
  "重騎士": ["役割：高耐久の反撃役", "向いている人：受けて返す堅実な戦いが好きな人", "迷ったら：鉄壁・返し技"],
  "賢者": ["役割：魔法火力と継戦", "向いている人：MP管理と魔法の組み立てが好きな人", "迷ったら：魔導・結界術"],
  "アサシン": ["役割：高速の状態異常・会心役", "向いている人：先手を取って畳み掛けたい人", "迷ったら：暗殺術・疾風"],
  "賭博王": ["役割：運で跳ねる爆発役", "向いている人：下振れも含めて博打を楽しめる人", "迷ったら：博徒・必殺術"],
  "大剣士": ["役割：一撃必殺の重撃役", "向いている人：遅い代わりに大きい一撃が好きな人", "迷ったら：剛腕・捨身"],
  "スナイパー": ["役割：装甲を撃ち抜く精密射撃役", "向いている人：弱点と貫通を狙うのが好きな人", "迷ったら：解体術・必殺術"],
  "双剣士": ["役割：多段で削る手数役", "向いている人：条件を重ねて加速させたい人", "迷ったら：連撃術・必殺術"],
  "竜騎士": ["役割：滞空と落下の読み合い役", "向いている人：タイミング判断が好きな人", "迷ったら：疾風・解体術"],
  "武闘家": ["役割：安定した連打役", "向いている人：序盤から回転よく戦いたい人", "迷ったら：闘気・吸命術"],
  "魔法剣士": ["役割：弱点を突く複合アタッカー", "向いている人：敵に合わせて属性を切り替えたい人", "迷ったら：魔導・連撃術"],
  "陰陽師": ["役割：札を溜めて起爆する術者", "向いている人：準備して大きく解放するのが好きな人", "迷ったら：魔導・暗殺術"],
  "魔術師": ["役割：詠唱で溜める一撃魔法役", "向いている人：リスクと引き換えに大火力が欲しい人", "迷ったら：魔導・結界術"],
};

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
          <div class="panel-head"><span>1. 主職を選ぶ（1つ・上限100SP）</span><button class="btn is-sm" data-action="open-help">能力・育成ガイド</button><span class="num">${c.mainJobId ? "1／1 選択中" : "未選択"}</span></div>
          <div class="job-grid">
            ${data.mainJobs
              .map((job) => {
                const sel = c.mainJobId === job.id;
                const d = JOB_DESCS[job.name];
                return `
                <div class="card job-card ${sel ? "is-selected" : ""}" style="margin:0; cursor:pointer;" data-action="pick-main-job" data-id="${job.id}" tabindex="0" role="button" aria-pressed="${sel ? "true" : "false"}" aria-label="主職 ${esc(job.name)} を選択">
                  <img class="job-card-portrait" src="assets/jobs/${job.id}.webp" alt="${esc(job.name)}" decoding="async" onerror="this.remove()">
                  <div style="display:flex; justify-content:space-between; font-weight:700;">
                    <span>${esc(job.name)}</span>
                    <span>${sel ? "[選択中]" : ""}</span>
                  </div>
                  <div style="font-size:12px;" class="muted">${esc(d ? d[0] : job.role)}</div>
                </div>`;
              })
              .join("")}
          </div>
          ${(() => { const job = data.mainJobs.find((j) => j.id === c.mainJobId); const d = job && JOB_DESCS[job.name]; return d ? `
          <div class="card job-detail" style="margin-top:8px;">
            <figure class="job-detail-portrait"><img src="assets/jobs/${job.id}.webp" alt="${esc(job.name)}" decoding="async" onerror="this.closest('figure').remove()"><figcaption>${esc(job.name)}</figcaption></figure>
            <div class="job-detail-body">
              <div style="font-weight:700;">${esc(job.name)} <span class="muted" style="font-weight:400; font-size:12px;">${esc(d[0])}</span></div>
              <div style="margin:4px 0;">${d[1].map((tag) => `<span class="tag">${esc(tag)}</span>`).join(" ")}</div>
              <p style="margin:0; font-size:13px; line-height:1.6;">${esc(d[2])}</p>
              ${(JOB_GUIDES[job.name] || []).map((line) => `<div style="font-size:12px; margin-top:3px;">${esc(line)}</div>`).join("")}
              <div class="job-detail-radar">${radarSvg({atk:14+(job.baseBonus.atk||0),def:14+(job.baseBonus.def||0),mag:14+(job.baseBonus.mag||0),tec:14+(job.baseBonus.tec||0),spd:14+(job.baseBonus.spd||0),luk:14+(job.baseBonus.luk||0)},160)}</div>
            </div>
          </div>` : ""; })()}
        </div>

        <div class="card">
          <div class="panel-head">
            <span>2. 継ぎ接ぐ道を選ぶ（2つ・各上限70SP／極意は60SP）</span>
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
                <div class="card ${sel ? "is-selected" : ""}" style="margin:0; cursor:pointer;" data-action="toggle-sub-line" data-id="${sub.id}" tabindex="0" role="button" aria-pressed="${sel ? "true" : "false"}" aria-label="サブスキル ${esc(sub.name)} を選択">
                  <div style="display:flex; justify-content:space-between; font-weight:700;">
                    <span>${esc(sub.name)}</span>
                    <span>${sel ? "[選択中]" : ""}</span>
                  </div>
                  <div style="font-size:12px;" class="muted">${esc(sub.shortDesc || sub.role)}</div>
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
