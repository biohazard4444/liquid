import type { FastifyReply, FastifyRequest } from "fastify";
import { serializeService } from "../../lib/serializers.js";
import { serviceSlugParamsSchema } from "./services.schema.js";

export async function listPublicServicesController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.log.info("GET /services - listing active services");
  const services = await request.server.prisma.service.findMany({
    where: {
      isActive: true
    },
    orderBy: [
      {
        sortOrder: "asc"
      },
      {
        title: "asc"
      }
    ],
    include: {
      tiers: {
        orderBy: [
          {
            sortOrder: "asc"
          },
          {
            label: "asc"
          }
        ]
      }
    }
  });

  return reply.code(200).send(services.map(serializeService));
}

export async function getPublicServiceBySlugController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const params = serviceSlugParamsSchema.safeParse(request.params);

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный идентификатор услуги"
    });
  }

  const service = await request.server.prisma.service.findFirst({
    where: {
      slug: params.data.slug,
      isActive: true
    },
    include: {
      tiers: {
        orderBy: [
          {
            sortOrder: "asc"
          },
          {
            label: "asc"
          }
        ]
      }
    }
  });

  if (!service) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service with slug '${params.data.slug}' not found`
    });
  }

  return reply.code(200).send(serializeService(service));
}
