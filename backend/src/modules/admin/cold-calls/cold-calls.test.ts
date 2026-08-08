import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import {
  getApp,
  getAdminToken,
  seedService,
  cleanupColdCalls,
  authRequest,
} from "../../../test/helpers.js";
import { prisma } from "../../../lib/prisma.js";

let token: string;
let serviceId: string;
let seededServiceSlug: string;

beforeAll(async () => {
  await getApp();
  token = await getAdminToken();
  serviceId = await seedService();
  const svc = await prisma.service.findUnique({ where: { id: serviceId }, select: { slug: true } });
  seededServiceSlug = svc?.slug ?? "";
});

afterAll(async () => {
  await cleanupColdCalls();
  await prisma.servicePricingTier.deleteMany({ where: { serviceId } });
  await prisma.service.deleteMany({ where: { slug: { startsWith: "test-service-" } } });
});

beforeEach(async () => {
  await cleanupColdCalls();
});

// ─── Seed Helpers ───────────────────────────────────────────────────────────

async function createColdCall(overrides?: Record<string, unknown>) {
  const { body } = await authRequest("POST", "/api/v1/admin/cold-calls", token, {
    phone: "+15551234567",
    contactName: "Jane Doe",
    companyName: "Acme Corp",
    source: "website",
    ...overrides,
  });
  return body;
}

// ─── POST /admin/cold-calls ─────────────────────────────────────────────────

describe("POST /admin/cold-calls", () => {
  it("creates a cold call with valid data", async () => {
    const { status, body } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls",
      token,
      {
        phone: "+15551234567",
        contactName: "Jane Doe",
        companyName: "Acme Corp",
        email: "jane@acme.com",
        source: "website",
      }
    );

    expect(status).toBe(201);
    expect(body.id).toBeDefined();
    expect(body.phone).toBe("+15551234567");
    expect(body.contactName).toBe("Jane Doe");
    expect(body.companyName).toBe("Acme Corp");
    expect(body.email).toBe("jane@acme.com");
    expect(body.source).toBe("website");
    expect(body.status).toBe("NOT_CONTACTED");
  });

  it("creates a cold call with optional service reference", async () => {
    const { status, body } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls",
      token,
      {
        phone: "+15559876543",
        contactName: "Bob Smith",
        potentialServiceId: serviceId,
      }
    );

    expect(status).toBe(201);
    expect(body.potentialService).toBeDefined();
    expect(body.potentialService.id).toBe(serviceId);
  });

  it("returns 400 for missing phone", async () => {
    const { status, body } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls",
      token,
      {
        contactName: "Jane Doe",
      }
    );

    expect(status).toBe(400);
    expect(body.error).toBe("Bad Request");
  });

  it("returns 400 for invalid service ID", async () => {
    const { status } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls",
      token,
      {
        phone: "+15551234567",
        potentialServiceId: "00000000-0000-0000-0000-000000000000",
      }
    );

    expect(status).toBe(400);
  });

  it("returns 401 without auth token", async () => {
    const instance = await getApp();
    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/admin/cold-calls",
      payload: { phone: "+15551234567" },
    });

    expect(response.statusCode).toBe(401);
  });
});

// ─── GET /admin/cold-calls ──────────────────────────────────────────────────

