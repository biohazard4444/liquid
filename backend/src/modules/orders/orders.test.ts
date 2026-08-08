import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  getApp,
  getAdminToken,
  seedService,
  cleanupAll,
  publicRequest,
} from "../../test/helpers.js";
import { prisma } from "../../lib/prisma.js";

let adminToken: string;
let serviceSlug: string;

const TOMROW = new Date(Date.now() + 86400000).toISOString();
const TOMROW_END = new Date(Date.now() + 86400000 + 3600000).toISOString();

beforeAll(async () => {
  await getApp();
  adminToken = await getAdminToken();

  const service = await prisma.service.create({
    data: {
      slug: `test-order-service-${Date.now()}`,
      title: "Order Test Cleaning",
      summary: "Service for order tests",
      basePrice: "199.99",
      currency: "RUB",
      durationMinutes: 120,
      sortOrder: 0,
    },
  });

  serviceSlug = service.slug;
});

afterAll(async () => {
  await prisma.order.deleteMany({ where: { serviceSlug: { startsWith: "test-order-" } } });
  await prisma.service.deleteMany({ where: { slug: { startsWith: "test-order-" } } });
  await cleanupAll();
});

// ─── Helpers ────────────────────────────────────────────────────────────────

function validOrderBody(overrides?: Record<string, unknown>) {
  return {
    serviceSlug,
    customerName: "Test Customer",
    customerPhone: "+15551234567",
    scheduledStart: TOMROW,
    ...overrides,
  };
}

// ─── POST /orders (Public) ──────────────────────────────────────────────────

describe("POST /orders", () => {
  it("creates an order with valid data", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/orders", validOrderBody());

    expect(status).toBe(201);
    expect(body.id).toBeDefined();
    expect(body.serviceSlug).toBe(serviceSlug);
    expect(body.serviceTitle).toBe("Order Test Cleaning");
    expect(body.customerName).toBe("Test Customer");
    expect(body.customerPhone).toBe("+15551234567");
    expect(body.status).toBe("NEW");
    expect(body.source).toBe("website");
    expect(body.quotedPrice).toBe("199.99");
    expect(body.currency).toBe("RUB");
  });

  it("saves optional fields correctly", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/orders", validOrderBody({
      propertyType: "apartment",
      areaValue: 1200,
      rooms: 3,
      bathrooms: 2,
      customerEmail: "test@example.com",
      addressLine1: "123 Main St",
      city: "Springfield",
      state: "IL",
      postalCode: "62704",
      callbackPreference: "MORNING",
    }));

    expect(status).toBe(201);
    expect(body.propertyType).toBe("apartment");
    expect(body.areaValue).toBe(1200);
    expect(body.rooms).toBe(3);
    expect(body.bathrooms).toBe(2);
    expect(body.customerEmail).toBe("test@example.com");
    expect(body.addressLine1).toBe("123 Main St");
    expect(body.city).toBe("Springfield");
    expect(body.state).toBe("IL");
    expect(body.postalCode).toBe("62704");
    expect(body.callbackPreference).toBe("MORNING");
  });

  it("returns 400 for missing required fields", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", {
      serviceSlug,
    });

    expect(status).toBe(400);
  });

  it("returns 400 for missing serviceSlug", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", {
      customerName: "Test",
      customerPhone: "+15551234567",
      scheduledStart: TOMROW,
    });

    expect(status).toBe(400);
  });

  it("returns 400 for missing customerName", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", {
      serviceSlug,
      customerPhone: "+15551234567",
      scheduledStart: TOMROW,
    });

    expect(status).toBe(400);
  });

  it("returns 400 for missing customerPhone", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", {
      serviceSlug,
      customerName: "Test",
      scheduledStart: TOMROW,
    });

    expect(status).toBe(400);
  });

  it("returns 400 for missing scheduledStart", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", {
      serviceSlug,
      customerName: "Test",
      customerPhone: "+15551234567",
    });

    expect(status).toBe(400);
  });

  it("returns 400 for non-existent service", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", validOrderBody({
      serviceSlug: "nonexistent-service",
    }));

    expect(status).toBe(404);
  });

  it("returns 400 for invalid callbackPreference", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", validOrderBody({
      callbackPreference: "INVALID",
    }));

    expect(status).toBe(400);
  });

  it("returns 400 for CUSTOM callback without start/end", async () => {
    const { status } = await publicRequest("POST", "/api/v1/orders", validOrderBody({
      callbackPreference: "CUSTOM",
    }));

    expect(status).toBe(400);
  });

  it("accepts CUSTOM callback with valid start/end", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/orders", validOrderBody({
      callbackPreference: "CUSTOM",
      callbackStart: TOMROW,
      callbackEnd: TOMROW_END,
    }));

    expect(status).toBe(201);
    expect(body.callbackPreference).toBe("CUSTOM");
  });

  it("serializes dates as ISO strings", async () => {
    const { body } = await publicRequest("POST", "/api/v1/orders", validOrderBody());

    expect(typeof body.scheduledStart).toBe("string");
    expect(body.scheduledStart).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(typeof body.createdAt).toBe("string");
  });

  it("serializes Decimal quotedPrice as string", async () => {
    const { body } = await publicRequest("POST", "/api/v1/orders", validOrderBody());

    expect(typeof body.quotedPrice).toBe("string");
    expect(body.quotedPrice).toBe("199.99");
  });

  it("allows optional fields to be empty strings (coerced to undefined)", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/orders", {
      serviceSlug,
      customerName: "Test",
      customerPhone: "+15551234567",
      scheduledStart: TOMROW,
      customerEmail: "",
      propertyType: "",
    });

    expect(status).toBe(201);
    expect(body.customerEmail).toBeNull();
    expect(body.propertyType).toBeNull();
  });
});
