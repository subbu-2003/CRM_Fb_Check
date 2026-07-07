import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

// ── Replace these values with your Firebase project config ──────────────────
// Firebase Console → Project Settings → Your apps → Web app → Config
const firebaseConfig = {
  apiKey: "AIzaSyAcuPlmi5HrTDkjxQY8p0r4_M4SLNbBVd4",
  authDomain: "byposs-b23ed.firebaseapp.com",
  projectId: "byposs-b23ed",
  storageBucket: "byposs-b23ed.firebasestorage.app",
  messagingSenderId: "440736967191",
  appId: "1:440736967191:web:52c3ef3838b59babcf8a52",
  measurementId: "G-PX1RHGSCDP"
};

// ── VAPID key ────────────────────────────────────────────────────────────────
// Firebase Console → Project Settings → Cloud Messaging → Web Push certificates
// Click "Generate key pair" if you don't have one, then paste the Key Pair value here.
export const VAPID_KEY = "BIel1tYUPzSNizc9MHMPNoYlDbH7TBMtq053kN3kASlEnVJHP7TJEwD9cjH6IGdUX7xVu5q-9GbMigytSrOAzMM";

const app       = initializeApp(firebaseConfig);
export const messaging = getMessaging(app);

/**
 * Request notification permission and return the FCM token.
 * Returns null if the user denies permission or an error occurs.
 */
export async function requestFcmToken() {
  try {
    const permission = await Notification.requestPermission();
    console.log("Permission:", permission);
    if (permission !== "granted") return null;

    const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    console.log("SW registered:", reg);

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: reg,
    });
    console.log("FCM Token:", token);
    return token ?? null;
  } catch (err) {
    console.error("FCM error:", err); // ← this will tell you exactly what's wrong
    return null;
  }
}

/**
 * Subscribe to foreground messages.
 * Returns the unsubscribe function.
 */
export function onForegroundMessage(callback) {
  return onMessage(messaging, callback);
}