import { z } from "zod";

export const workerOrderIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const updateWorkerOrderStatusSchema = z.object({
  status: z.enum(["IN_PROGRESS", "COMPLETED"]),
});
