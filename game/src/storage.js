// ---------- 存檔（負責人：E）
// 用瀏覽器的 localStorage 記住最佳分數，關掉網頁再打開也還在。
//
// 對其他模組的承諾：
//   loadBest()        讀出最佳分數，沒有存過就回傳 0
//   saveBest(score)   存入新的最佳分數
//
// 注意：無痕模式或某些瀏覽器設定下，localStorage 可能會丟出錯誤，記得用 try...catch 包起來。

// ---------- 存檔（負責人：E）
// 用瀏覽器的 localStorage 記住最佳分數與靜音設定，關掉網頁再打開也還在。

const BEST_KEY = 'echo-pixel-best';
const MUTE_KEY = 'echo-pixel-mute';

export function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw === null) return 0;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch (e) {
    return 0;
  }
}

export function saveBest(score) {
  try {
    const val = Math.max(0, Math.floor(Number(score) || 0));
    localStorage.setItem(BEST_KEY, String(val));
  } catch (e) {
    // 無痕模式或儲存空間受限時忽略錯誤
  }
}

export function loadMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch (e) {
    return false;
  }
}

export function saveMuted(muted) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch (e) {
    // 忽略儲存錯誤
  }
}
