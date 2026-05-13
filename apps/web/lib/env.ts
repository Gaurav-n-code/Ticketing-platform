import { z } from "zod";

/**
 * Frontend environment parsing.
 * The API URL defaults to local development so the app can boot with minimal setup.
 */
const webEnvSchema = z.object({
  INTERNAL_API_URL: z.string().url().default("http://localhost:4000"),
  NEXT_PUBLIC_API_URL: z.string().url().default("http://localhost:4000"),
});

export type WebEnv = Readonly<z.infer<typeof webEnvSchema>>;

export const webEnv: WebEnv = webEnvSchema.parse({
  INTERNAL_API_URL:
    process.env["INTERNAL_API_URL"] ??
    process.env["NEXT_PUBLIC_API_URL"] ??
    "http://localhost:4000",
  NEXT_PUBLIC_API_URL:
    process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:4000",
});
