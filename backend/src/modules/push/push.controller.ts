import type { FastifyReply, FastifyRequest } from "fastify";
import { config } from "../../config/env.js";
import { subscribeSchema, unsubscribeSchema } from "./push.schema.js";

// GET /push/vapid-key — public endpoint, returns the VAPID public key
export async function getVapidKeyHandler(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  return reply.code(200).send({
    vapidPublicKey: config.VAPID_PUBLIC_KEY,
  });
}

// POST /push/subscribe — authenticated, saves push subscription for current user
export async function subscribeHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const userId = request.user?.sub;
  if (!userId) {
    return reply.code(401).send({ statusCode: 401, error: "Unauthorized" });
  }

  const body = subscribeSchema.safeParse(request.body);
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные подписки",
      details: body.error.flatten(),
    });
  }

  const { endpoint, p256dh, auth } = body.data;

  // Upsert: if this endpoint already exists for this user, update keys
  // If it exists for another user (shouldn't happen), update ownership
  const existing = await request.server.prisma.pushSubscription.findUnique({
    where: { endpoint },
  });

  if (existing) {
    if (existing.userId === userId) {
      // Same user, same endpoint — update keys in case they changed
      await request.server.prisma.pushSubscription.update({
        where: { id: existing.id },
        data: { p256dh, auth, userAgent: request.headers["user-agent"] || null },
      });
    } else {
      // Different user reusing same endpoint (rare but possible) — reassign
      await request.server.prisma.pushSubscription.update({
        where: { id: existing.id },
        data: { userId, p256dh, auth, userAgent: request.headers["user-agent"] || null },
      });
    }
  } else {
    await request.server.prisma.pushSubscription.create({
      data: {
        userId,
        endpoint,
        p256dh,
        auth,
        userAgent: request.headers["user-agent"] || null,
      },
    });
  }

  return reply.code(201).send({ success: true });
}

// POST /push/unsubscribe — authenticated, removes push subscription
export async function unsubscribeHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const userId = request.user?.sub;
  if (!userId) {
    return reply.code(401).send({ statusCode: 401, error: "Unauthorized" });
  }

  const body = unsubscribeSchema.safeParse(request.body);
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные",
      details: body.error.flatten(),
    });
  }

  // Only delete if it belongs to this user
  await request.server.prisma.pushSubscription.deleteMany({
    where: { endpoint: body.data.endpoint, userId },
  });

  return reply.code(200).send({ success: true });
}
