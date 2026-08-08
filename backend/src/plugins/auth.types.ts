import { UserRole } from '@prisma/client';

/**
 * Shape of the data encoded inside every JWT (access & refresh tokens).
 * Kept minimal — only what guards and handlers actually need.
 */
export interface JwtPayload {
  /** User's database ID (cuid). Mapped to JWT standard "subject" claim. */
  sub: string;
  email: string;
  fullName: string;
  role: UserRole;
  /** Standard JWT issued-at (seconds epoch). Added automatically by @fastify/jwt. */
  iat?: number;
  /** Standard JWT expiry (seconds epoch). Added automatically by @fastify/jwt. */
  exp?: number;
}