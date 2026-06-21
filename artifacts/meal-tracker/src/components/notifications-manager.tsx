import React, { useEffect, useState } from "react";
import { useGetMealPlan, useGetCompletions } from "@workspace/api-client-react";
import { format } from "date-fns";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

async function registerAndSubscribe(): Promise<boolean> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;

  const reg = await navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: "/" });
  await navigator.serviceWorker.ready;

  // Fetch VAPID public key
  const keyRes = await fetch(`${BASE}/api/push/vapid-public-key`);
  const { key } = await keyRes.json() as { key: string };

  // Subscribe
  const existing = await reg.pushManager.getSubscription();
  const sub = existing ?? await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(key),
  });

  // Send subscription to server
  await fetch(`${BASE}/api/push/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });

  return true;
}

export function NotificationsManager() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);

  const today = format(new Date(), "yyyy-MM-dd");
  const { data: meals } = useGetMealPlan();
  const { data: completions } = useGetCompletions({ date: today });

  useEffect(() => {
    if (!("Notification" in window)) return;
    setPermission(Notification.permission);
    // If already granted, auto-register SW silently
    if (Notification.permission === "granted") {
      registerAndSubscribe().then(setSubscribed).catch(() => {});
    }
  }, []);

  // Fallback: in-tab polling for when SW push isn't available
  useEffect(() => {
    if (permission !== "granted" || !meals) return;

    const checkAndNotify = () => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const notifiedKey = `notified_${today}`;
      let notifiedIds: number[] = [];
      try { notifiedIds = JSON.parse(localStorage.getItem(notifiedKey) ?? "[]"); } catch {}

      meals.forEach((meal) => {
        if (completions?.find((c) => c.templateId === meal.id)) return;
        if (meal.time === currentTime && !notifiedIds.includes(meal.id)) {
          if (!subscribed) {
            // Only fire in-tab notification if not using push
            new Notification(`Time for ${meal.name}`, {
              body: `${meal.calories} kcal  •  ${meal.protein}g protein`,
              icon: "/favicon.svg",
              tag: `meal-${meal.id}-${today}`,
            });
          }
          notifiedIds.push(meal.id);
          localStorage.setItem(notifiedKey, JSON.stringify(notifiedIds));
        }
      });
    };

    checkAndNotify();
    const interval = setInterval(checkAndNotify, 60_000);
    return () => clearInterval(interval);
  }, [permission, meals, completions, today, subscribed]);

  const handleEnable = async () => {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPermission(perm);
    if (perm === "granted") {
      const ok = await registerAndSubscribe().catch(() => false);
      setSubscribed(ok);
    }
  };

  if (permission === "granted") return null;

  return (
    <div className="bg-primary/10 border-b border-primary/20 p-3 flex items-center justify-between z-10 sticky top-0">
      <div className="text-xs font-bold text-primary">Enable reminders to never miss a meal.</div>
      <button
        onClick={handleEnable}
        className="bg-primary text-black text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full"
      >
        Enable
      </button>
    </div>
  );
}
