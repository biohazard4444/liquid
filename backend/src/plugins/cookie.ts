import fp from 'fastify-plugin';
import fastifyCookie from '@fastify/cookie';
import { FastifyInstance } from 'fastify';

/**
 * Enables `reply.setCookie()` / `reply.clearCookie()` / `request.cookies`.
 * Required for the httpOnly refresh-token cookie used by the auth flow.
 *
 * Wrapped in fastify-plugin so cookie support is available globally.
 */
export default fp(
  async (fastify: FastifyInstance) => {
    await fastify.register(fastifyCookie);
  },
  { name: 'cookie-plugin' }
);