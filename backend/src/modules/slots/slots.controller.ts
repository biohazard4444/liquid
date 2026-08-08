import type { FastifyReply, FastifyRequest } from "fastify";
import { getSlotsQuerySchema } from "./slots.schema.js";
import { getSlotAvailability, validateDateRange } from "../../lib/slots.js";
import type { AllowedStep } from "../../config/slots.js";

export async function getSlotsController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const query = getSlotsQuerySchema.safeParse(request.query);

  if (!query.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные параметры запроса",
      details: query.error.flatten(),
    });
  }

  const { date, step } = query.data;

  // Validate date range
  const dateValidation = validateDateRange(date);
  if (!dateValidation.valid) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: dateValidation.error,
    });
  }

  const result = await getSlotAvailability(
    request.server.prisma,
    date,
    step as AllowedStep
  );

  return reply.code(200).send(result);
}
