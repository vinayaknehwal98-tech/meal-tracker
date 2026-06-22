import { Router } from "express";
import webpush from "web-push";
import { eq } from "drizzle-orm";
import { db, pushSubscriptionsTable, mealTemplatesTable, completionsTable } from "@workspace/db";

const router = Router();

webpush.setVapidDetails(
  process.env.VAPID_EMAIL!,
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

router.get("/push/vapid-public-key", (_req, res) => {
  res.json({ key: process.env.VAPID_PUBLIC_KEY });
});

router.post("/push/subscribe", async (req, res) => {
  const { endpoint, keys } = req.body as {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  };
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    res.status(400).json({ error: "Invalid subscription" });
    return;
  }
  await db
    .insert(pushSubscriptionsTable)
    .values({ endpoint, p256dh: keys.p256dh, auth: keys.auth })
    .onConflictDoUpdate({
      target: pushSubscriptionsTable.endpoint,
      set: { p256dh: keys.p256dh, auth: keys.auth },
    });
  res.status(201).json({ ok: true });
});

router.delete("/push/subscribe", async (req, res) => {
  const { endpoint } = req.body as { endpoint: string };
  if (endpoint) {
    await db.delete(pushSubscriptionsTable).where(eq(pushSubscriptionsTable.endpoint, endpoint));
  }
  res.status(204).send();
});

// Called internally by the notification scheduler every minute.
// Fires for every meal whose scheduled time has passed but is not yet completed —
// keeps repeating (alarm-style) until the user marks the meal done.
export async function sendMealNotifications() {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const today = now.toISOString().slice(0, 10);
  // Unique per-minute tag so each tick fires a new vibration / re-alerts
  // Tag per 5-minute slot so each interval fires a fresh vibration
  const slot = Math.floor(now.getMinutes() / 5);
  const minuteStamp = `${today}-${String(now.getHours()).padStart(2,"0")}-${slot}`;

  const templates = await db.select().from(mealTemplatesTable);
  const todayCompletions = await db
    .select()
    .from(completionsTable)
    .where(eq(completionsTable.date, today));
  const completedIds = new Set(todayCompletions.map((c) => c.templateId));

  // Fire from 15 min BEFORE meal time up to 15 min AFTER.
  // Stops when user marks done OR dismisses. Buzzes every 5 min.
  const due = templates.filter((t) => {
    if (completedIds.has(t.id)) return false;
    const [mh, mm] = t.time.split(":").map(Number);
    const mealMinutes = mh * 60 + mm;
    const diff = nowMinutes - mealMinutes; // negative = before meal, positive = after
    return diff >= -15 && diff <= 15;
  });
  if (due.length === 0) return;

  const subs = await db.select().from(pushSubscriptionsTable);
  if (subs.length === 0) return;

  for (const meal of due) {
    const [mh, mm] = meal.time.split(":").map(Number);
    const diff = nowMinutes - (mh * 60 + mm);
    const lateText = diff < 0 ? `in ${Math.abs(diff)} min` : diff === 0 ? "right now" : `${diff} min ago`;

    const payload = JSON.stringify({
      title: `ALARM: ${meal.name}`,
      body: `Scheduled ${lateText} — ${meal.calories} kcal • ${meal.protein}g protein. Mark it done!`,
      // New tag every minute so the OS fires a fresh vibration each time
      tag: `meal-${meal.id}-${minuteStamp}`,
      requireInteraction: true,
    });

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
      } catch (err: unknown) {
        if (typeof err === "object" && err !== null && "statusCode" in err && (err as { statusCode: number }).statusCode === 410) {
          await db.delete(pushSubscriptionsTable).where(eq(pushSubscriptionsTable.endpoint, sub.endpoint));
        }
      }
    }
  }
}

export default router;
