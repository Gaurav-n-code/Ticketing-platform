import type { Server } from "node:http";
import { createApp } from "../../src/app.js";
import type { ApiEnv } from "../../src/config/env.js";
import type { DatabaseClient } from "@repo/db";

const TEST_EVENTS_WRITE_API_KEY = "integration-events-key";
const TEST_SEED_API_KEY = "integration-seed-key";

export type ApiTestServer = Readonly<{
  baseUrl: string;
  close: () => Promise<void>;
  requestJson: <T>(
    path: string,
    init?: RequestInit,
  ) => Promise<Readonly<{
    body: T;
    response: Response;
  }>>;
}>;

type CreateApiTestServerOptions = Readonly<{
  db: DatabaseClient;
  envOverrides?: Partial<ApiEnv>;
}>;

function createTestEnv(overrides?: Partial<ApiEnv>): Pick<
  ApiEnv,
  | "EVENTS_WRITE_API_KEY"
  | "NODE_ENV"
  | "PRICING_DEMAND_WEIGHT"
  | "PRICING_INVENTORY_WEIGHT"
  | "PRICING_TIME_WEIGHT"
  | "SEED_API_KEY"
  | "WEB_APP_ORIGIN"
> {
  return {
    EVENTS_WRITE_API_KEY: TEST_EVENTS_WRITE_API_KEY,
    NODE_ENV: "test",
    PRICING_DEMAND_WEIGHT: 1,
    PRICING_INVENTORY_WEIGHT: 1,
    PRICING_TIME_WEIGHT: 1,
    SEED_API_KEY: TEST_SEED_API_KEY,
    WEB_APP_ORIGIN: "http://127.0.0.1:3000",
    ...overrides,
  };
}

export function getTestEventsWriteApiKey(): string {
  return TEST_EVENTS_WRITE_API_KEY;
}

export function createApiTestServer(
  options: CreateApiTestServerOptions,
): Promise<ApiTestServer> {
  const app = createApp({
    db: options.db,
    env: createTestEnv(options.envOverrides),
  });

  return new Promise<ApiTestServer>((resolve, reject) => {
    const server = app.listen(0, "127.0.0.1");

    server.on("error", reject);
    server.on("listening", () => {
      const address = server.address();

      if (!address || typeof address === "string") {
        reject(new Error("Expected test server to listen on a TCP port."));
        return;
      }

      const baseUrl = `http://127.0.0.1:${address.port}`;

      resolve({
        baseUrl,
        close: async () => {
          await closeServer(server);
        },
        requestJson: async <T>(
          path: string,
          init?: RequestInit,
        ): Promise<Readonly<{ body: T; response: Response }>> => {
          const response = await fetch(`${baseUrl}${path}`, init);
          const body = await response.json() as T;

          return {
            body,
            response,
          };
        },
      });
    });
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    server.close((error?: Error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}
