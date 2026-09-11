import type { FastifyReply, FastifyRequest } from "fastify";
import { config } from "../../config/env.js";
import { API_PREFIX, REFRESH_TOKEN_TTL_SECONDS, ACCESS_TOKEN_TTL_SECONDS } from "../../config/constants.js";
import { loginBodySchema } from "./auth.schema.js";
import {
  cleanupRefreshTokens,
  compareDummy,
  createRefreshToken,
  findUserByEmail,
  findValidRefreshToken,
  omitPassword,
  revokeRefreshToken,
  rotateRefreshToken,
  verifyPassword,
} from "./auth.service.js";

// ─── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Shared cookie options for the refresh-token cookie.
 *
 * Setting `path: "/api/v1/auth"` restricts the cookie to auth-related endpoints
 * only, reducing the attack surface if an XSS vector is ever found in another
 * part of the app.
 */
const IS_SECURE_COOKIE = config.NODE_ENV === "production";

const REFRESH_COOKIE_OPTIONS = {
  path: `${API_PREFIX}/auth`,
  httpOnly: true,
  secure: IS_SECURE_COOKIE,
  sameSite: "lax" as const,
  maxAge: REFRESH_TOKEN_TTL_SECONDS,
};

const ACCESS_COOKIE_OPTIONS = {
  path: "/",
  httpOnly: true,
  secure: IS_SECURE_COOKIE,
  sameSite: "lax" as const,
  maxAge: ACCESS_TOKEN_TTL_SECONDS,
};

/**
 * Clears the refresh-token cookie by setting its expiry to the past.
 */
function clearRefreshCookie(reply: FastifyReply) {
  void reply.clearCookie("refreshToken", {
    path: REFRESH_COOKIE_OPTIONS.path,
    secure: REFRESH_COOKIE_OPTIONS.secure,
    httpOnly: true,
    sameSite: "lax",
  });
}

// ─── Handlers ───────────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/login
 *
 * Authenticates a user with email + password and returns a signed JWT
 * access token plus an httpOnly refresh-token cookie.
 *
 * Security properties:
 * - Input is validated with Zod before touching the database.
 * - If the email is not found, `compareDummy()` burns the same bcrypt
 *   CPU time as a real password verification (timing-attack mitigation).
 * - Both "user not found" and "wrong password" return the identical
 *   401 message so an attacker cannot distinguish the two cases.
 * - Inactive users also receive the generic 401.
 * - Refresh tokens are hashed (SHA-256) before storage; the raw token is
 *   only ever stored client-side in the httpOnly cookie.
 */
export async function loginHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  // ── 1. Validate request body ──────────────────────────────────────────
  const body = loginBodySchema.safeParse(request.body);

  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные для входа",
      details: body.error.flatten(),
    });
  }

  // ── 2. Look up user by email ──────────────────────────────────────────
  const user = await findUserByEmail(request.server.prisma, body.data.email);

  if (!user) {
    // Burn CPU time so the response timing is indistinguishable from a
    // real password-verification attempt.  This prevents attackers from
    // enumerating valid emails by measuring how fast we reply.
    await compareDummy(body.data.password);
    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Неверный email или пароль",
    });
  }

  // ── 3. Check account is active ────────────────────────────────────────
  if (!user.isActive) {
    // Return the same generic message so an attacker cannot distinguish
    // "email not found" from "account disabled".
    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Неверный email или пароль",
    });
  }

  // ── 4. Verify password ───────────────────────────────────────────────
  const valid = await verifyPassword(body.data.password, user.passwordHash);

  if (!valid) {
    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Неверный email или пароль",
    });
  }

  // ── 5. Sign access token (default 15 min expiry from authenticate.ts) ─
  const accessToken = await reply.jwtSign({
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });

  // ── 6. Persist refresh token & set cookie ─────────────────────────────
  const refreshToken = await createRefreshToken(request.server.prisma, user.id);

  void reply.setCookie("refreshToken", refreshToken, REFRESH_COOKIE_OPTIONS);

  // ── 6b. Set access token as httpOnly cookie ──────────────────────────
  void reply.setCookie("accessToken", accessToken, ACCESS_COOKIE_OPTIONS);

  // ── 7. Update last-login timestamp (fire-and-forget, non-critical) ────
  request.server.prisma.user
    .update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })
    .catch((err) =>
      request.log.warn({ err, userId: user.id }, "Failed to update lastLoginAt"),
    );

  // ── 7b. Cleanup expired/revoked tokens (fire-and-forget) ────────────
  cleanupRefreshTokens(request.server.prisma)
    .catch((err) => request.log.warn({ err }, "Failed to cleanup refresh tokens"));

  // ── 8. Respond with access token and safe user object ─────────────────
  return reply.code(200).send({
    accessToken,
    user: omitPassword(user),
  });
}

