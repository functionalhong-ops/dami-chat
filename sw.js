// 담이랑 채팅 서비스워커 — 푸시알림 수신/클릭 처리 (v2: 알림 클릭 시 맨 아래로)
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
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
  event.waitUntil(self.registration.showNotification(title, options));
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
