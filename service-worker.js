/* 퇴근셔틀 V3 — 앱 화면 저장(캐시) 전용. 알림 기능 없음.
   v3.0.6: 캐시 이름을 v2 로 올려 예전 화면(옛 버전 index.html) 저장본을 모두 지운다.
   새 버전을 올렸는데 화면이 안 바뀌면 아래 CACHE 끝 숫자를 v3, v4... 으로 올려 함께 올리면 됩니다. */
const CACHE = 'shuttle-v3-shell-v2';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))   // 브라우저 임시 저장본을 거치지 않고 서버에서 새로 받는다
      .catch(() => {})
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 네트워크 우선 — 항상 최신 화면, 인터넷이 끊겼을 때만 저장본 사용.
   앱 화면(index.html)은 매번 서버에 새 버전이 있는지 확인한다(no-cache). */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;
  const nav = req.mode === 'navigate';
  e.respondWith(
    fetch(nav ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(nav ? './index.html' : req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(nav ? './index.html' : req).then(r => r || caches.match('./index.html')))
  );
});
