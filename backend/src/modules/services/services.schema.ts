import { z } from "zod";

export const serviceSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(120),
});
