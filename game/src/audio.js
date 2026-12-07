// ---------- 音效（負責人：E）
// 用 Web Audio API 即時合成音效，不需要任何音檔。像素風很適合「嗶嗶」的電子音。
//
// 對其他模組的承諾（main.js 會在對應的時機呼叫，目前都是空的）：
//   initAudio()    遊戲開啟時呼叫一次
//   toggleMute()   開關聲音
//   playPing()     發聲
//   playFizzle()   聲能不足，發聲失敗
//   playMoth()     吃到飛蛾
//   playCrash()    撞牆
//
// 注意：瀏覽器規定，聲音必須在使用者按鍵或點擊「之後」才能開始播放。
// 所以 initAudio() 裡不能直接建立 AudioContext，要先等使用者第一次按鍵，
// 提示：window.addEventListener('keydown', ..., { once: true })

// ---------- 音效（負責人：E）
// 用 Web Audio API 即時合成音效，不需要任何音檔。
// 對其他模組的承諾：
//   initAudio()    遊戲開啟時呼叫一次
//   toggleMute()   開關聲音
//   playPing()     發聲
//   playFizzle()   聲能不足，發聲失敗
//   playMoth()     吃到飛蛾
//   playCrash()    撞牆

import { loadMuted, saveMuted } from './storage.js';
import { syncMuteUI } from './ui.js';

let actx = null;
let masterGain = null;
let noiseBuffer = null;
let muted = loadMuted();

const MASTER_VOL = 0.65;

function ensureContext() {
  try {
    if (!actx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      actx = new AudioCtx();
      masterGain = actx.createGain();
      masterGain.gain.value = muted ? 0 : MASTER_VOL;
      masterGain.connect(actx.destination);

      // 預先建立 0.5 秒白噪音緩衝區，供撞牆音效使用
      const length = Math.floor(actx.sampleRate * 0.5);
      noiseBuffer = actx.createBuffer(1, length, actx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (actx.state === 'suspended') {
      actx.resume();
    }
    return true;
  } catch (e) {
    actx = null;
    return false;
  }
}

function playTone({ type = 'sine', f0, f1, duration, volume, delay = 0 }) {
  if (muted || !ensureContext()) return;
  try {
    const t0 = actx.currentTime + delay;
    const t1 = t0 + duration;

    const osc = actx.createOscillator();
    const gain = actx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t1);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(t0);
    osc.stop(t1 + 0.02);
  } catch (e) {
    // 忽略音訊排程例外
  }
}

export function initAudio() {
  syncMuteUI(muted);

  // 等待使用者第一次互動（按鍵或點擊）後建立 AudioContext，符合瀏覽器自動播放規定
  const unlock = () => {
    ensureContext();
  };
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('pointerdown', unlock, { once: true });

  // 切換分頁時自動暫停/恢復音效
  document.addEventListener('visibilitychange', () => {
    if (!actx) return;
    try {
      if (document.hidden) actx.suspend();
      else if (!muted) actx.resume();
    } catch (e) {}
  });
}

export function toggleMute() {
  muted = !muted;
  saveMuted(muted);
  syncMuteUI(muted);

  if (!muted) ensureContext();
  if (masterGain && actx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : MASTER_VOL, actx.currentTime, 0.03);
  }
}

export function playPing() {
  // 蝙蝠回聲叫聲：高頻快速滑向低頻
  playTone({
    type: 'sine',
    f0: 2800,
    f1: 750,
    duration: 0.13,
    volume: 0.22
  });
}

export function playFizzle() {
  // 聲能不足：低沉短促的鋸齒波下行音（像沒電卡住）
  playTone({
    type: 'sawtooth',
    f0: 320,
    f1: 140,
    duration: 0.16,
    volume: 0.12
  });
}

export function playMoth() {
  // 吃到飛蛾：兩段式清脆上揚電子音
  playTone({
    type: 'square',
    f0: 780,
    f1: 1180,
    duration: 0.06,
    volume: 0.1
  });
  playTone({
    type: 'triangle',
    f0: 1180,
    f1: 1760,
    duration: 0.09,
    volume: 0.14,
    delay: 0.055
  });
}

export function playCrash() {
  if (muted || !ensureContext()) return;

  // 1. 低頻撞擊重音
  playTone({
    type: 'triangle',
    f0: 150,
    f1: 36,
    duration: 0.42,
    volume: 0.35
  });

  // 2. 碎石破裂白噪音
  try {
    const t0 = actx.currentTime;
    const dur = 0.35;
    const src = actx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = actx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t0);
    filter.frequency.exponentialRampToValueAtTime(90, t0 + dur);

    const gain = actx.createGain();
    gain.gain.setValueAtTime(0.32, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    src.start(t0);
    src.stop(t0 + dur);
  } catch (e) {}
}
export function playMoth() {
  // TODO(E, M3): 吃到飛蛾的音效，聽起來要像「得分」
}

export function playCrash() {
  // TODO(E, M2): 撞牆的音效
}
