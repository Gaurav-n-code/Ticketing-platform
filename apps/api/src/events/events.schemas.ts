import { z } from "zod";
import type {
  CreateEventInput,
  EventsPaginationInput,
} from "./events.types.js";
import type { PricingRules } from "@repo/db";

const numericInputSchema = z.union([
  z.number().finite().nonnegative(),
  z.string().trim().regex(/^[+-]?(?:\d+\.?\d*|\.\d+)$/, {
    message: "Expected a numeric value.",
  }),
]);

const basePricingRuleOverrideSchema = z
  .object({
    description: z.string().trim().min(1).max(500).optional(),
    enabled: z.boolean().optional(),
    weight: z.coerce.number().min(0).max(10).optional(),
  })
  .strict();

const timePricingRuleOverrideSchema = basePricingRuleOverrideSchema
  .extend({
    daysBeforeEvent: z.coerce.number().int().positive().optional(),
  })
  .strict();

const demandPricingRuleOverrideSchema = basePricingRuleOverrideSchema
  .extend({
    lookbackWindowMinutes: z.coerce.number().int().positive().optional(),
    threshold: z.coerce.number().int().positive().optional(),
  })
  .strict();

const inventoryPricingRuleOverrideSchema = basePricingRuleOverrideSchema
  .extend({
    threshold: z.coerce.number().int().positive().optional(),
  })
  .strict();

type PricingRulesOverrides = Readonly<{
  demandBased?: z.infer<typeof demandPricingRuleOverrideSchema> | undefined;
  inventoryBased?:
    | z.infer<typeof inventoryPricingRuleOverrideSchema>
    | undefined;
  timeBased?: z.infer<typeof timePricingRuleOverrideSchema> | undefined;
}>;

function createDefaultPricingRules(
  overrides?: PricingRulesOverrides,
): PricingRules {
  const demandBased = overrides?.demandBased;
  const inventoryBased = overrides?.inventoryBased;
  const timeBased = overrides?.timeBased;

  return {
    demandBased: {
      description:
        demandBased?.description ??
        "Raises prices when bookings accelerate quickly.",
      enabled: demandBased?.enabled ?? true,
      lookbackWindowMinutes: demandBased?.lookbackWindowMinutes ?? 60,
      threshold: demandBased?.threshold ?? 10,
      weight: demandBased?.weight ?? 0.15,
    },
    inventoryBased: {
      description:
        inventoryBased?.description ??
        "Raises prices as inventory becomes scarce.",
      enabled: inventoryBased?.enabled ?? true,
      threshold: inventoryBased?.threshold ?? 20,
      weight: inventoryBased?.weight ?? 0.25,
    },
    timeBased: {
      daysBeforeEvent: timeBased?.daysBeforeEvent ?? 7,
      description:
        timeBased?.description ??
        "Raises prices as the event date gets closer.",
      enabled: timeBased?.enabled ?? true,
      weight: timeBased?.weight ?? 0.2,
    },
  };
}

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const eventIdParamsSchema = z.object({
  id: z.string().uuid("Event id must be a valid UUID."),
});

const createEventBodySchema = z
  .object({
    basePrice: numericInputSchema,
    ceilingPrice: numericInputSchema,
    description: z.string().trim().min(1).max(5000),
    eventDate: z.coerce.date(),
    floorPrice: numericInputSchema,
    name: z.string().trim().min(1).max(255),
    pricingRules: z
      .object({
        demandBased: demandPricingRuleOverrideSchema.optional(),
        inventoryBased: inventoryPricingRuleOverrideSchema.optional(),
        timeBased: timePricingRuleOverrideSchema.optional(),
      })
      .strict()
      .optional(),
    totalTickets: z.coerce.number().int().positive(),
    venue: z.string().trim().min(1).max(255),
  })
  .superRefine((value, context) => {
    const basePrice = Number(value.basePrice);
    const floorPrice = Number(value.floorPrice);
    const ceilingPrice = Number(value.ceilingPrice);

    if (!Number.isFinite(basePrice)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "basePrice must be a valid number.",
        path: ["basePrice"],
      });
    }

    if (!Number.isFinite(floorPrice)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "floorPrice must be a valid number.",
        path: ["floorPrice"],
      });
    }

    if (!Number.isFinite(ceilingPrice)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "ceilingPrice must be a valid number.",
        path: ["ceilingPrice"],
      });
    }

    if (Number.isFinite(floorPrice) && Number.isFinite(basePrice)) {
      if (floorPrice > basePrice) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "floorPrice cannot exceed basePrice.",
          path: ["floorPrice"],
        });
      }
    }

    if (Number.isFinite(basePrice) && Number.isFinite(ceilingPrice)) {
      if (ceilingPrice < basePrice) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "ceilingPrice cannot be less than basePrice.",
          path: ["ceilingPrice"],
        });
      }
    }
  })
  .transform((value): CreateEventInput => ({
    basePrice: value.basePrice,
    ceilingPrice: value.ceilingPrice,
    description: value.description,
    eventDate: value.eventDate,
    floorPrice: value.floorPrice,
    name: value.name,
    pricingRules: createDefaultPricingRules(value.pricingRules),
    totalTickets: value.totalTickets,
    venue: value.venue,
  }));

export function parseListEventsQuery(
  query: unknown,
): EventsPaginationInput {
  return listEventsQuerySchema.parse(query);
}

export function parseEventIdParams(params: unknown): string {
  return eventIdParamsSchema.parse(params).id;
}

export function parseCreateEventBody(body: unknown): CreateEventInput {
  return createEventBodySchema.parse(body);
}
