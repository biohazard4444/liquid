import 'fastify';
import '@fastify/jwt';
import { FastifyRequest, FastifyReply } from 'fastify';
import { UserRole } from '@prisma/client';
import { JwtPayload } from './auth.types';

/**
 * Teach @fastify/jwt what shape our JWT payload has.
 * After this, `request.user` is fully typed as JwtPayload everywhere.
 */
declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload; // what jwt.sign() accepts
    user: JwtPayload;    // what request.user contains after jwtVerify()
  }
}

/**
 * Declare the two security decorators we attach in jwt.plugin.ts
 * so that every route file can use them without casting.
 */
declare module 'fastify' {
  interface FastifyInstance {
    /**
     * preHandler hook — validates `Authorization: Bearer <token>`,
     * populates `request.user`, and returns 401 on failure.
     */
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

    /**
     * preHandler factory — run AFTER `authenticate`.
     * Returns 403 if the authenticated user's role is not in `roles`.
     *
     * Usage:
     *   preHandler: [fastify.authenticate, fastify.requireRole([UserRole.ADMIN])]
     */
    requireRole: (
      roles: UserRole[]
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}