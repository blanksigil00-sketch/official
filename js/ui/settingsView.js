import { normalizeBattleSpeed } from "../calc.js";
import { esc } from "./common.js";

const CHAPTER_NAMES = { 1: "鉄と砲火の要塞", 2: "霧雨の古戦場", 3: "腐食の廃都", 4: "紅蓮の狂宴場", 5: "白銀の刻印炉", 6: "凍てつく記録廊", 7: "黒鉄の英霊墓", 8: "黄金の秤宮", 9: "幾何学の門", 10: "白紙の玉座" };

// ストーリー振り返り（v1.0.24で拠点タブのシナリオ記録アーカイブから移設。表示内容は従来どおり）。
function renderStoryReplay(app) {
  const data = app.data;
  const readSet = new Set(app.player.readScenarios || []);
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
      return `<details data-details-key="story-${chapter}" ${readCount > 0 ? "open" : ""}><summary style="font-weight:700; cursor:pointer; padding:6px 2px;">第${chapter}章：${esc(CHAPTER_NAMES[chapter] || "")}（${readCount}/${total}）</summary>${rows}</details>`;
    })
    .join("");
  return `
      <section class="panel v24-story-replay">
        <div class="panel-head"><span>ストーリー振り返り</span></div>
        ${scRows}
      </section>`;
}

// 設定タブ：サウンド・プレイ／表示・キャラクター／セーブ管理・ストーリー振り返り・デバッグを集約する。
export function renderSettingsView(app) {
  const p = app.player;
  const snd = app.sound || { bgm: true, se: true, bgmVolume: 150, seVolume: 150 };
  const speed = normalizeBattleSpeed(app.battleSpeed);

  const volumeRow = (kind, label, enabled, volume) => `
    <div class="settings-row">
      <span class="settings-row-label">${label}</span>
      <button class="btn is-sm ${enabled ? "is-primary" : ""}" data-action="toggle-${kind}">${enabled ? "入" : "切"}</button>
      <input class="settings-slider" type="range" min="0" max="200" step="1" value="${volume}"
             data-volume="${kind}" aria-label="${label}音量" ${enabled ? "" : "disabled"} />
      <span class="num settings-volume-num" id="volume-num-${kind}">${volume}%</span>
    </div>`;

  return `<div class="card"><button class="btn" data-action="open-help">取扱説明書（ヘルプ）を開く</button></div>
    <div class="settings-screen">
      <section class="panel">
        <div class="panel-head"><span>音の設定</span></div>
        ${volumeRow("bgm", "BGM", snd.bgm, snd.bgmVolume ?? 150)}
        ${volumeRow("se", "効果音", snd.se, snd.seVolume ?? 150)}
        <p class="muted settings-note">音量はその場で反映され、次回起動時も保持される。</p>
      </section>

      <section class="panel">
        <div class="panel-head"><span>プレイ・表示の設定</span></div>
        <div class="settings-row">
          <span class="settings-row-label">画面の明暗</span>
          <button class="btn is-sm ${app.theme === "dark" ? "is-primary" : ""}" data-action="set-theme" data-theme="dark">暗（DARK）</button>
          <button class="btn is-sm ${app.theme === "light" ? "is-primary" : ""}" data-action="set-theme" data-theme="light">明（LIGHT）</button>
        </div>
        <div class="settings-row">
          <span class="settings-row-label">戦闘速度</span>
          ${[1, 2, 3]
            .map(
              (n) =>
                `<button class="btn is-sm ${speed === n ? "is-primary" : ""}" data-action="set-battle-speed" data-speed="${n}">${n}x</button>`
            )
            .join("")}
        </div>
        <p class="muted settings-note">2x／3xでは行動間の待ちと演出が短くなる。戦闘中は速度ボタンか [F] キーでも切り替えられる。設定は保存され、次回起動時も保持される。</p>
        <div class="settings-row">
          <span class="settings-row-label">1x時ジャストパリィ</span>
          <button class="btn is-sm ${app.justParryEnabled !== false ? "is-primary" : ""}" data-action="toggle-just-parry" data-enabled="1">ON</button>
          <button class="btn is-sm ${app.justParryEnabled === false ? "is-primary" : ""}" data-action="toggle-just-parry" data-enabled="0">OFF</button>
        </div>
        <p class="muted settings-note">1xで敵の攻撃が来ると予兆リングと告知音が出る。リングが重なる瞬間に画面をタップ（システムボタン以外どこでも可）するか Space／P キーを押すと、被ダメージ75%軽減＋軽反撃＋装甲削り＋MP回復。判定は着弾±65ms（ボス必中大技は±55ms）で、アプローチ速度は攻撃ごとにランダム（速攻360〜520ms／標準380〜760ms／重撃540〜860ms）。早押しすると受付がロックされ、着弾時に200%のカウンター被弾を受ける。押さなければ通常被弾（見送りは100%）。2x／3xでは自動で無効になる。</p>
      </section>

      <section class="panel">
        <div class="panel-head"><span>キャラクター・セーブデータ</span></div>
        <div class="settings-row">
          <span class="settings-row-label">呼称</span>
          <input class="input settings-name-input" id="settings-rename-input" type="text" maxlength="16"
                 value="${esc(app.settingsRenameDraft ?? p.name)}" placeholder="白紙" />
          <button class="btn is-sm is-primary" data-action="settings-rename">名前を変更する</button>
        </div>
        <div class="settings-row">
          <span class="settings-row-label">セーブコード</span>
          <button class="btn is-sm" data-action="export-save">出力する</button>
          <button class="btn is-sm is-primary" data-action="copy-save-code">コピーする</button>
        </div>
        <textarea class="textarea" id="settings-save-code" readonly
                  placeholder="「出力する」でここにセーブコードが表示される。コピーが使えない環境では、ここを選んで手でコピーできる。">${esc(app.exportedCode || "")}</textarea>
        ${app.saveCopyMsg ? `<p class="c-hp settings-note">${esc(app.saveCopyMsg)}</p>` : ""}
        ${app.saveNotice ? `<p class="c-danger settings-note">${esc(app.saveNotice)}</p>` : ""}
      </section>

${renderStoryReplay(app)}

      <section class="panel">
        <div class="debug-corner" style="margin-top:0;">
          <button class="btn is-sm debug-toggle" data-action="toggle-debug">[開発デバッグツール] ${app.debugOpen ? "閉じる" : "開く"}</button>
          ${
            app.debugOpen
              ? `<div class="debug-panel">
                   <div class="panel-head"><span>検証用の道具</span></div>
                   <p class="muted" style="font-size:12px; margin-top:0;">装甲解体や防具の具合をすぐ確かめたいときに使う。</p>
                   <div class="btn-row">
                     <button class="btn is-sm" data-action="dev-lv" data-amt="1">+1 Lv</button>
                     <button class="btn is-sm" data-action="dev-lv" data-amt="5">+5 Lv</button>
                     <button class="btn is-sm" data-action="dev-gold">+500G</button>
                     <button class="btn is-sm" data-action="dev-mats">素材を一式</button>
                     <button class="btn is-sm" data-action="dev-drop-equip">補正付き装備を生成</button>
                     <button class="btn is-sm" data-action="dev-sigil">刻印石をランダム生成</button>
                   </div>
                 </div>`
              : ""
          }
        </div>
      </section>
    </div>
  `;
}
