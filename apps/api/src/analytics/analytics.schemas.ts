import { z } from "zod";

const analyticsEventParamsSchema = z.object({
  id: z.string().uuid("Event id must be a valid UUID."),
});

export function parseAnalyticsEventParams(params: unknown): string {
  return analyticsEventParamsSchema.parse(params).id;
}
