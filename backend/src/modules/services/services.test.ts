import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import {
  getApp,
  getAdminToken,
  seedService,
  authRequest,
  publicRequest,
} from "../../test/helpers.js";
import { prisma } from "../../lib/prisma.js";

let adminToken: string;
let seededServiceId: string;

beforeAll(async () => {
  await getApp();
  adminToken = await getAdminToken();
  seededServiceId = await seedService();
});

afterAll(async () => {
  await prisma.servicePricingTier.deleteMany();
  await prisma.service.deleteMany({ where: { slug: { startsWith: "test-services-" } } });
});

beforeEach(async () => {
  await prisma.servicePricingTier.deleteMany({ where: { service: { slug: { startsWith: "test-services-" } } } });
  await prisma.service.deleteMany({ where: { slug: { startsWith: "test-services-" } } });
});

// ─── Seed Helper ────────────────────────────────────────────────────────────

async function createTestService(overrides?: Record<string, unknown>) {
  const slug = `test-services-${Date.now()}`;
  const service = await prisma.service.create({
    data: {
      slug,
      title: "Test Cleaning Service",
      summary: "A test cleaning service",
      basePrice: "150.00",
      currency: "RUB",
      durationMinutes: 180,
      sortOrder: 0,
      isActive: true,
      ...overrides,
    },
  });
  return service;
}

// ─── GET /services (Public) ─────────────────────────────────────────────────

describe("GET /services", () => {
  it("returns only active services", async () => {
    const active = await createTestService({ slug: "test-services-active", isActive: true });
    await createTestService({ slug: "test-services-inactive", isActive: false });

    const { status, body } = await publicRequest("GET", "/api/v1/services");

    expect(status).toBe(200);
    expect(Array.isArray(body)).toBe(true);

    const slugs = body.map((s: { slug: string }) => s.slug);
    expect(slugs).toContain("test-services-active");
    expect(slugs).not.toContain("test-services-inactive");

    await prisma.service.delete({ where: { id: active.id } });
  });

  it("returns services sorted by sortOrder then title", async () => {
    const s1 = await createTestService({ slug: "test-services-b", sortOrder: 20 });
    const s2 = await createTestService({ slug: "test-services-a", sortOrder: 10 });

    const { body } = await publicRequest("GET", "/api/v1/services");

    const testSlugs = body
      .filter((s: { slug: string }) => s.slug.startsWith("test-services-"))
      .map((s: { slug: string }) => s.slug);

    expect(testSlugs[0]).toBe("test-services-a");
    expect(testSlugs[1]).toBe("test-services-b");

    await prisma.service.deleteMany({ where: { slug: { startsWith: "test-services-" } } });
  });

  it("includes pricing tiers", async () => {
    const service = await createTestService({ slug: "test-services-tiers" });
    await prisma.servicePricingTier.create({
      data: {
        serviceId: service.id,
        label: "Standard",
        price: "150.00",
        unit: "visit",
        sortOrder: 10,
      },
    });

    const { body } = await publicRequest("GET", "/api/v1/services");
    const found = body.find((s: { slug: string }) => s.slug === "test-services-tiers");

    expect(found).toBeDefined();
    expect(found.tiers).toHaveLength(1);
    expect(found.tiers[0].label).toBe("Standard");

    await prisma.servicePricingTier.deleteMany({ where: { serviceId: service.id } });
    await prisma.service.delete({ where: { id: service.id } });
  });
});

// ─── GET /services/:slug (Public) ───────────────────────────────────────────

describe("GET /services/:slug", () => {
  it("returns a service by slug", async () => {
    const service = await createTestService({ slug: "test-services-findme" });

    const { status, body } = await publicRequest("GET", "/api/v1/services/test-services-findme");

    expect(status).toBe(200);
    expect(body.slug).toBe("test-services-findme");
    expect(body.title).toBe("Test Cleaning Service");

    await prisma.service.delete({ where: { id: service.id } });
  });

  it("returns 404 for non-existent slug", async () => {
    const { status } = await publicRequest("GET", "/api/v1/services/nonexistent-slug");

    expect(status).toBe(404);
  });

  it("does not return inactive services", async () => {
    const service = await createTestService({ slug: "test-services-hidden", isActive: false });

    const { status } = await publicRequest("GET", "/api/v1/services/test-services-hidden");

    expect(status).toBe(404);

    await prisma.service.delete({ where: { id: service.id } });
  });
});

// ─── Admin Services CRUD ────────────────────────────────────────────────────