describe("GET /admin/cold-calls", () => {
  it("returns empty list when no cold calls exist", async () => {
    const { status, body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls",
      token
    );

    expect(status).toBe(200);
    expect(body.data).toEqual([]);
    expect(body.meta.total).toBe(0);
  });

  it("returns paginated results", async () => {
    await createColdCall({ phone: "+15550000001" });
    await createColdCall({ phone: "+15550000002" });
    await createColdCall({ phone: "+15550000003" });

    const { status, body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls?limit=2&page=1",
      token
    );

    expect(status).toBe(200);
    expect(body.data).toHaveLength(2);
    expect(body.meta.total).toBe(3);
    expect(body.meta.totalPages).toBe(2);
  });

  it("filters by status", async () => {
    await createColdCall({ phone: "+15550000001" });
    const created = await createColdCall({ phone: "+15550000002" });

    await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${created.id}/status`,
      token,
      { status: "IN_PROGRESS" }
    );

    const { status, body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls?status=IN_PROGRESS",
      token
    );

    expect(status).toBe(200);
    expect(body.data).toHaveLength(1);
    expect(body.data[0].status).toBe("IN_PROGRESS");
  });

  it("returns 401 without auth token", async () => {
    const instance = await getApp();
    const response = await instance.inject({
      method: "GET",
      url: "/api/v1/admin/cold-calls",
    });

    expect(response.statusCode).toBe(401);
  });
});

// ─── GET /admin/cold-calls/stats ────────────────────────────────────────────

describe("GET /admin/cold-calls/stats", () => {
  it("returns zeroed stats when no cold calls exist", async () => {
    const { status, body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls/stats",
      token
    );

    expect(status).toBe(200);
    expect(body.total).toBe(0);
    expect(body.byStatus.NOT_CONTACTED).toBe(0);
    expect(body.byStatus.IN_PROGRESS).toBe(0);
    expect(body.byStatus.DECLINED).toBe(0);
    expect(body.byStatus.SUCCESSFUL).toBe(0);
    expect(body.byStatus.CALL_BACK).toBe(0);
    expect(body.upcomingFollowUps).toBe(0);
    expect(body.unassigned).toBe(0);
  });

  it("returns correct counts by status", async () => {
    await createColdCall({ phone: "+15550000001" });
    await createColdCall({ phone: "+15550000002" });
    const third = await createColdCall({ phone: "+15550000003" });

    await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${third.id}/status`,
      token,
      { status: "IN_PROGRESS" }
    );

    const { status, body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls/stats",
      token
    );

    expect(status).toBe(200);
    expect(body.total).toBe(3);
    expect(body.byStatus.NOT_CONTACTED).toBe(2);
    expect(body.byStatus.IN_PROGRESS).toBe(1);
  });

  it("counts upcoming follow-ups", async () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    await createColdCall({ phone: "+15550000001", nextFollowUpAt: future });
    await createColdCall({ phone: "+15550000002" });

    const { body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls/stats",
      token
    );

    expect(body.upcomingFollowUps).toBe(1);
  });

  it("counts unassigned leads", async () => {
    await createColdCall({ phone: "+15550000001" });
    await createColdCall({ phone: "+15550000002" });

    const { body } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls/stats",
      token
    );

    expect(body.unassigned).toBe(2);
  });
});

// ─── GET /admin/cold-calls/:id ──────────────────────────────────────────────

describe("GET /admin/cold-calls/:id", () => {
  it("returns a single cold call with notes", async () => {
    const created = await createColdCall();
    await authRequest(
      "POST",
      `/api/v1/admin/cold-calls/${created.id}/notes`,
      token,
      { body: "First contact attempt" }
    );

    const { status, body } = await authRequest(
      "GET",
      `/api/v1/admin/cold-calls/${created.id}`,
      token
    );

    expect(status).toBe(200);
    expect(body.id).toBe(created.id);
    expect(body.notes).toHaveLength(1);
    expect(body.notes[0].body).toBe("First contact attempt");
  });

  it("returns 404 for non-existent ID", async () => {
    const { status } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls/00000000-0000-0000-0000-000000000000",
      token
    );

    expect(status).toBe(404);
  });

  it("returns 400 for invalid UUID", async () => {
    const { status } = await authRequest(
      "GET",
      "/api/v1/admin/cold-calls/not-a-uuid",
      token
    );

    expect(status).toBe(400);
  });
});

// ─── PATCH /admin/cold-calls/:id ────────────────────────────────────────────

describe("PATCH /admin/cold-calls/:id", () => {
  it("updates cold call fields", async () => {
    const created = await createColdCall();

    const { status, body } = await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${created.id}`,
      token,
      {
        contactName: "Updated Name",
        email: "updated@example.com",
      }
    );

    expect(status).toBe(200);
    expect(body.contactName).toBe("Updated Name");
    expect(body.email).toBe("updated@example.com");
    expect(body.phone).toBe("+15551234567"); // unchanged
  });

  it("returns 400 with empty body", async () => {
    const created = await createColdCall();

    const { status } = await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${created.id}`,
      token,
      {}
    );

    expect(status).toBe(400);
  });

  it("returns 404 for non-existent ID", async () => {
    const { status } = await authRequest(
      "PATCH",
      "/api/v1/admin/cold-calls/00000000-0000-0000-0000-000000000000",
      token,
      { contactName: "Nope" }
    );

    expect(status).toBe(404);
  });
});

