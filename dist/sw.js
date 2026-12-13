/* 流量杀手 PWA Service Worker
 * 只缓存本站应用外壳（HTML/CSS/JS/图标），不会拦截跨域测速请求，
 * 因此不会影响流量消耗、CORS 校验或测速结果。
 * 发布新版本时请修改 CACHE_VERSION 以刷新缓存。
 */
const CACHE_VERSION = 'v2';
const CACHE_NAME = `traffic-killer-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './res/dashlite.css',
  './res/style.css',
  './res/layer.css',
  './res/features.css',
  './res/modern.css',
  './res/Nioicon.ttf',
  './res/background.mp3',
  './js/jquery.min.js',
  './js/bootstrap.bundle.min.js',
  './js/layer.js',
  './js/nioapp.min.js',
  './js/script.js',
  './js/theme.js',
  './js/common.js',
  './js/echarts.min.js',
  './js/keep-awake.js',
  './main.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './images/favicon.ico',
  './images/logo.png'
];

const shellUrls = new Set(
  PRECACHE_URLS.map((url) => new URL(url, self.registration.scope).href)
);

function isShellRequest(url) {
  return shellUrls.has(url.origin + url.pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        // cache: 'reload' 绕过 HTTP 缓存，确保 Service Worker 更新时拿到最新资源
        Promise.all(
          PRECACHE_URLS.map((url) =>
            fetch(new Request(url, { cache: 'reload' })).then((response) => {
              if (!response.ok) {
                throw new Error('预缓存失败：' + url);
              }
              return cache.put(url, response);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  // 音频使用 Range 请求，交给浏览器/网络处理，避免影响后台播放
  if (request.destination === 'audio' || url.pathname.endsWith('.mp3')) return;

  // 页面导航：网络优先，离线时回退到缓存的首页
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match('./index.html', { ignoreSearch: true })
            .then((hit) => hit || caches.match('./', { ignoreSearch: true }))
            .then((hit) => hit || Response.error())
        )
    );
    return;
  }

  // 只接管应用外壳资源，其余请求（包括测速与跨域请求）完全放行
  if (!isShellRequest(url)) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
