import { api } from "./client";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export async function getVapidKey(): Promise<string> {
  const res = await fetch(`${API_BASE}/push/vapid-key`);
  if (!res.ok) throw new Error("Failed to fetch VAPID key");
  const data = await res.json();
  return data.vapidPublicKey;
}

export async function subscribePush(subscription: PushSubscriptionJSON): Promise<void> {
  await api.post("/push/subscribe", {
    endpoint: subscription.endpoint,
    p256dh: subscription.keys?.p256dh,
    auth: subscription.keys?.auth,
  });
}

export async function unsubscribePush(endpoint: string): Promise<void> {
  await api.post("/push/unsubscribe", { endpoint });
}
