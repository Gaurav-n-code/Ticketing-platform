import { Router, type RequestHandler } from "express";

/**
 * Health endpoint used by local development, deployment checks, and future monitoring.
 */
export const healthRouter: Router = Router();

const getHealth: RequestHandler = (_request, response): void => {
  response.status(200).json({
    service: "ticketing-api",
    status: "ok",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
};

healthRouter.get("/", getHealth);
