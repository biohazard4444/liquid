import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import {
  getApp,
  getAdminToken,
  seedService,
  authRequest,
  publicRequest,
} from "../../test/helpers.js";
import { prisma } from "../../lib/prisma.js";

const TEST_EMAIL = "test-admin@liquid.test";
const TEST_PASSWORD = "TestPassword123!";

beforeAll(async () => {
  await getApp();
  await getAdminToken();
  await seedService();
});

afterAll(async () => {
  await prisma.refreshToken.deleteMany();
});

// ─── POST /auth/login ───────────────────────────────────────────────────────

describe("POST /auth/login", () => {
  it("returns access token and user on valid credentials", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/auth/login", {
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    });

    expect(status).toBe(200);
    expect(body.accessToken).toBeDefined();
    expect(typeof body.accessToken).toBe("string");
    expect(body.user.email).toBe(TEST_EMAIL);
    expect(body.user.role).toBe("ADMIN");
    expect(body.user.passwordHash).toBeUndefined();
  });

  it("returns 401 for wrong password", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/auth/login", {
      email: TEST_EMAIL,
      password: "WrongPassword123!",
    });

    expect(status).toBe(401);
    expect(body.message).toBe("Invalid email or password");
  });

  it("returns 401 for non-existent email", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/auth/login", {
      email: "nonexistent@liquid.test",
      password: "SomePassword123!",
    });

    expect(status).toBe(401);
    expect(body.message).toBe("Invalid email or password");
  });

  it("returns 401 for inactive user", async () => {
    const passwordHash = await bcrypt.hash("InactivePass123!", 12);
    await prisma.user.upsert({
      where: { email: "inactive@liquid.test" },
      update: { isActive: false, passwordHash },
      create: {
        email: "inactive@liquid.test",
        fullName: "Inactive User",
        passwordHash,
        role: "MANAGER",
        isActive: false,
      },
    });

    const { status, body } = await publicRequest("POST", "/api/v1/auth/login", {
      email: "inactive@liquid.test",
      password: "InactivePass123!",
    });

    expect(status).toBe(401);
    expect(body.message).toBe("Invalid email or password");

    await prisma.user.delete({ where: { email: "inactive@liquid.test" } });
  });

  it("returns 400 for missing email", async () => {
    const { status } = await publicRequest("POST", "/api/v1/auth/login", {
      password: TEST_PASSWORD,
    });

    expect(status).toBe(400);
  });

  it("returns 400 for missing password", async () => {
    const { status } = await publicRequest("POST", "/api/v1/auth/login", {
      email: TEST_EMAIL,
    });

    expect(status).toBe(400);
  });

  it("returns 400 for invalid email format", async () => {
    const { status } = await publicRequest("POST", "/api/v1/auth/login", {
      email: "not-an-email",
      password: TEST_PASSWORD,
    });

    expect(status).toBe(400);
  });

  it("sets refreshToken cookie on successful login", async () => {
    const instance = await getApp();
    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });

    const cookies = response.cookies;
    const refreshCookie = cookies.find((c) => c.name === "refreshToken");
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie!.httpOnly).toBe(true);
  });
});

// ─── POST /auth/refresh ─────────────────────────────────────────────────────

describe("POST /auth/refresh", () => {
  it("returns new access token with valid refresh cookie", async () => {
    const instance = await getApp();

    // Login to get refresh cookie
    const loginRes = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });

    const refreshCookie = loginRes.cookies.find((c) => c.name === "refreshToken");
    expect(refreshCookie).toBeDefined();

    // Use refresh cookie to get new access token
    const refreshRes = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      headers: {
        cookie: `refreshToken=${refreshCookie!.value}`,
      },
    });

    const body = refreshRes.json();
    expect(refreshRes.statusCode).toBe(200);
    expect(body.accessToken).toBeDefined();
    expect(typeof body.accessToken).toBe("string");
    expect(body.user.email).toBe(TEST_EMAIL);
  });

  it("returns 401 without refresh cookie", async () => {
    const { status, body } = await publicRequest("POST", "/api/v1/auth/refresh");

    expect(status).toBe(401);
    expect(body.message).toContain("Refresh token is missing");
  });

  it("returns 401 with invalid refresh token", async () => {
    const instance = await getApp();
    const response = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      headers: {
        cookie: "refreshToken=invalid-token-value",
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it("rotates refresh token on successful refresh", async () => {
    const instance = await getApp();

    // Login
    const loginRes = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });

    const cookie1 = loginRes.cookies.find((c) => c.name === "refreshToken")!.value;

    // First refresh
    const refresh1 = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      headers: { cookie: `refreshToken=${cookie1}` },
    });

    const cookie2 = refresh1.cookies.find((c) => c.name === "refreshToken")!.value;

    // Second refresh with new cookie
    const refresh2 = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      headers: { cookie: `refreshToken=${cookie2}` },
    });

    expect(refresh2.statusCode).toBe(200);
    expect(refresh2.json().accessToken).toBeDefined();
  });
});

// ─── POST /auth/logout ──────────────────────────────────────────────────────

describe("POST /auth/logout", () => {
  it("revokes refresh token and clears cookie", async () => {
    const instance = await getApp();

    // Login
    const loginRes = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });

    const cookie = loginRes.cookies.find((c) => c.name === "refreshToken")!.value;

    // Logout
    const logoutRes = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { cookie: `refreshToken=${cookie}` },
    });

    expect(logoutRes.statusCode).toBe(200);
    expect(logoutRes.json().message).toBe("Logged out successfully");

    // Refresh with old token should fail
    const refreshRes = await instance.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      headers: { cookie: `refreshToken=${cookie}` },
    });

    expect(refreshRes.statusCode).toBe(401);
  });

  it("is idempotent — returns 200 even without cookie", async () => {
    const { status } = await publicRequest("POST", "/api/v1/auth/logout");

    expect(status).toBe(200);
  });
});

// ─── JWT Auth Guard ─────────────────────────────────────────────────────────

describe("JWT Auth Guard", () => {
  it("rejects request without token", async () => {
    const instance = await getApp();
    const response = await instance.inject({
      method: "GET",
      url: "/api/v1/admin/services",
    });

    expect(response.statusCode).toBe(401);
  });

  it("rejects request with invalid token", async () => {
    const { status } = await authRequest(
      "GET",
      "/api/v1/admin/services",
      "invalid.jwt.token"
    );

    expect(status).toBe(401);
  });

  it("accepts request with valid token", async () => {
    const token = await getAdminToken();
    const { status } = await authRequest("GET", "/api/v1/admin/services", token);

    expect(status).toBe(200);
  });
});
