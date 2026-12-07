// ---------- 介面（負責人：E）
// 開始畫面、結算畫面、遊戲中的 HUD 都是 HTML 元素，蓋在畫布上面。
// 元素寫在 index.html，樣式寫在 style.css，這個檔案負責切換顯示和更新數字。
//
// 對其他模組的承諾：
//   initUI()                 抓好需要的 HTML 元素
//   showScreen(name, data)   切換畫面，name 是 'title'、'play' 或 'over'
//   updateHUD(hud)           遊戲中每一幀呼叫，更新 HUD 上的數字
//
// showScreen 收到的 data：
//   'title' → { best }
//   'over'  → { score, distance, best, isNewBest }
//
// updateHUD 收到的 hud：
//   { score, distance, multiplier, energy, energyMax }

// ---------- 介面（負責人：E）
// 對其他模組的承諾：
//   initUI()                 抓好需要的 HTML 元素
//   showScreen(name, data)   切換畫面，name 是 'title'、'play' 或 'over'
//   updateHUD(hud)           遊戲中每一幀呼叫，更新 HUD 上的數字

import { CONFIG } from './config.js';
import { toggleMute } from './audio.js';

const $ = (id) => document.getElementById(id);
let el = {};
let lastMult = 1;

function getFlavorText(score, distance) {
  if (distance < 30) return '才剛暖身。先送一記聲波看清楚前面再安靜飛。';
  if (score >= 1000) return '這對耳朵相當有自信，洞穴裡的黑暗對你形同虛設！';
  if (distance >= 300) return '出色的夜航技巧！試著延長安靜飛行的時間衝高倍率。';
  return '紅色的回聲代表牆壁就在身邊，記住輪廓再安靜滑過。';
}

export function initUI() {
  el = {
    title: $('screen-title'),
    over: $('screen-over'),
    hud: $('hud'),
    titleBest: $('title-best'),
    hudScore: $('hud-score'),
    hudMult: $('hud-mult'),
    hudDist: $('hud-dist'),
    hudEnergyBar: $('hud-energy-bar'),
    hudEnergyFill: $('hud-energy-fill'),
    overFlavor: $('over-flavor'),
    overScore: $('over-score'),
    overRecord: $('over-record'),
    overDist: $('over-dist'),
    overBest: $('over-best'),
    btnMute: $('btn-mute')
  };

  if (el.btnMute) {
    el.btnMute.addEventListener('click', () => {
      toggleMute();
      el.btnMute.blur(); // 避免按空白鍵發聲時誤觸按鈕
    });
  }
}

export function syncMuteUI(isMuted) {
  const btn = el.btnMute || $('btn-mute');
  if (!btn) return;
  btn.classList.toggle('is-muted', isMuted);
  btn.setAttribute('aria-pressed', String(isMuted));
  btn.title = isMuted ? '開啟聲音 (M)' : '關閉聲音 (M)';
}

export function showScreen(name, data = {}) {
  el.title.hidden = name !== 'title';
  el.over.hidden = name !== 'over';
  el.hud.hidden = name !== 'play';

  if (name === 'title') {
    el.titleBest.textContent = Math.floor(data.best ?? 0);
  } else if (name === 'play') {
    lastMult = 1;
    el.hudMult.textContent = '×1';
    el.hudMult.classList.remove('is-active', 'bump');
  } else if (name === 'over') {
    const score = Math.floor(data.score ?? 0);
    const dist = Math.floor(data.distance ?? 0);
    const best = Math.floor(data.best ?? 0);

    el.overScore.textContent = score;
    el.overDist.textContent = `${dist} m`;
    el.overBest.textContent = best;
    el.overRecord.hidden = !data.isNewBest;
    el.overFlavor.textContent = getFlavorText(score, dist);
  }
}

export function updateHUD(hud) {
  const score = Math.floor(hud.score ?? 0);
  const dist = Math.floor(hud.distance ?? 0);
  const mult = hud.multiplier ?? 1;
  const energy = hud.energy ?? 0;
  const energyMax = hud.energyMax || CONFIG.energy.max;

  el.hudScore.textContent = score;
  el.hudDist.textContent = dist;

  // 倍率顯示與上升跳動動畫
  el.hudMult.textContent = `×${mult}`;
  el.hudMult.classList.toggle('is-active', mult > 1);
  if (mult > lastMult) {
    el.hudMult.classList.remove('bump');
    void el.hudMult.offsetWidth; // 觸發重繪以重播動畫
    el.hudMult.classList.add('bump');
  }
  lastMult = mult;

  // 聲能條長度與低聲能警告變色
  const pct = Math.max(0, Math.min(100, (energy / energyMax) * 100));
  el.hudEnergyFill.style.width = `${pct.toFixed(1)}%`;

  const isLow = energy < CONFIG.energy.lowWarning;
  el.hudEnergyBar.classList.toggle('is-low', isLow);
  el.hudEnergyFill.classList.toggle('is-low', isLow);
}

export function updateHUD(hud) {
  // 暫代版本：只顯示分數。
  el.hudScore.textContent = hud.score;

  // TODO(E, M3): 顯示距離、倍率、聲能條（聲能低於 CONFIG.energy.lowWarning 時變色提醒）
}