/**
 * POST /api/v1/auth/refresh
 *
 * Accepts the refresh-token from the httpOnly cookie, validates it against
 * the database, performs a secure token rotation (revoke old → issue new),
 * and returns a fresh short-lived access token.
 *
 * Security properties:
 * - The old refresh token is revoked atomically with creating the new one
 *   (Prisma transaction), so a stolen token can only be used once.
 * - If the cookie is missing, invalid, expired, or revoked, the response
 *   clears the cookie on the client and returns 401.
 * - The new refresh token cookie inherits the full 7-day TTL (sliding
 *   session pattern).
 */
export async function refreshHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const rawToken = request.cookies.refreshToken;

  if (!rawToken) {
    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Токен обновления отсутствует. Войдите снова.",
    });
  }

  // ── 1. Validate the existing token & retrieve the user ────────────────
  const stored = await findValidRefreshToken(request.server.prisma, rawToken);

  if (!stored) {
    // Token is dead — clear the cookie so the client doesn't retry.
    clearRefreshCookie(reply);

    // Log subtly so we can monitor token-reuse attacks.
    request.log.warn(
      {
        tokenHashPrefix: rawToken.slice(0, 8),
        ip: request.ip,
      },
      "Invalid or expired refresh-token presented at /refresh",
    );

    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Токен обновления недействителен или истёк. Войдите снова.",
    });
  }

  if (!stored.user.isActive) {
    // Revoke the token — disabled users should not be able to refresh.
    await revokeRefreshToken(request.server.prisma, rawToken);
    clearRefreshCookie(reply);

    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Аккаунт деактивирован. Обратитесь в поддержку.",
    });
  }

  // ── 2. Rotate the token (revoke old + create new) ─────────────────────
  const newRawToken = await rotateRefreshToken(request.server.prisma, rawToken);

  if (!newRawToken) {
    // Rotation failed — most likely a race condition where another request
    // already rotated this token (token-reuse detection).
    clearRefreshCookie(reply);

    request.log.warn(
      {
        userId: stored.user.id,
        ip: request.ip,
      },
      "Refresh-token rotation failed — possible token-reuse attempt",
    );

    return reply.code(401).send({
      statusCode: 401,
      error: "Unauthorized",
      message: "Сессия была заменена. Войдите снова.",
    });
  }

  // ── 3. Sign a new access token ────────────────────────────────────────
  const accessToken = await reply.jwtSign({
    sub: stored.user.id,
    email: stored.user.email,
    fullName: stored.user.fullName,
    role: stored.user.role,
  });

  // ── 4. Set the new refresh-token cookie ───────────────────────────────
  void reply.setCookie("refreshToken", newRawToken, REFRESH_COOKIE_OPTIONS);

  // ── 4b. Set new access token as httpOnly cookie ──────────────────────
  void reply.setCookie("accessToken", accessToken, ACCESS_COOKIE_OPTIONS);

  // ── 5. Respond ───────────────────────────────────────────────────────
  return reply.code(200).send({
    accessToken,
    user: stored.user,
  });
}

/**
 * POST /api/v1/auth/logout
 *
 * Revokes the refresh token and clears the cookie.  After this call the
 * client should also discard the access token on its side.
 *
 * This is idempotent — calling it with an already-revoked or missing token
 * still clears the cookie and returns 200, so aggressive client-side
 * cleanup does not produce errors.
 */
export async function logoutHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const rawToken = request.cookies.refreshToken;

  if (rawToken) {
    await revokeRefreshToken(request.server.prisma, rawToken);

    request.log.info(
      {
        tokenHashPrefix: rawToken.slice(0, 8),
        ip: request.ip,
      },
      "Refresh token revoked on logout",
    );
  }

  // Always clear the cookie, even if no token was present.
  clearRefreshCookie(reply);
  void reply.clearCookie("accessToken", { path: "/", secure: IS_SECURE_COOKIE, httpOnly: true, sameSite: "lax" });

  return reply.code(200).send({
    statusCode: 200,
    message: "Вы успешно вышли",
  });
}