describe("Admin Services CRUD", () => {
  // ─── GET /admin/services ────────────────────────────────────────────────

  it("GET /admin/services returns all services including inactive", async () => {
    const active = await createTestService({ slug: "test-services-active2", isActive: true });
    const inactive = await createTestService({ slug: "test-services-inactive2", isActive: false });

    const { status, body } = await authRequest("GET", "/api/v1/admin/services", adminToken);

    expect(status).toBe(200);
    expect(Array.isArray(body)).toBe(true);

    const slugs = body.map((s: { slug: string }) => s.slug);
    expect(slugs).toContain("test-services-active2");
    expect(slugs).toContain("test-services-inactive2");

    await prisma.service.deleteMany({ where: { slug: { startsWith: "test-services-" } } });
  });

  // ─── POST /admin/services ──────────────────────────────────────────────

  it("POST /admin/services creates a new service", async () => {
    const { status, body } = await authRequest("POST", "/api/v1/admin/services", adminToken, {
      slug: "test-services-new",
      title: "New Service",
      summary: "A brand new service",
      basePrice: 200,
    });

    expect(status).toBe(201);
    expect(body.slug).toBe("test-services-new");
    expect(body.title).toBe("New Service");
    expect(body.basePrice).toBe("200");
    expect(body.id).toBeDefined();

    await prisma.service.delete({ where: { slug: "test-services-new" } });
  });

  it("POST /admin/services returns 409 for duplicate slug", async () => {
    await createTestService({ slug: "test-services-dup" });

    const { status } = await authRequest("POST", "/api/v1/admin/services", adminToken, {
      slug: "test-services-dup",
      title: "Duplicate",
      summary: "Duplicate slug",
      basePrice: 100,
    });

    expect(status).toBe(409);

    await prisma.service.deleteMany({ where: { slug: { startsWith: "test-services-" } } });
  });

  it("POST /admin/services returns 400 for missing fields", async () => {
    const { status } = await authRequest("POST", "/api/v1/admin/services", adminToken, {
      title: "Missing slug",
    });

    expect(status).toBe(400);
  });

  // ─── GET /admin/services/:id ───────────────────────────────────────────

  it("GET /admin/services/:id returns a service", async () => {
    const service = await createTestService({ slug: "test-services-getbyid" });

    const { status, body } = await authRequest(
      "GET",
      `/api/v1/admin/services/${service.id}`,
      adminToken
    );

    expect(status).toBe(200);
    expect(body.id).toBe(service.id);
    expect(body.slug).toBe("test-services-getbyid");

    await prisma.service.delete({ where: { id: service.id } });
  });

  // ─── PATCH /admin/services/:id ─────────────────────────────────────────

  it("PATCH /admin/services/:id updates fields", async () => {
    const service = await createTestService({ slug: "test-services-update" });

    const { status, body } = await authRequest(
      "PATCH",
      `/api/v1/admin/services/${service.id}`,
      adminToken,
      { title: "Updated Title", basePrice: 250 }
    );

    expect(status).toBe(200);
    expect(body.title).toBe("Updated Title");
    expect(body.basePrice).toBe("250");

    await prisma.service.delete({ where: { id: service.id } });
  });

  it("PATCH /admin/services/:id returns 400 for empty body", async () => {
    const service = await createTestService({ slug: "test-services-emptyupdate" });

    const { status } = await authRequest(
      "PATCH",
      `/api/v1/admin/services/${service.id}`,
      adminToken,
      {}
    );

    expect(status).toBe(400);

    await prisma.service.delete({ where: { id: service.id } });
  });

  // ─── DELETE /admin/services/:id ────────────────────────────────────────

  it("DELETE /admin/services/:id removes the service", async () => {
    const service = await createTestService({ slug: "test-services-delete" });

    const { status } = await authRequest(
      "DELETE",
      `/api/v1/admin/services/${service.id}`,
      adminToken
    );

    expect(status).toBe(204);

    const deleted = await prisma.service.findUnique({ where: { id: service.id } });
    expect(deleted).toBeNull();
  });
});

// ─── Admin Role Guard ───────────────────────────────────────────────────────

describe("Admin Services Role Guard", () => {
  it("rejects MANAGER role on admin-only routes", async () => {
    const passwordHash = await bcrypt.hash("ManagerPass123!", 12);
    const manager = await prisma.user.create({
      data: {
        email: "manager-role-test@liquid.test",
        fullName: "Manager User",
        passwordHash,
        role: "MANAGER",
        isActive: true,
      },
    });

    const loginRes = await publicRequest("POST", "/api/v1/auth/login", {
      email: "manager-role-test@liquid.test",
      password: "ManagerPass123!",
    });

    const managerToken = loginRes.body.accessToken;
    expect(managerToken).toBeDefined();

    const { status } = await authRequest("GET", "/api/v1/admin/services", managerToken);

    expect(status).toBe(403);

    await prisma.user.delete({ where: { id: manager.id } });
  });
});
