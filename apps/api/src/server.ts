import type { Server } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";

/**
 * Process entry point for the API application.
 * Startup is intentionally separate from app creation so future tests stay lightweight.
 */
const app = createApp();
let server: Server | null = null;

async function terminateProcess(
  reason: string,
  error?: unknown,
): Promise<never> {
  logger.fatal({ err: error, reason }, "Process terminating");

  if (server !== null) {
    await new Promise<void>((resolve) => {
      server?.close(() => {
        resolve();
      });
    });
  }

  process.exit(1);
}

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  logger.info({ signal }, "Received shutdown signal");

  await new Promise<void>((resolve, reject) => {
    if (server === null) {
      resolve();
      return;
    }

    server.close((error?: Error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  logger.info("API server shutdown complete");
}

function registerShutdownSignals(): void {
  const handleSignal = (signal: NodeJS.Signals) => {
    shutdown(signal)
      .then(() => {
        process.exit(0);
      })
      .catch((error: unknown) => {
        logger.error({ err: error, signal }, "Failed during shutdown");
        process.exit(1);
      });
  };

  process.once("SIGINT", handleSignal);
  process.once("SIGTERM", handleSignal);
  process.once("uncaughtException", (error: Error) => {
    void terminateProcess("uncaughtException", error);
  });
  process.once("unhandledRejection", (reason: unknown) => {
    void terminateProcess("unhandledRejection", reason);
  });
}

function startServer(): Server {
  registerShutdownSignals();

  const httpServer = app.listen(env.API_PORT, env.API_HOST, () => {
    logger.info(
      {
        host: env.API_HOST,
        port: env.API_PORT,
      },
      "API server is listening",
    );
  });

  httpServer.on("error", (error: Error) => {
    logger.error({ err: error }, "API server failed to start");
    process.exit(1);
  });

  return httpServer;
}

server = startServer();