// ─── PATCH /admin/cold-calls/:id/status ─────────────────────────────────────

describe("PATCH /admin/cold-calls/:id/status", () => {
  it("transitions status", async () => {
    const created = await createColdCall();

    const { status, body } = await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${created.id}/status`,
      token,
      { status: "IN_PROGRESS" }
    );

    expect(status).toBe(200);
    expect(body.status).toBe("IN_PROGRESS");
  });

  it("sets nextFollowUpAt when transitioning", async () => {
    const created = await createColdCall();
    const followUp = new Date(Date.now() + 86400000).toISOString();

    const { status, body } = await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${created.id}/status`,
      token,
      {
        status: "CALL_BACK",
        nextFollowUpAt: followUp,
      }
    );

    expect(status).toBe(200);
    expect(body.status).toBe("CALL_BACK");
    expect(body.nextFollowUpAt).toBe(followUp);
  });

  it("returns 400 for invalid status value", async () => {
    const created = await createColdCall();

    const { status } = await authRequest(
      "PATCH",
      `/api/v1/admin/cold-calls/${created.id}/status`,
      token,
      { status: "INVALID_STATUS" }
    );

    expect(status).toBe(400);
  });
});

// ─── POST /admin/cold-calls/:id/notes ───────────────────────────────────────

describe("POST /admin/cold-calls/:id/notes", () => {
  it("creates a note on a cold call", async () => {
    const created = await createColdCall();

    const { status, body } = await authRequest(
      "POST",
      `/api/v1/admin/cold-calls/${created.id}/notes`,
      token,
      { body: "Called and left voicemail" }
    );

    expect(status).toBe(201);
    expect(body.id).toBeDefined();
    expect(body.body).toBe("Called and left voicemail");
    expect(body.manager).toBeDefined();
    expect(body.manager.fullName).toBe("Test Admin");
  });

  it("returns 400 for empty note body", async () => {
    const created = await createColdCall();

    const { status } = await authRequest(
      "POST",
      `/api/v1/admin/cold-calls/${created.id}/notes`,
      token,
      { body: "" }
    );

    expect(status).toBe(400);
  });

  it("returns 404 for non-existent cold call", async () => {
    const { status } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls/00000000-0000-0000-0000-000000000000/notes",
      token,
      { body: "Note" }
    );

    expect(status).toBe(404);
  });

  it("appends notes in reverse chronological order", async () => {
    const created = await createColdCall();

    await authRequest(
      "POST",
      `/api/v1/admin/cold-calls/${created.id}/notes`,
      token,
      { body: "First note" }
    );
    await authRequest(
      "POST",
      `/api/v1/admin/cold-calls/${created.id}/notes`,
      token,
      { body: "Second note" }
    );

    const { body } = await authRequest(
      "GET",
      `/api/v1/admin/cold-calls/${created.id}`,
      token
    );

    expect(body.notes).toHaveLength(2);
    expect(body.notes[0].body).toBe("Second note");
    expect(body.notes[1].body).toBe("First note");
  });
});

// ─── POST /admin/cold-calls/import ──────────────────────────────────────────

describe("POST /admin/cold-calls/import", () => {
  it("imports multiple cold calls", async () => {
    const { status, body } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls/import",
      token,
      {
        rows: [
          { phone: "+15550000001", contactName: "Import One" },
          { phone: "+15550000002", contactName: "Import Two" },
          { phone: "+15550000003", contactName: "Import Three" },
        ],
      }
    );

    expect(status).toBe(201);
    expect(body.created).toBe(3);
    expect(body.skipped).toBe(0);
  });

  it("returns 400 for empty rows", async () => {
    const { status } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls/import",
      token,
      { rows: [] }
    );

    expect(status).toBe(400);
  });

  it("returns 400 for rows with invalid data", async () => {
    const { status } = await authRequest(
      "POST",
      "/api/v1/admin/cold-calls/import",
      token,
      {
        rows: [
          { contactName: "Missing phone" },
        ],
      }
    );

    expect(status).toBe(400);
  });
});
