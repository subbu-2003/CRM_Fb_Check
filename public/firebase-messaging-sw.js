importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey:            "AIzaSyAcuPlmi5HrTDkjxQY8p0r4_M4SLNbBVd4",
  authDomain:        "byposs-b23ed.firebaseapp.com",
  projectId:         "byposs-b23ed",
  storageBucket:     "byposs-b23ed.firebasestorage.app",
  messagingSenderId: "440736967191",
  appId:             "1:440736967191:web:52c3ef3838b59babcf8a52",
});

const messaging = firebase.messaging();

// Background push handler
messaging.onBackgroundMessage((payload) => {
  // Firebase sends notification in payload.notification when Notification block is set
  // fallback to payload.data for data-only messages
  const title = payload?.notification?.title ?? payload?.data?.title ?? "New Message";
  const body  = payload?.notification?.body  ?? payload?.data?.body  ?? "";

  // ── NEW: figure out where to send the user when they click ──────────────
  const isMention =
    title.toLowerCase().includes("mention") ||
    body.toLowerCase().includes("mentioned you") ||
    payload?.data?.type === "mention";

  const channelId =
    payload?.data?.channelId ??
    payload?.data?.channel_id ??
    payload?.data?.ChannelId ??
    null;

  let targetUrl = payload?.data?.url || payload?.fcmOptions?.link;
  if (!targetUrl) {
    targetUrl = isMention && channelId
      ? `/app/chat?channelId=${channelId}`
      : "/app/dashboard";
  }
  // ── END NEW ───────────────────────────────────────────────────────────

  self.registration.showNotification(title, {
    body,
    icon: "/e2ologo.png",
    data: { url: targetUrl }, // ── NEW: stash the click target ──
  });
});

// ── NEW: this is what was missing — handles the actual click ──────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification?.data?.url || "/app/dashboard";
  const fullUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.startsWith(self.location.origin) && "focus" in client) {
            client.navigate(fullUrl);
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(fullUrl);
        }
      })
  );
});
