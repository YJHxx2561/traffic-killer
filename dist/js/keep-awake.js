/* 防息屏 + OLED 烧屏保护
 * 1. 使用 Screen Wake Lock API 保持屏幕常亮；
 * 2. 每隔 30 秒对静态界面做 2-7px 像素偏移，避免像素长期固定；
 * 3. 叠加缓慢变化的亮度呼吸遮罩，降低 OLED 静态高亮画面的烧屏风险。
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'tk_wake_awake';
  var switchEl = document.getElementById('wakeSwitch');
  var stateEl = document.getElementById('wakeState');
  if (!switchEl) return;

  var SHIFT_POINTS = [
    [0, 0],
    [6, 4],
    [-5, 6],
    [-7, -4],
    [4, -7],
    [7, 3],
    [-3, -7],
    [-6, 2],
    [5, -5],
    [2, 7],
    [-4, 2],
    [0, 0]
  ];

  var wakeLock = null;
  var active = false;
  var shiftTimer = null;
  var shiftIndex = 0;
  var requestSeq = 0;

  function supportsWakeLock() {
    return 'wakeLock' in navigator;
  }

  function readStored() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      return null;
    }
  }

  function writeStored(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (err) {
      // 部分隐私模式 / WebView 会禁用 localStorage，忽略即可
    }
  }

  function setState(text, tone) {
    if (!stateEl) return;
    stateEl.textContent = text;
    stateEl.className = 'wake-state' + (tone ? ' is-' + tone : '');
  }

  function applyShift() {
    var point = SHIFT_POINTS[shiftIndex % SHIFT_POINTS.length];
    shiftIndex += 1;
    document.body.style.setProperty('--oled-x', point[0] + 'px');
    document.body.style.setProperty('--oled-y', point[1] + 'px');
  }

  function startOledGuard() {
    document.body.classList.add('oled-guard');
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.body.classList.add('oled-reduced-motion');
    }
    shiftIndex = 0;
    applyShift();
    shiftTimer = window.setInterval(applyShift, 30000);
  }

  function stopOledGuard() {
    document.body.classList.remove('oled-guard', 'oled-reduced-motion');
    document.body.style.removeProperty('--oled-x');
    document.body.style.removeProperty('--oled-y');
    if (shiftTimer) {
      window.clearInterval(shiftTimer);
      shiftTimer = null;
    }
  }

  function acquireWakeLock() {
    if (!supportsWakeLock() || document.visibilityState !== 'visible') {
      return Promise.resolve(false);
    }
    var seq = ++requestSeq;
    return navigator.wakeLock
      .request('screen')
      .then(function (lock) {
        // 关闭开关或已有更新的请求时，释放这次过期的锁，避免残留常亮
        if (seq !== requestSeq || !active) {
          lock.release().catch(function () {});
          return false;
        }
        wakeLock = lock;
        lock.addEventListener('release', function () {
          wakeLock = null;
          // 页面仍在前台且开关仍开启时，自动重新申请
          if (active && document.visibilityState === 'visible') {
            window.setTimeout(acquireWakeLock, 800);
          }
        });
        return true;
      })
      .catch(function () {
        return false;
      });
  }

  function retryWakeLock() {
    if (!active || wakeLock) return;
    acquireWakeLock().then(function (ok) {
      if (!ok) return;
      setState('已开启：屏幕常亮 + OLED 像素偏移/亮度呼吸保护', '');
      unbindRetry();
    });
  }

  function bindRetry() {
    document.addEventListener('pointerdown', retryWakeLock, true);
    document.addEventListener('keydown', retryWakeLock, true);
  }

  function unbindRetry() {
    document.removeEventListener('pointerdown', retryWakeLock, true);
    document.removeEventListener('keydown', retryWakeLock, true);
  }

  function enable() {
    active = true;
    startOledGuard();
    writeStored('1');

    acquireWakeLock().then(function (ok) {
      if (!supportsWakeLock()) {
        setState('当前浏览器不支持屏幕常亮，OLED 烧屏保护已开启', 'warn');
      } else if (ok) {
        setState('已开启：屏幕常亮 + OLED 像素偏移/亮度呼吸保护', '');
        unbindRetry();
      } else {
        setState('OLED 烧屏保护已开启；点击页面后启用屏幕常亮', 'warn');
        bindRetry();
      }
    });
  }

  function disable() {
    active = false;
    requestSeq += 1;
    unbindRetry();
    stopOledGuard();
    if (wakeLock) {
      wakeLock.release().catch(function () {});
      wakeLock = null;
    }
    setState('已关闭', '');
    writeStored('0');
  }

  switchEl.addEventListener('change', function () {
    if (switchEl.checked) {
      enable();
    } else {
      disable();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (!active || document.visibilityState !== 'visible') return;
    if (wakeLock) return;
    acquireWakeLock().then(function (ok) {
      if (ok) {
        setState('已开启：屏幕常亮 + OLED 像素偏移/亮度呼吸保护', '');
        unbindRetry();
      }
    });
  });

  // 刷新页面后恢复上次的开关状态；屏幕常亮可能需要在首次交互后生效
  if (readStored() === '1') {
    switchEl.checked = true;
    enable();
  } else {
    setState('未开启', '');
  }
})();
