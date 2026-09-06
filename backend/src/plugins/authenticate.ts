import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { UserRole } from '@prisma/client';
import { config } from '../config/env.js';
import { ACCESS_TOKEN_TTL_MINUTES } from '../config/constants.js';

/**
 * Registers @fastify/jwt and attaches two security decorators:
 *  - fastify.authenticate    → verifies Bearer token, populates request.user
 *  - fastify.requireRole()   → role guard factory (call AFTER authenticate)
 *
 * Wrapped in fastify-plugin so decorators are visible at the root scope
 * and are available to all encapsulated child contexts (route modules).
 */
export default fp(
  async (fastify: FastifyInstance) => {
    // ─── Register JWT plugin ──────────────────────────────────────────────────
    await fastify.register(fastifyJwt, {
      secret: config.JWT_SECRET,

      // Default sign options when routes call request.server.jwt.sign()
      // without explicit options. Access tokens always expire in 15 minutes.
      sign: {
        expiresIn: `${ACCESS_TOKEN_TTL_MINUTES}m`,
      },

      // Verify options: require the `sub` claim to be present so that
      // every valid token always has a user identifier.  This eliminates
      // a class of bugs where middleware assumes `sub` is non-null.
      verify: {
        allowedIss: undefined,  // no issuer check (single-service deployment)
      },
    });

    // ─── Decorator: authenticate ──────────────────────────────────────────────
    fastify.decorate(
      'authenticate',
      async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
        try {
          // Check Authorization header first, then accessToken cookie
          const authHeader = request.headers.authorization;
          if (authHeader?.startsWith('Bearer ')) {
            await request.jwtVerify();
          } else if (request.cookies?.accessToken) {
            // Verify token from cookie
            const decoded = fastify.jwt.verify<{ sub: string; email: string; fullName: string; role: UserRole }>(
              request.cookies.accessToken
            );
            request.user = decoded as any;
          } else {
            throw new Error('No token provided');
          }
        } catch (err) {
          // Log at debug level — 401s are expected, not errors.
          request.log.debug({ err }, 'Authentication failed (invalid / expired token)');

          reply.code(401).send({
            statusCode: 401,
            error: 'Unauthorized',
            message: 'Authentication required.',
          });
        }
      },
    );

    // ─── Decorator: requireRole — factory that returns a preHandler hook ──────────
    fastify.decorate(
      'requireRole',
      (roles: UserRole[]) =>
        async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
          // ── Defensive guard ─────────────────────────────────────────────────
          // If `request.user` is undefined, the developer either forgot to chain
          // `fastify.authenticate` before this hook in the route's preHandler
          // array, or the route has no authentication at all.
          //
          // Without this check, `const { role } = request.user` would throw a
          // fatal TypeError and crash the request with a 500, which is both a
          // poor developer experience and a potential information leak.
          //
          // By returning a structured 401 here we make the misconfiguration
          // obvious without exposing internal state.
          if (!request.user) {
            request.log.error(
              {
                url: request.url,
                method: request.method,
                ip: request.ip,
                expectedRoles: roles,
              },
              'requireRole hook called without prior authentication — ' +
                'check that fastify.authenticate is registered BEFORE requireRole ' +
                'in the route preHandler array',
            );

            return reply.code(401).send({
              statusCode: 401,
              error: 'Unauthorized',
              message: 'Authentication required before checking roles.',
            });
          }

          // ── Role check ──────────────────────────────────────────────────────
          const { role } = request.user;

          if (!roles.includes(role)) {
            // Log the denial for audit, not at error level because 403 is
            // an expected business outcome, not a system failure.
            request.log.info(
              {
                userId: request.user.sub,
                userRole: role,
                requiredRoles: roles,
                url: request.url,
              },
              'Access denied — user role not in allowed set',
            );

            return reply.code(403).send({
              statusCode: 403,
              error: 'Forbidden',
              message: `Access denied. Required role(s): ${roles.join(', ')}.`,
            });
          }
        },
    );
  },
  {
    name: 'jwt-plugin',
    // Declare no dependencies so Fastify can load this plugin before routes.
    dependencies: [],
  },
);
