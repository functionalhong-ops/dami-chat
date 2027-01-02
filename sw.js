// 담이랑 채팅 서비스워커 — 푸시알림 수신/클릭 처리 (v5: 링크 자동 변환·이미지 복붙·키보드 UI 대응, build 20270102-1)
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// 화면(HTML)은 캐시된 옛 버전이 남지 않게 항상 네트워크에서 먼저 가져온다
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request, { cache: "no-store" }).catch(() => fetch(event.request)));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "담이랑 채팅";
  const options = {
    body: data.body || "새 메시지가 왔어요",
    icon: "icon.svg",
    badge: "icon.svg",
    tag: "dami-chat",
    renotify: true,
    data: { url: data.url || "./" },
  };
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        // 채팅 화면을 보고 있으면 푸시알림을 띄우지 않는다.
        const viewing = clients.some(
          (c) => c.visibilityState === "visible" || c.focused,
        );
        if (viewing) {
          clients.forEach((c) => c.postMessage({ type: "push-suppressed" }));
          return undefined;
        }
        return self.registration.showNotification(title, options);
      }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client) {
            // 이미 열려 있던 화면이면 맨 아래로 스크롤하라고 알린다.
            client.postMessage({ type: "notification-click" });
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      }),
  );
});
