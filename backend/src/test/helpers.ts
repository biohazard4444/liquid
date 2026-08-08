import "dotenv/config";
import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { buildApp } from "../app.js";
import { prisma } from "../lib/prisma.js";

const TEST_ADMIN_EMAIL = "test-admin@liquid.test";
const TEST_ADMIN_PASSWORD = "TestPassword123!";
const TEST_ADMIN_NAME = "Test Admin";

let app: FastifyInstance;

export async function getApp(): Promise<FastifyInstance> {
  if (!app) {
    app = await buildApp();
  }
  return app;
}

/**
 * Seed an admin user and return a JWT access token via the login endpoint.
 * Re-creates the user on failure (handles shared DB across parallel tests).
 */
export async function getAdminToken(): Promise<string> {
  const passwordHash = await bcrypt.hash(TEST_ADMIN_PASSWORD, 12);

  await prisma.user.upsert({
    where: { email: TEST_ADMIN_EMAIL },
    update: { passwordHash, role: "ADMIN", isActive: true },
    create: {
      email: TEST_ADMIN_EMAIL,
      fullName: TEST_ADMIN_NAME,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  const instance = await getApp();
  const response = await instance.inject({
    method: "POST",
    url: "/api/v1/auth/login",
    payload: {
      email: TEST_ADMIN_EMAIL,
      password: TEST_ADMIN_PASSWORD,
    },
  });

  // If login failed (e.g., user was deleted by another test's cleanup), recreate and retry
  if (response.statusCode !== 200) {
    await prisma.user.upsert({
      where: { email: TEST_ADMIN_EMAIL },
      update: { passwordHash, role: "ADMIN", isActive: true },
      create: {
        email: TEST_ADMIN_EMAIL,
        fullName: TEST_ADMIN_NAME,
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
    });

    const retry = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: {
        email: TEST_ADMIN_EMAIL,
        password: TEST_ADMIN_PASSWORD,
      },
    });

    return retry.json().accessToken;
  }

  return response.json().accessToken;
}

/**
 * Seed a service and return its ID. Useful for FK references.
 */
export async function seedService(): Promise<string> {
  const slug = `test-service-${Date.now()}`;

  const service = await prisma.service.create({
    data: {
      slug,
      title: "Test Cleaning",
      summary: "A test cleaning service",
      basePrice: "100.00",
      currency: "RUB",
      durationMinutes: 120,
      sortOrder: 0,
    },
  });

  return service.id;
}

/**
 * Clean up cold call test data.
 */
export async function cleanupColdCalls(): Promise<void> {
  await prisma.coldCallNote.deleteMany();
  await prisma.coldCall.deleteMany();
}

/**
 * Clean up all test data (respects FK order).
 */
export async function cleanupAll(): Promise<void> {
  await cleanupColdCalls();
  await prisma.order.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.servicePricingTier.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();
}

/**
 * Helper to make authenticated requests.
 */
export async function authRequest(
  method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT",
  url: string,
  token: string,
  body?: Record<string, unknown>
) {
  const instance = await getApp();
  const response = await instance.inject({
    method,
    url,
    headers: {
      authorization: `Bearer ${token}`,
    },
    payload: body !== undefined ? JSON.stringify(body) : undefined,
    ...(body !== undefined ? { headers: { "content-type": "application/json", authorization: `Bearer ${token}` } } : {}),
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parsedBody: any;
  try {
    parsedBody = response.json();
  } catch {
    parsedBody = {};
  }

  return {
    status: response.statusCode,
    body: parsedBody,
  };
}

/**
 * Helper to make unauthenticated requests.
 */
export async function publicRequest(
  method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT",
  url: string,
  body?: Record<string, unknown>
) {
  const instance = await getApp();
  const response = await instance.inject({
    method,
    url,
    payload: body !== undefined ? JSON.stringify(body) : undefined,
    ...(body !== undefined ? { headers: { "content-type": "application/json" } } : {}),
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parsedBody: any;
  try {
    parsedBody = response.json();
  } catch {
    parsedBody = {};
  }

  return {
    status: response.statusCode,
    body: parsedBody,
  };
}
