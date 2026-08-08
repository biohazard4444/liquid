import { z } from "zod";
import { SLOT_CONFIG } from "../../config/slots.js";

export const getSlotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Формат даты: YYYY-MM-DD"),
  step: z.coerce
    .number()
    .refine(
      (val) => (SLOT_CONFIG.allowedSteps as readonly number[]).includes(val),
      `Допустимые значения step: ${SLOT_CONFIG.allowedSteps.join(", ")}`
    ),
});

type GetSlotsQueryInput = z.infer<typeof getSlotsQuerySchema>;
