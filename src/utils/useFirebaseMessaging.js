import { useEffect } from "react";
import { requestFcmToken, onForegroundMessage } from "../../src/Components/Project/Firebase";
import { notification } from "antd";
import instance from "../Axios";

export function useFirebaseMessaging() {
  useEffect(() => {
    const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
    if (!employeeId) return;

    // 1. Request permission + get token
    requestFcmToken().then((token) => {
      if (!token) return;

      const existing = localStorage.getItem("fcmToken");
      localStorage.setItem("fcmToken", token);

      // Only re-register if token changed
      if (token === existing) return;

      instance
        .post("/CollaborationNotification/register-token", {
          employeeId,
          firebaseToken: token,
        })
        .catch(() => {});
    });

    // 2. Handle foreground push messages
    const unsubscribe = onForegroundMessage((payload) => {
  const title = payload?.notification?.title ?? payload?.data?.title ?? "New Message";
  const body  = payload?.notification?.body  ?? payload?.data?.body  ?? "";

  notification.open({
    message: title,
    description: body,
    placement: "topRight",
    duration: 4,
  });

  // If this is a mention notification, fire a DOM event so the chat sidebar
  // can increment the badge count without a full page refresh.
  // Backend is expected to include channelId in payload.data for mentions.
  const isMention =
    title.toLowerCase().includes("mention") ||
    body.toLowerCase().includes("mentioned you") ||
    payload?.data?.type === "mention";

  const channelId =
    payload?.data?.channelId ??
    payload?.data?.channel_id ??
    payload?.data?.ChannelId ??
    null;

  if (isMention && channelId) {
    window.dispatchEvent(
      new CustomEvent("chat:new-mention", {
        detail: { channelId: Number(channelId) },
      })
    );
  }
});

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []); // runs once after login renders App
}