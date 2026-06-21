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

// Called internally by the notification scheduler
export async function sendMealNotifications() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const currentTime = `${hh}:${mm}`;
  const today = now.toISOString().slice(0, 10);

  const templates = await db.select().from(mealTemplatesTable);
  const todayCompletions = await db
    .select()
    .from(completionsTable)
    .where(eq(completionsTable.date, today));
  const completedIds = new Set(todayCompletions.map((c) => c.templateId));

  const due = templates.filter(
    (t) => t.time === currentTime && !completedIds.has(t.id)
  );
  if (due.length === 0) return;

  const subs = await db.select().from(pushSubscriptionsTable);
  if (subs.length === 0) return;

  for (const meal of due) {
    const payload = JSON.stringify({
      title: `Time for ${meal.name}`,
      body: `${meal.calories} kcal  •  ${meal.protein}g protein`,
      tag: `meal-${meal.id}-${today}`,
    });
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
      } catch (err: unknown) {
        // Remove stale subscriptions (410 Gone)
        if (typeof err === "object" && err !== null && "statusCode" in err && (err as { statusCode: number }).statusCode === 410) {
          await db.delete(pushSubscriptionsTable).where(eq(pushSubscriptionsTable.endpoint, sub.endpoint));
        }
      }
    }
  }
}

export default router;
