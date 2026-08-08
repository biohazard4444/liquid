import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { getApp, getAdminToken, authRequest, publicRequest } from "../../../test/helpers.js";
import { prisma } from "../../../lib/prisma.js";

let adminToken: string;
const servicesToCleanup: string[] = [];
const ordersToCleanup: string[] = [];
const coldCallsToCleanup: string[] = [];

beforeAll(async () => {
  await getApp();
  adminToken = await getAdminToken();

  // Seed test data for analytics
  const svc = await prisma.service.create({
    data: {
      slug: "test-analytics-service-a",
      title: "Analytics Service A",
      summary: "Test",
      basePrice: "100.00",
      sortOrder: 0,
    },
  });
  servicesToCleanup.push(svc.id);

  const svcB = await prisma.service.create({
    data: {
      slug: "test-analytics-service-b",
      title: "Analytics Service B",
      summary: "Test",
      basePrice: "200.00",
      sortOrder: 1,
    },
  });
  servicesToCleanup.push(svcB.id);

  // Create completed orders for revenue
  const o1 = await prisma.order.create({
    data: {
      displayId: "LQ9001",
      serviceId: svc.id,
      serviceSlug: svc.slug,
      serviceTitle: svc.title,
      scheduledStart: new Date(),
      customerName: "Test",
      customerPhone: "+1000000000",
      status: "COMPLETED",
      quotedPrice: "150.00",
    },
  });
  ordersToCleanup.push(o1.id);

  const o2 = await prisma.order.create({
    data: {
      displayId: "LQ9002",
      serviceId: svc.id,
      serviceSlug: svc.slug,
      serviceTitle: svc.title,
      scheduledStart: new Date(),
      customerName: "Test",
      customerPhone: "+1000000001",
      status: "COMPLETED",
      quotedPrice: "250.00",
    },
  });
  ordersToCleanup.push(o2.id);

  const o3 = await prisma.order.create({
    data: {
      displayId: "LQ9003",
      serviceId: svcB.id,
      serviceSlug: svcB.slug,
      serviceTitle: svcB.title,
      scheduledStart: new Date(),
      customerName: "Test",
      customerPhone: "+1000000002",
      status: "COMPLETED",
      quotedPrice: "400.00",
    },
  });
  ordersToCleanup.push(o3.id);

  // Create cold calls (some successful)
  for (let i = 0; i < 5; i++) {
    const cc = await prisma.coldCall.create({
      data: { phone: `+199900000${i}`, status: "NOT_CONTACTED" },
    });
    coldCallsToCleanup.push(cc.id);
  }
  const ccSuccess = await prisma.coldCall.create({
    data: { phone: "+1999000010", status: "SUCCESSFUL" },
  });
  coldCallsToCleanup.push(ccSuccess.id);

  const ccSuccess2 = await prisma.coldCall.create({
    data: { phone: "+1999000011", status: "SUCCESSFUL" },
  });
  coldCallsToCleanup.push(ccSuccess2.id);
});

afterAll(async () => {
  await prisma.coldCallNote.deleteMany({ where: { coldCallId: { in: coldCallsToCleanup } } });
  await prisma.coldCall.deleteMany({ where: { id: { in: coldCallsToCleanup } } });
  await prisma.order.deleteMany({ where: { id: { in: ordersToCleanup } } });
  await prisma.servicePricingTier.deleteMany({ where: { serviceId: { in: servicesToCleanup } } });
  await prisma.service.deleteMany({ where: { id: { in: servicesToCleanup } } });
});

// ─── GET /admin/analytics ───────────────────────────────────────────────────

describe("GET /admin/analytics", () => {
  it("returns revenue from completed orders", async () => {
    const { status, body } = await authRequest("GET", "/api/v1/admin/analytics", adminToken);

    expect(status).toBe(200);
    expect(body.revenue).toBeDefined();
    expect(body.revenue.completedOrders).toBeGreaterThanOrEqual(3);
    expect(Number(body.revenue.total)).toBeGreaterThanOrEqual(800);
  });

  it("returns top services grouped by service", async () => {
    const { status, body } = await authRequest("GET", "/api/v1/admin/analytics", adminToken);

    expect(status).toBe(200);
    expect(Array.isArray(body.topServices)).toBe(true);
    expect(body.topServices.length).toBeGreaterThanOrEqual(2);

    const slugs = body.topServices.map((s: { slug: string }) => s.slug);
    expect(slugs).toContain("test-analytics-service-a");
    expect(slugs).toContain("test-analytics-service-b");

    // Service A should have 2 orders, B should have 1
    const svcA = body.topServices.find((s: { slug: string }) => s.slug === "test-analytics-service-a");
    expect(svcA.orderCount).toBe(2);
  });

  it("returns lead conversion rate", async () => {
    const { status, body } = await authRequest("GET", "/api/v1/admin/analytics", adminToken);

    expect(status).toBe(200);
    expect(body.leadConversion).toBeDefined();
    expect(body.leadConversion.total).toBeGreaterThanOrEqual(7);
    expect(body.leadConversion.successful).toBe(2);
    expect(typeof body.leadConversion.rate).toBe("number");
    expect(body.leadConversion.rate).toBeGreaterThan(0);
  });

  it("rejects unauthenticated requests", async () => {
    const { status } = await publicRequest("GET", "/api/v1/admin/analytics");

    expect(status).toBe(401);
  });

  it("rejects MANAGER role", async () => {
    const passwordHash = await bcrypt.hash("MgrAnalytics123!", 12);
    const manager = await prisma.user.create({
      data: {
        email: `mgr-analytics-${Date.now()}@liquid.test`,
        fullName: "Manager",
        passwordHash,
        role: "MANAGER",
        isActive: true,
      },
    });

    const login = await publicRequest("POST", "/api/v1/auth/login", {
      email: manager.email,
      password: "MgrAnalytics123!",
    });

    const { status } = await authRequest("GET", "/api/v1/admin/analytics", login.body.accessToken);
    expect(status).toBe(403);

    await prisma.user.delete({ where: { id: manager.id } });
  });
});
