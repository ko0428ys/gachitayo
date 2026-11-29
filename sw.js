// 같이타요: 설치(홈 화면 앱)용 최소 서비스 워커. 캐시는 하지 않고 항상 네트워크에서 받아요.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;           // 페이지 열 때만 관여
  e.respondWith(fetch(e.request).catch(() => new Response(
    "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;padding:24px'><h2>인터넷 연결이 없어요</h2><p>연결된 뒤 다시 열어 주세요.</p>",
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
