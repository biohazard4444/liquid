import webpush from "web-push";
import { config } from "../config/env.js";
import type { PrismaClient } from "@prisma/client";

webpush.setVapidDetails(
  config.VAPID_SUBJECT,
  config.VAPID_PUBLIC_KEY,
  config.VAPID_PRIVATE_KEY,
);

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  icon?: string;
  tag?: string;
}

/**
 * Send a push notification to all subscriptions of a specific user.
 * Silently skips failed deliveries (expired/invalid subscriptions are auto-removed).
 */
export async function sendPushToUser(
  prisma: PrismaClient,
  userId: string,
  payload: PushPayload,
) {
  const subs = await prisma.pushSubscription.findMany({ where: { userId } });
  if (subs.length === 0) return;

  await Promise.allSettled(
    subs.map((s) =>
      sendPushToSubscription(prisma, s.id, s.endpoint, s.p256dh, s.auth, payload),
    ),
  );
}

/**
 * Send a push notification to all users with the given roles.
 */
export async function sendPushToRole(
  prisma: PrismaClient,
  roles: string[],
  payload: PushPayload,
) {
  const users = await prisma.user.findMany({
    where: { role: { in: roles as any[] }, isActive: true },
    select: { id: true },
  });
  if (users.length === 0) return;

  await Promise.allSettled(
    users.map((u) => sendPushToUser(prisma, u.id, payload)),
  );
}

/**
 * Send a push notification to a single subscription.
 * Auto-removes expired/invalid subscriptions (410 Gone / 404).
 */
export async function sendPushToSubscription(
  prisma: PrismaClient,
  subscriptionId: string,
  endpoint: string,
  p256dh: string,
  auth: string,
  payload: PushPayload,
) {
  try {
    await webpush.sendNotification(
      { endpoint, keys: { p256dh, auth } },
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        url: payload.url,
        icon: payload.icon || "/icons/icon-192.png",
        tag: payload.tag,
      }),
    );
  } catch (err: any) {
    // Remove expired/invalid subscriptions
    if (err.statusCode === 410 || err.statusCode === 404) {
      await prisma.pushSubscription
        .delete({ where: { id: subscriptionId } })
        .catch(() => {});
    }
    throw err;
  }
}
